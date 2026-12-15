// Step 1: find historical Solana pools old enough to have a day-33 outcome.
// Demo plan has no megafilter, so we cast a wide net: keyword search + trending + top pools,
// then keep pools created MIN_AGE..MAX_AGE days ago. Output: data/pools.json
//
//   node --env-file=server/.env pipeline/discover.ts
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cg, callsMade, BudgetExceeded, PLAN, pool } from './cg.ts';

// windows are relative ("hours ago"), so cached answers go stale: refetch after this long
const REFRESH_MS = Number(process.env.REFRESH_HOURS ?? 24) * 3_600_000;
const MIN_AGE_DAYS = 34; // need day 3 -> day 33, plus a day of slack
const MAX_AGE_DAYS = Number(process.env.MAX_AGE_DAYS ?? (PLAN === 'pro' ? 180 : 175));
const WINDOW_H = 6;
const OUT = join(import.meta.dirname, '..', 'data', 'pools.json');

// Generic meme / long-tail vocabulary: search ranks by relevance, not liveness, so it surfaces dead pools too.
const KEYWORDS = (process.env.KEYWORDS ?? `cat dog pepe frog ai trump elon moon inu doge shib baby bonk wif pump
  sol coin meme based chad wojak gm ape monkey bear bull pig fish duck goat cow tiger lion wolf fox
  king queen god jesus agent gpt grok bot meta x labs dao game punk pixel moon rocket mars space
  gold diamond cash money rich degen yolo lol kek cult church love hat cap mog sigma giga based
  penguin panda bird owl hamster rabbit bunny snek snake dragon unicorn alien robot cyber neko
  shiba floki kitty puppy smol tiny big fat happy sad angry crazy super mega ultra hyper
  usa america china japan korea vietnam dubai fart poop cum sex weed beer pizza burger taco
  coffee banana apple cherry`)
  .split(/\s+/)
  .filter(Boolean);

const WSOL = 'So11111111111111111111111111111111111111112';
const SEARCH_PAGES = Number(process.env.SEARCH_PAGES ?? 3);
const MAJORS = new Set([
  'So11111111111111111111111111111111111111112', // wSOL
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB', // USDT
]);

type Pool = {
  address: string;
  name: string;
  dex: string;
  baseToken: string;
  quoteToken: string;
  createdAt: string;
  reserveUsdNow: number;
  volume24hNow: number;
  source: string;
};

const pools = new Map<string, Pool>(
  existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as Pool[]).map((p) => [p.address, p]) : [],
);
let seen = 0;

function ingest(list: any[], source: string) {
  const now = Date.now();
  for (const p of list ?? []) {
    seen++;
    const a = p.attributes;
    const base = p.relationships?.base_token?.data?.id?.replace(/^solana_/, '');
    const quote = p.relationships?.quote_token?.data?.id?.replace(/^solana_/, '');
    if (!a?.pool_created_at || !base || MAJORS.has(base)) continue;
    if (quote !== WSOL) continue; // SOL-quoted launches only: drops spoofed USDC copycats and xStock pairs
    if (p.relationships?.dex?.data?.id === 'pump-fun') continue; // bonding curves; graduated tokens have a pumpswap pool
    const ageDays = (now - Date.parse(a.pool_created_at)) / 86_400_000;
    if (ageDays < MIN_AGE_DAYS || ageDays > MAX_AGE_DAYS) continue;
    if (pools.has(a.address)) continue;
    pools.set(a.address, {
      address: a.address,
      name: a.name,
      dex: p.relationships?.dex?.data?.id ?? '?',
      baseToken: base,
      quoteToken: quote,
      createdAt: a.pool_created_at,
      reserveUsdNow: Number(a.reserve_in_usd ?? 0),
      volume24hNow: Number(a.volume_usd?.h24 ?? 0),
      source,
    });
  }
}

function save() {
  // one pool per base token: keep the oldest pool (the launch pool, closest to "token age")
  const byToken = new Map<string, Pool>();
  for (const p of pools.values()) {
    const cur = byToken.get(p.baseToken);
    if (!cur || p.createdAt < cur.createdAt) byToken.set(p.baseToken, p);
  }
  const out = [...byToken.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  writeFileSync(OUT, JSON.stringify(out, null, 1));
  return out.length;
}

/** Pro/Analyst: sweep megafilter in 6h creation windows. Unbiased by current state, so dead pools are included. */
async function sweepMegafilter() {
  const windows: number[] = [];
  for (let h = MIN_AGE_DAYS * 24; h < MAX_AGE_DAYS * 24; h += WINDOW_H) windows.push(h);
  let done = 0;
  await pool(windows, 8, async (h) => {
    for (let page = 1; page <= 10; page++) {
      const r = await cg('/onchain/pools/megafilter', {
        networks: 'solana',
        quote_token_addresses: WSOL,
        pool_created_hour_min: h,
        pool_created_hour_max: h + WINDOW_H,
        sort: 'pool_created_at_desc',
        page,
      }, { ttlMs: REFRESH_MS });
      ingest(r.data, 'megafilter');
      if ((r.data?.length ?? 0) < 20) break;
    }
    if (++done % 50 === 0) console.log(`windows ${done}/${windows.length}, pools ${pools.size}, calls ${callsMade()}`);
  });
}

/** Demo: keyword search + trending + top pools (biased toward survivors). */
async function searchFallback() {
  for (const q of KEYWORDS) {
    for (let page = 1; page <= SEARCH_PAGES; page++) {
      const r = await cg('/onchain/search/pools', { query: q, network: 'solana', page });
      ingest(r.data, `search:${q}`);
      if ((r.data?.length ?? 0) < 20) break;
    }
  }
  for (const page of [1, 2, 3, 4, 5]) {
    ingest((await cg('/onchain/networks/solana/trending_pools', { page, duration: '24h' })).data, 'trending');
    ingest((await cg('/onchain/networks/solana/pools', { page })).data, 'top');
  }
}

try {
  await (PLAN === 'pro' ? sweepMegafilter() : searchFallback());
} catch (e) {
  if (!(e instanceof BudgetExceeded)) throw e;
  console.warn(String(e));
} finally {
  const n = save();
  console.log(`seen ${seen} pools, kept ${n} unique tokens aged ${MIN_AGE_DAYS}-${MAX_AGE_DAYS}d, network calls this run: ${callsMade()}`);
}
