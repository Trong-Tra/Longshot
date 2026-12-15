// Does the twins model know anything? Walk-forward backtest with no lookahead.
// Each week's tokens are priced only by twins whose 33-day outcome was already known before that week,
// then compared with what actually happened. Output: data/backtest.json (served at /backtest).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FEATURES } from './features.ts';
import { buildModel, price, type Twin } from '../server/src/odds.ts';

const DATA = join(import.meta.dirname, '..', 'data');
const DAY = 86_400_000;
const WEEK = 7 * DAY;
const MIN_TRAIN = 1500;

const file = JSON.parse(readFileSync(join(DATA, 'twins.json'), 'utf8'));
const twins: Twin[] = (file.twins as Twin[])
  .filter((t) => t.dex !== 'raydium-clmm' && FEATURES.every((f) => Number.isFinite(t.features[f])))
  .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

const entry = (t: Twin) => Date.parse(t.createdAt) + 3 * DAY;
type Row = { p: number; base: number; hit: number; rektP: number; rekt: number; realized: number; stake: number };
const rows: Row[] = [];

const first = entry(twins[0]);
const last = entry(twins[twins.length - 1]);
for (let w = first; w < last; w += WEEK) {
  const train = twins.filter((t) => entry(t) + 30 * DAY < w); // outcome known before the week starts
  if (train.length < MIN_TRAIN) continue;
  const model = buildModel(train);
  for (const t of twins.filter((x) => entry(x) >= w && entry(x) < w + WEEK)) {
    const p = price(model, t.features, { prior: Number(process.env.PRIOR ?? 20), k: process.env.K ? Number(process.env.K) : undefined });
    rows.push({
      p: p.pTenX,
      base: model.baseRates['10x+'],
      hit: t.outcome.hit10x ? 1 : 0,
      rektP: p.probs.rekt,
      rekt: t.outcome.bucket === 'rekt' ? 1 : 0,
      realized: t.outcome.realized,
      stake: p.stakeFraction,
    });
  }
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
const brierModel = mean(rows.map((r) => (r.p - r.hit) ** 2));
const brierBase = mean(rows.map((r) => (r.base - r.hit) ** 2));
const hitRate = mean(rows.map((r) => r.hit));

// rank by the model's 10x probability: how often did the top slice actually hit?
const ranked = [...rows].sort((a, b) => b.p - a.p);
const decile = (i: number) => ranked.slice(Math.floor((i * ranked.length) / 10), Math.floor(((i + 1) * ranked.length) / 10));
const deciles = Array.from({ length: 10 }, (_, i) => {
  const d = decile(i);
  return { predicted: mean(d.map((r) => r.p)), actual: mean(d.map((r) => r.hit)), n: d.length };
});
const rankedRekt = [...rows].sort((a, b) => b.rektP - a.rektP);
const topRekt = rankedRekt.slice(0, Math.floor(rankedRekt.length / 10));

// the shots the model said to size (stake > 0) vs everything
const staked = rows.filter((r) => r.stake > 0);

const out = {
  builtAt: new Date().toISOString(),
  twinsBuiltAt: file.builtAt,
  tested: rows.length,
  hitRate,
  brierModel,
  brierBase,
  skill: 1 - brierModel / brierBase, // > 0 means better than the base rate alone
  topDecile: deciles[0],
  bottomDecile: deciles[9],
  lift: deciles[0].actual / hitRate,
  deciles,
  rekt: { rate: mean(rows.map((r) => r.rekt)), topDecileActual: mean(topRekt.map((r) => r.rekt)) },
  staked: { n: staked.length, hitRate: mean(staked.map((r) => r.hit)), meanRealized: mean(staked.map((r) => r.realized)) },
  all: { meanRealized: mean(rows.map((r) => r.realized)) },
};
writeFileSync(join(DATA, 'backtest.json'), JSON.stringify(out, null, 2));

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
console.log(`tested ${rows.length} tokens, walk-forward by week, no lookahead`);
console.log(`10x hit rate ${pct(hitRate)}`);
console.log(`Brier model ${brierModel.toFixed(4)} vs base ${brierBase.toFixed(4)}  skill ${pct(out.skill)}`);
for (const [i, d] of deciles.entries()) console.log(`  decile ${i + 1}: predicted ${pct(d.predicted)}  actual ${pct(d.actual)}  (n=${d.n})`);
console.log(`top decile hits ${pct(deciles[0].actual)} = ${out.lift.toFixed(1)}x the base rate; bottom ${pct(deciles[9].actual)}`);
console.log(`rekt: overall ${pct(out.rekt.rate)}, model's top-decile rekt ${pct(out.rekt.topDecileActual)}`);
console.log(`staked shots: ${staked.length}, hit ${pct(out.staked.hitRate)}, mean realized ${out.staked.meanRealized.toFixed(2)}x vs all ${out.all.meanRealized.toFixed(2)}x`);
