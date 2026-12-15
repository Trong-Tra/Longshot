// CoinGecko client for offline pipeline scripts.
// - Works on Demo or Pro/Analyst keys (COINGECKO_PLAN=demo|pro, default demo).
// - Every response is cached on disk: a URL is never fetched twice.
// - Rate-limited and hard-capped per run (MAX_CALLS) so we never burn the monthly budget.
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const KEY = process.env.COINGECKO_API_KEY;
if (!KEY) throw new Error('COINGECKO_API_KEY missing (run with --env-file=server/.env)');

export const PLAN = process.env.COINGECKO_PLAN === 'pro' ? 'pro' : 'demo';
const BASE = PLAN === 'pro' ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3';
const HEADER = PLAN === 'pro' ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key';
const PER_MIN = Number(process.env.CALLS_PER_MIN ?? (PLAN === 'pro' ? 400 : 25));
const MAX_CALLS = Number(process.env.MAX_CALLS ?? 300);

const CACHE_DIR = join(import.meta.dirname, '..', 'data', 'cache', 'http');
const USAGE_LOG = join(import.meta.dirname, '..', 'data', 'cache', 'usage.log');
mkdirSync(CACHE_DIR, { recursive: true });

let networkCalls = 0;
let nextSlot = 0; // rate limiter: each call reserves the next free slot (safe with concurrent callers)

export class BudgetExceeded extends Error {}

export function callsMade() {
  return networkCalls;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** GET a CoinGecko path (e.g. "/onchain/networks/solana/trending_pools") with query params. */
/** ttlMs: re-fetch when the cached copy is older (live data); omit to cache forever (history). */
export async function cg<T = any>(
  path: string,
  params: Record<string, string | number | undefined> = {},
  { ttlMs }: { ttlMs?: number } = {},
): Promise<T> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined) qs.set(k, String(v));
  const rel = `${path}${qs.size ? `?${qs}` : ''}`;
  const file = join(CACHE_DIR, createHash('sha1').update(rel).digest('hex') + '.json');
  if (existsSync(file)) {
    const hit = JSON.parse(readFileSync(file, 'utf8'));
    if (ttlMs === undefined || Date.now() - Date.parse(hit.fetchedAt) < ttlMs) return hit.body as T;
  }

  for (let attempt = 0; ; attempt++) {
    if (networkCalls >= MAX_CALLS) throw new BudgetExceeded(`MAX_CALLS=${MAX_CALLS} reached`);
    networkCalls++;
    const slot = Math.max(Date.now(), nextSlot);
    nextSlot = slot + 60_000 / PER_MIN;
    if (slot > Date.now()) await sleep(slot - Date.now());

    const res = await fetch(BASE + rel, { headers: { [HEADER]: KEY!, accept: 'application/json' } });
    appendFileSync(USAGE_LOG, `${new Date().toISOString()} ${res.status} ${rel}\n`);
    if (res.status === 429 && attempt < 3) {
      await sleep(30_000);
      continue;
    }
    // timeouts and server errors are usually transient
    if ((res.status === 408 || res.status >= 500) && attempt < 3) {
      await sleep(5_000 * (attempt + 1));
      continue;
    }
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new Error(`${res.status} ${rel}: ${JSON.stringify(body).slice(0, 300)}`);
    writeFileSync(file, JSON.stringify({ url: rel, fetchedAt: new Date().toISOString(), body }));
    return body as T;
  }
}

/** Run fn over items with `n` concurrent workers (rate limiting still applies inside cg). */
export async function pool<T>(items: T[], n: number, fn: (item: T, i: number) => Promise<unknown>) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
}
