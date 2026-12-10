// Loads the twins table once and prices live pools against it.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildModel, price, type Twin } from './odds.ts';
import type { LivePool } from './live.ts';

export const DATA = join(import.meta.dirname, '..', '..', 'data');
const file = JSON.parse(readFileSync(join(DATA, 'twins.json'), 'utf8'));
export const modelBuiltAt: string = file.builtAt;
// Same universe as live candidates: no raydium-clmm (mostly spoofed copycat pools).
export const twins: Twin[] = (file.twins as Twin[]).filter((t) => t.dex !== 'raydium-clmm');
export const model = buildModel(twins);
console.log(`loaded ${twins.length} twins (built ${modelBuiltAt})`);

export const BAG_SOL = 25; // demo bag until the wallet is connected; the app can pass ?bag=

export function odds(pool: LivePool, bagSol = BAG_SOL) {
  if (!pool.fingerprint) return null;
  const p = price(model, pool.fingerprint.features);
  return {
    pool: { ...pool, fingerprint: undefined },
    fairOdds: p.fairOdds,
    pTenX: p.pTenX,
    probs: p.probs,
    baseRates: p.baseRates,
    twinCount: p.twinCount,
    medianMultiple: p.medianMultiple,
    stake: { fraction: p.stakeFraction, sol: +(p.stakeFraction * bagSol).toFixed(3), bagSol },
    calibratedForAge: pool.ageDays >= 2 && pool.ageDays <= 5,
    pricedAt: new Date().toISOString(),
    _price: p,
  };
}
export type Odds = NonNullable<ReturnType<typeof odds>>;
export type PublicOdds = Omit<Odds, '_price'>;

export const strip = ({ _price, ...rest }: Odds): PublicOdds => rest;

/** FNV-1a: stable per-user-per-day dealing without storing anything. */
export function hash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

export const utcDay = (d = new Date()) => d.toISOString().slice(0, 10);
