// Live data for a pool: metadata + hourly OHLCV -> same fingerprint the twins were built with.
import { cg, PLAN } from '../../pipeline/cg.ts';
import { fingerprint, type Candle } from '../../pipeline/features.ts';

const MIN = 60_000;
const DAY_S = 86_400;
export const WSOL = 'So11111111111111111111111111111111111111112';

/** Last 24h volume vs the earlier daily average, e.g. "3.1× ↑" or "−92% ↓". */
const volChip = (logRatio: number) => {
  const r = Math.exp(logRatio);
  return r >= 1 ? `${r.toFixed(1)}× ↑` : `−${Math.round((1 - r) * 100)}% ↓`;
};

export type LivePool = Awaited<ReturnType<typeof livePool>>;

const short = (n: number) =>
  n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${Math.round(n / 1e3)}K` : `$${Math.round(n)}`;

export async function livePool(address: string) {
  const info = await cg(`/onchain/networks/solana/pools/${address}`, { include: 'base_token,dex' }, { ttlMs: 10 * MIN });
  const a = info.data.attributes;
  const rel = info.data.relationships;
  const base = (info.included ?? []).find((x: any) => x.type === 'token')?.attributes ?? {};
  const dex = (info.included ?? []).find((x: any) => x.type === 'dex')?.attributes?.name ?? rel?.dex?.data?.id;
  const t0 = Math.floor(Date.parse(a.pool_created_at) / 1000);
  const now = Math.floor(Date.now() / 1000);

  const ohlcv = await cg(
    `/onchain/networks/solana/pools/${address}/ohlcv/hour`,
    { aggregate: 1, limit: 1000, currency: 'usd' },
    { ttlMs: 15 * MIN },
  );
  const candles: Candle[] = (ohlcv?.data?.attributes?.ohlcv_list ?? [])
    .map((c: number[]) => ({ t: c[0], o: c[1], h: c[2], l: c[3], c: c[4], v: c[5] }))
    .filter((c: Candle) => c.t >= t0 - 3600 && c.c > 0)
    .sort((x: Candle, y: Candle) => x.t - y.t);

  const fp = fingerprint(candles, t0, now);
  const tx = a.transactions?.h24 ?? {};
  const buys = Number(tx.buys ?? 0);
  const sells = Number(tx.sells ?? 0);
  const reserve = Number(a.reserve_in_usd ?? 0);
  const baseToken = rel?.base_token?.data?.id?.replace(/^solana_/, '');
  const top10 = await top10Share(baseToken);

  return {
    address,
    name: a.name,
    symbol: base.symbol ?? a.name.split(' / ')[0],
    image: base.image_url && base.image_url !== 'missing.png' ? base.image_url : null,
    baseToken,
    quoteToken: rel?.quote_token?.data?.id?.replace(/^solana_/, ''),
    dex,
    createdAt: a.pool_created_at,
    ageDays: +((now - t0) / DAY_S).toFixed(1),
    priceUsd: Number(a.base_token_price_usd ?? 0),
    change24h: Number(a.price_change_percentage?.h24 ?? 0),
    reserveUsd: reserve,
    fingerprint: fp,
    chips: [
      { k: 'Liquidity', v: short(reserve) },
      ...(fp ? [{ k: 'Volume', v: volChip(fp.features.volAccel) }] : []),
      { k: 'Traders', v: (Number(tx.buyers ?? 0) + Number(tx.sellers ?? 0)).toLocaleString('en-US') },
      ...(top10 != null ? [{ k: 'Top 10 hold', v: `${Math.round(top10)}%` }] : []),
      { k: 'Buy/sell', v: sells ? (buys / sells).toFixed(1) : '—' },
    ],
    candles: candles.slice(-72).map((c) => [c.t, c.c]),
  };
}

/** Share of supply held by the 10 largest wallets, excluding the liquidity pool itself. Null if unavailable. */
async function top10Share(token: string | undefined): Promise<number | null> {
  if (!token) return null;
  try {
    const r = await cg(`/onchain/networks/solana/tokens/${token}/top_holders`, { holders: 11 }, { ttlMs: 60 * MIN });
    const holders: any[] = r?.data?.attributes?.holders ?? [];
    const wallets = holders.filter((h) => !/^LP$|pool|amm/i.test(h.label ?? '')).slice(0, 10);
    if (!wallets.length) return null;
    return wallets.reduce((a, h) => a + Number(h.percentage ?? 0), 0);
  } catch {
    return null;
  }
}

/** Pools that could be "today's shot": SOL-quoted, ~2–6 days old, enough liquidity to matter. */
export async function shotCandidates(): Promise<string[]> {
  if (PLAN === 'pro') {
    const r = await cg(
      '/onchain/pools/megafilter',
      {
        networks: 'solana',
        quote_token_addresses: WSOL,
        pool_created_hour_min: 48,
        pool_created_hour_max: 144,
        reserve_in_usd_min: 10_000,
        h24_volume_usd_min: 10_000,
        sort: 'h24_volume_usd_desc',
      },
      { ttlMs: 60 * MIN },
    );
    const out = (r.data ?? [])
      // pump-fun = bonding curve; raydium-clmm here is mostly spoofed copycats with fake reserves
      .filter((p: any) => !['pump-fun', 'raydium-clmm'].includes(p.relationships?.dex?.data?.id));
    // one pool per token (sorted by volume, so the busiest pool wins)
    const byToken = new Map<string, string>();
    for (const p of out) {
      const token = p.relationships?.base_token?.data?.id;
      if (token && !byToken.has(token)) byToken.set(token, p.attributes.address);
    }
    if (byToken.size) return [...byToken.values()];
  }
  const now = Date.now();
  const out: string[] = [];
  for (const page of [1, 2, 3]) {
    const r = await cg('/onchain/networks/solana/trending_pools', { page, duration: '24h' }, { ttlMs: 60 * MIN });
    for (const p of r.data ?? []) {
      const a = p.attributes;
      const quote = p.relationships?.quote_token?.data?.id?.replace(/^solana_/, '');
      const age = (now - Date.parse(a.pool_created_at)) / 86_400_000;
      if (quote === WSOL && age >= 2 && age <= 6 && Number(a.reserve_in_usd) >= 10_000) out.push(a.address);
    }
  }
  return [...new Set(out)];
}

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** Search by pool address, token address, or name/symbol. Returns SOL-quoted pools, busiest first. */
export async function searchPools(q: string) {
  const query = q.trim();
  if (!query) return [];
  let list: any[] = [];
  if (BASE58.test(query)) {
    try {
      const pool = await cg(`/onchain/networks/solana/pools/${query}`, {}, { ttlMs: 10 * MIN });
      list = [pool.data];
    } catch {
      const r = await cg(`/onchain/networks/solana/tokens/${query}/pools`, { page: 1 }, { ttlMs: 10 * MIN });
      list = r.data ?? [];
    }
  } else {
    const r = await cg('/onchain/search/pools', { query, network: 'solana', page: 1 }, { ttlMs: 10 * MIN });
    list = r.data ?? [];
  }
  const now = Date.now();
  return list
    .filter((p) => p?.relationships?.quote_token?.data?.id === `solana_${WSOL}`)
    .map((p) => ({
      address: p.attributes.address,
      name: p.attributes.name,
      dex: p.relationships?.dex?.data?.id ?? '?',
      ageDays: +((now - Date.parse(p.attributes.pool_created_at)) / 86_400_000).toFixed(1),
      reserveUsd: Number(p.attributes.reserve_in_usd ?? 0),
      volume24h: Number(p.attributes.volume_usd?.h24 ?? 0),
    }))
    .sort((a, b) => b.volume24h - a.volume24h)
    .slice(0, 15);
}
