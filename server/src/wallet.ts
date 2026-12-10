// Watch-only wallet: balances from Solana RPC, prices + metadata from CoinGecko. No keys, no signing.
import { cg } from '../../pipeline/cg.ts';

const RPC = process.env.SOLANA_RPC_URL ?? 'https://api.mainnet-beta.solana.com';
const TOKEN_PROGRAMS = ['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'];
const WSOL = 'So11111111111111111111111111111111111111112';
const MIN = 60_000;
export const isAddress = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s);

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  const res = await fetch(RPC, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  const body = await res.json();
  if (body.error) throw new Error(`rpc ${method}: ${body.error.message}`);
  return body.result as T;
}

const chunks = <T,>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));

export type Holding = {
  mint: string;
  symbol: string;
  name: string;
  image: string | null;
  amount: number;
  priceUsd: number | null;
  change24h: number | null;
  valueUsd: number | null;
};

const cache = new Map<string, { at: number; value: Awaited<ReturnType<typeof loadWallet>> }>();

export async function wallet(address: string) {
  const hit = cache.get(address);
  if (hit && Date.now() - hit.at < 2 * MIN) return hit.value;
  const value = await loadWallet(address);
  cache.set(address, { at: Date.now(), value });
  return value;
}

async function loadWallet(address: string) {
  const [lamports, ...accountLists] = await Promise.all([
    rpc<{ value: number }>('getBalance', [address]),
    ...TOKEN_PROGRAMS.map((programId) =>
      rpc<{ value: any[] }>('getTokenAccountsByOwner', [address, { programId }, { encoding: 'jsonParsed' }]),
    ),
  ]);

  const amounts = new Map<string, number>();
  for (const list of accountLists)
    for (const acc of list.value) {
      const info = acc.account.data.parsed.info;
      const amt = Number(info.tokenAmount.uiAmount ?? 0);
      if (amt > 0) amounts.set(info.mint, (amounts.get(info.mint) ?? 0) + amt);
    }
  const sol = lamports.value / 1e9;
  const mints = [...amounts.keys()].slice(0, 90); // keep the CoinGecko bill bounded for spam-heavy wallets

  const [solPrice, ...priced] = await Promise.all([
    cg('/simple/price', { ids: 'solana', vs_currencies: 'usd', include_24hr_change: 'true' }, { ttlMs: 2 * MIN }),
    ...chunks(mints, 30).map((c) =>
      Promise.all([
        cg(`/onchain/simple/networks/solana/token_price/${c.join(',')}`, { include_24hr_price_change: 'true' }, { ttlMs: 2 * MIN }),
        cg(`/onchain/networks/solana/tokens/multi/${c.join(',')}`, {}, { ttlMs: 60 * MIN }),
      ]),
    ),
  ]);

  const prices: Record<string, string | null> = {};
  const changes: Record<string, string | null> = {};
  const meta = new Map<string, any>();
  for (const [p, m] of priced) {
    Object.assign(prices, p?.data?.attributes?.token_prices ?? {});
    Object.assign(changes, p?.data?.attributes?.h24_price_change_percentage ?? {});
    for (const t of m?.data ?? []) meta.set(t.attributes.address, t.attributes);
  }

  const solUsd = Number(solPrice.solana?.usd ?? 0);
  const holdings: Holding[] = [
    {
      mint: WSOL,
      symbol: 'SOL',
      name: 'Solana',
      image: null,
      amount: sol,
      priceUsd: solUsd,
      change24h: Number(solPrice.solana?.usd_24h_change ?? 0),
      valueUsd: sol * solUsd,
    },
    ...mints.map((mint) => {
      const a = meta.get(mint);
      const price = prices[mint] != null ? Number(prices[mint]) : null;
      const amount = amounts.get(mint)!;
      return {
        mint,
        symbol: a?.symbol ?? `${mint.slice(0, 4)}…`,
        name: a?.name ?? 'Unknown token',
        image: a?.image_url && a.image_url !== 'missing.png' ? a.image_url : null,
        amount,
        priceUsd: price,
        change24h: changes[mint] != null ? Number(changes[mint]) : null,
        valueUsd: price != null ? amount * price : null,
      };
    }),
  ].sort((x, y) => (y.valueUsd ?? -1) - (x.valueUsd ?? -1));

  const totalUsd = holdings.reduce((s, h) => s + (h.valueUsd ?? 0), 0);
  // value-weighted 24h change across priced holdings
  const withChange = holdings.filter((h) => h.valueUsd && h.change24h != null);
  const prevTotal = withChange.reduce((s, h) => s + h.valueUsd! / (1 + h.change24h! / 100), 0);
  const curTotal = withChange.reduce((s, h) => s + h.valueUsd!, 0);

  return {
    address,
    sol,
    totalUsd,
    change24h: prevTotal ? (curTotal / prevTotal - 1) * 100 : 0,
    holdings,
    unpriced: holdings.filter((h) => h.valueUsd == null).length,
  };
}
