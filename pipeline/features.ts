// Fingerprint + outcome math, shared by the offline pipeline and (later) the server for live tokens.
// Only uses hourly OHLCV, so it works on the Demo plan and is identical for historical and live pools.

export type Candle = { t: number; o: number; h: number; l: number; c: number; v: number };

const H = 3600;
const D = 24 * H;
export const ENTRY_DAY = 3;
export const OUTCOME_DAY = 33;

/** Feature names, in the order used for nearest-neighbour distance. */
export const FEATURES = ['ret3d', 'retLast24h', 'logVol3d', 'volAccel', 'volatility', 'drawdown', 'activeHours'] as const;
export type Features = Record<(typeof FEATURES)[number], number>;

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Last close at or before time t (forward-fill). */
function closeAt(candles: Candle[], t: number): number | undefined {
  let px: number | undefined;
  for (const c of candles) {
    if (c.t > t) break;
    px = c.c;
  }
  return px;
}

/**
 * Fingerprint of a pool at `ENTRY_DAY` days after creation t0 (unix seconds),
 * using only candles before the entry time. Returns undefined if nothing traded.
 */
export function fingerprint(
  candles: Candle[],
  t0: number,
  tEntry = t0 + ENTRY_DAY * D, // live tokens: "now", ideally ~3 days after launch
): { features: Features; entry: number } | undefined {
  const spanH = Math.max(1, (tEntry - t0) / H);
  const early = candles.filter((c) => c.t < tEntry);
  if (early.length < 3) return undefined;

  const entry = early[early.length - 1].c;
  const first = early[0].o > 0 ? early[0].o : early[0].c;
  const at48 = closeAt(early, tEntry - D) ?? first;
  const peak = Math.max(...early.map((c) => c.h));

  const vol = (from: number, to: number) => sum(early.filter((c) => c.t >= from && c.t < to).map((c) => c.v));
  const volLastDay = vol(tEntry - D, tEntry);
  const volBeforeLastDay = vol(t0 - H, tEntry - D) / Math.max((tEntry - D - t0) / D, 1); // per-day rate

  const rets: number[] = [];
  for (let i = 1; i < early.length; i++) rets.push(Math.log(early[i].c / early[i - 1].c));
  const mean = sum(rets) / Math.max(rets.length, 1);
  const volatility = Math.sqrt(sum(rets.map((r) => (r - mean) ** 2)) / Math.max(rets.length - 1, 1));

  return {
    entry,
    features: {
      ret3d: Math.log(entry / first),
      retLast24h: Math.log(entry / at48),
      logVol3d: Math.log10(1 + sum(early.map((c) => c.v))),
      volAccel: Math.log((1 + volLastDay) / (1 + volBeforeLastDay)),
      volatility,
      drawdown: Math.log(entry / peak),
      activeHours: Math.min(1, early.filter((c) => c.t >= t0).length / spanH),
    },
  };
}

export type Bucket = '10x+' | '2-10x' | 'flat' | 'rekt';
export const HIT_MULTIPLE = 10;
export const bucketOf = (multiple: number, hit = multiple >= HIT_MULTIPLE): Bucket =>
  hit ? '10x+' : multiple >= 2 ? '2-10x' : multiple > 0.2 ? 'flat' : 'rekt';

/**
 * What happened between entry (day 3) and day 33. `path` = daily multiple vs entry, day 3..33.
 * A shot is "buy at entry, auto-sell if an hourly close reaches 10x": hit10x / hitDay / realized describe that;
 * `multiple` is the plain day-33 price vs entry.
 */
export function outcome(candles: Candle[], t0: number, entry: number) {
  const tEntry = t0 + ENTRY_DAY * D;
  const tEnd = t0 + OUTCOME_DAY * D;
  const after = candles.filter((c) => c.t >= tEntry && c.t <= tEnd);
  const final = closeAt(candles, tEnd) ?? entry;
  const multiple = final / entry;
  const peakMultiple = after.length ? Math.max(...after.map((c) => c.h)) / entry : 1;
  const hitCandle = after.find((c) => c.c / entry >= HIT_MULTIPLE); // closes, not wicks
  const hit10x = !!hitCandle;
  const lastTrade = candles.length ? candles[candles.length - 1].t : tEntry;
  const path: number[] = [];
  for (let d = ENTRY_DAY; d <= OUTCOME_DAY; d++) {
    const px = closeAt(candles, t0 + d * D);
    path.push(+((px ?? entry) / entry).toPrecision(4));
  }
  return {
    multiple: +multiple.toPrecision(4),
    peakMultiple: +peakMultiple.toPrecision(4),
    hit10x,
    hitDay: hitCandle ? +((hitCandle.t - t0) / D).toFixed(1) : null,
    realized: hit10x ? HIT_MULTIPLE : +multiple.toPrecision(4),
    bucket: bucketOf(multiple, hit10x),
    dead: tEnd - Math.min(lastTrade, tEnd) > 7 * D || after.filter((c) => c.t > tEnd - 7 * D).length === 0,
    path,
  };
}
