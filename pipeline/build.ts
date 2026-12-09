// Step 2: one hourly OHLCV call per pool -> day-3 fingerprint + day-33 outcome. Output: data/twins.json
//
//   node --env-file=server/.env pipeline/build.ts
// Re-runnable: OHLCV responses are cached, so a re-run only fetches pools not yet seen.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cg, callsMade, BudgetExceeded, pool } from './cg.ts';
import { fingerprint, outcome, type Candle } from './features.ts';

const DATA = join(import.meta.dirname, '..', 'data');
const H = 3600;
const pools: any[] = JSON.parse(readFileSync(join(DATA, 'pools.json'), 'utf8'));
const LIMIT = Number(process.env.POOL_LIMIT ?? pools.length);
// Universe: pools that actually traded in their first 3 days (live shot candidates always do).
const MIN_VOL3D_USD = Number(process.env.MIN_VOL3D_USD ?? 10_000);

const twins: any[] = [];
const skipped: Record<string, number> = {};
const skip = (why: string) => (skipped[why] = (skipped[why] ?? 0) + 1);

let done = 0;
try {
  await pool(pools.slice(0, LIMIT), 8, async (p) => {
    if (++done % 500 === 0) console.log(`pools ${done}/${LIMIT}, twins ${twins.length}, calls ${callsMade()}`);
    const t0 = Math.floor(Date.parse(p.createdAt) / 1000);
    if (t0 + 34 * 24 * H > Date.now() / 1000) return skip('too young');

    let r;
    try {
      r = await cg(`/onchain/networks/solana/pools/${p.address}/ohlcv/hour`, {
        aggregate: 1,
        limit: 1000,
        before_timestamp: t0 + 34 * 24 * H,
        currency: 'usd',
      });
    } catch (e) {
      if (e instanceof BudgetExceeded) throw e;
      console.warn(String(e).slice(0, 160));
      return skip('ohlcv error');
    }
    const candles: Candle[] = (r?.data?.attributes?.ohlcv_list ?? [])
      .map((c: number[]) => ({ t: c[0], o: c[1], h: c[2], l: c[3], c: c[4], v: c[5] }))
      .filter((c: Candle) => c.t >= t0 - H && c.c > 0)
      .sort((a: Candle, b: Candle) => a.t - b.t);

    const fp = fingerprint(candles, t0);
    if (!fp) return skip('no trades in first 3 days');
    if (10 ** fp.features.logVol3d - 1 < MIN_VOL3D_USD) return skip(`day-3 volume < $${MIN_VOL3D_USD}`);
    twins.push({
      address: p.address,
      name: p.name.replace(/ \/ SOL$/, ''),
      dex: p.dex,
      createdAt: p.createdAt,
      features: fp.features,
      entryPriceUsd: fp.entry,
      outcome: outcome(candles, t0, fp.entry),
    });
  });
} catch (e) {
  if (!(e instanceof BudgetExceeded)) throw e;
  console.warn(String(e));
}
twins.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

writeFileSync(
  join(DATA, 'twins.json'),
  JSON.stringify({ builtAt: new Date().toISOString(), entryDay: 3, outcomeDay: 33, minVol3dUsd: MIN_VOL3D_USD, count: twins.length, skipped, twins }),
);

const buckets: Record<string, number> = {};
for (const t of twins) buckets[t.outcome.bucket] = (buckets[t.outcome.bucket] ?? 0) + 1;
const pct = (n: number) => `${((100 * n) / Math.max(twins.length, 1)).toFixed(1)}%`;
console.log(`twins: ${twins.length}  network calls: ${callsMade()}  skipped:`, skipped);
for (const b of ['10x+', '2-10x', 'flat', 'rekt']) console.log(`  ${b.padEnd(6)} ${String(buckets[b] ?? 0).padStart(5)}  ${pct(buckets[b] ?? 0)}`);
console.log(`  dead by day 33 (no trades in final 7 days): ${pct(twins.filter((t) => t.outcome.dead).length)}`);
