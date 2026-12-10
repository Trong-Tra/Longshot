// Pricing engine: fingerprint -> nearest historical twins -> outcome distribution -> fair odds -> capped Kelly stake.
import { FEATURES, type Bucket, type Features } from '../../pipeline/features.ts';

export type Twin = {
  address: string;
  name: string;
  dex: string;
  createdAt: string;
  features: Features;
  outcome: {
    multiple: number;
    peakMultiple: number;
    hit10x: boolean;
    hitDay: number | null;
    realized: number;
    bucket: Bucket;
    dead: boolean;
    path: number[];
  };
};

export const BUCKETS: Bucket[] = ['10x+', '2-10x', 'flat', 'rekt'];

export type Model = {
  twins: Twin[];
  center: number[];
  scale: number[];
  vectors: number[][];
  baseRates: Record<Bucket, number>;
};

const CLIP = 4;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const quantile = (xs: number[], q: number) => [...xs].sort((a, b) => a - b)[Math.floor(q * (xs.length - 1))];

/** Robust z-scoring (median / IQR) so a few insane pumps don't dominate the distance. */
export function buildModel(twins: Twin[]): Model {
  if (!twins.length) throw new Error('no twins');
  const cols = FEATURES.map((f) => twins.map((t) => t.features[f]));
  const center = cols.map(median);
  const scale = cols.map((c) => (quantile(c, 0.75) - quantile(c, 0.25)) / 1.349 || 1);
  const model: Model = { twins, center, scale, vectors: [], baseRates: {} as Record<Bucket, number> };
  model.vectors = twins.map((t) => normalise(model, t.features));
  for (const b of BUCKETS) model.baseRates[b] = twins.filter((t) => t.outcome.bucket === b).length / twins.length;
  return model;
}

export function normalise(model: Model, f: Features): number[] {
  return FEATURES.map((k, i) => Math.max(-CLIP, Math.min(CLIP, (f[k] - model.center[i]) / model.scale[i])));
}

/** American odds from a probability: 4% -> +2400, 60% -> -150. */
export function americanOdds(p: number): number {
  const q = Math.min(Math.max(p, 0.001), 0.999);
  const raw = q <= 0.5 ? ((1 - q) / q) * 100 : -(q / (1 - q)) * 100;
  const step = Math.abs(raw) >= 1000 ? 50 : Math.abs(raw) >= 300 ? 10 : 5;
  return Math.round(raw / step) * step;
}

/**
 * Growth-optimal fraction of bag for buying the token at market, given the twins' multiples.
 * Multiples are capped (one 400x twin shouldn't size the bet) and charged round-trip costs.
 * Returns quarter-Kelly, hard-capped at `cap`.
 */
export function kellyFraction(multiples: number[], { cost = 0.03, maxMultiple = 30, cap = 0.01 } = {}): number {
  const ms = multiples.map((m) => Math.min(m, maxMultiple) * (1 - cost));
  const growth = (f: number) => ms.reduce((a, m) => a + Math.log(1 - f + f * m), 0) / ms.length;
  let best = 0;
  let bestG = 0;
  for (let f = 0.0005; f < 0.5; f += 0.0005) {
    const g = growth(f);
    if (g > bestG) [best, bestG] = [f, g];
  }
  return Math.min(best / 4, cap);
}

export type Price = ReturnType<typeof price>;

export function price(model: Model, features: Features, opts: { k?: number; prior?: number } = {}) {
  const n = model.twins.length;
  const k = Math.min(n, opts.k ?? Math.max(30, Math.min(250, Math.round(n * 0.15))));
  const prior = opts.prior ?? 20; // pseudo-counts pulling small neighbourhoods toward base rates
  const v = normalise(model, features);

  const nearest = model.vectors
    .map((u, i) => ({ i, d: Math.sqrt(u.reduce((a, x, j) => a + (x - v[j]) ** 2, 0)) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, k);

  const counts = Object.fromEntries(BUCKETS.map((b) => [b, 0])) as Record<Bucket, number>;
  for (const { i } of nearest) counts[model.twins[i].outcome.bucket]++;
  const probs = Object.fromEntries(
    BUCKETS.map((b) => [b, (counts[b] + prior * model.baseRates[b]) / (k + prior)]),
  ) as Record<Bucket, number>;

  // size on what the shot actually pays: auto-sell at 10x if it hit, else the day-33 price
  const multiples = nearest.map(({ i }) => model.twins[i].outcome.realized);
  const fraction = kellyFraction(multiples);
  const sqrtDim = Math.sqrt(FEATURES.length);

  return {
    twinCount: k,
    probs,
    baseRates: model.baseRates,
    pTenX: probs['10x+'],
    fairOdds: americanOdds(probs['10x+']),
    medianMultiple: median(multiples),
    stakeFraction: fraction,
    twins: nearest.map(({ i, d }) => ({
      ...model.twins[i],
      match: Math.round(100 * Math.exp(-d / sqrtDim)),
    })),
  };
}
