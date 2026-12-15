// Local ledger of decisions (Take / Pass), persisted in AsyncStorage, plus calibration scoring.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { Bucket, PoolOdds, PracticeShot, Probs } from './api';

export type Shot = {
  id: string; // `${day}:${poolAddress}` or `practice:${day}:${poolAddress}`
  day: string; // UTC yyyy-mm-dd the shot was dealt
  poolAddress: string;
  symbol: string;
  decision: 'take' | 'pass';
  mode: 'paper' | 'live';
  practice?: boolean;
  fairOdds: number;
  pTenX: number;
  baseRate: number; // base 10x rate of the model that priced it (the benchmark)
  probs: Probs;
  entryPriceUsd: number;
  stakeSol: number;
  decidedAt: string;
  resolvesAt: string;
  txSig?: string; // live shots: the swap's transaction signature
  resolved?: { multiple: number; realized: number; hit10x: boolean; bucket: Bucket; at: string };
};

const KEY = 'longshot.shots.v2';
const RESOLVE_DAYS = 30;
let shots: Shot[] = [];
let loaded = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());
const persist = () => AsyncStorage.setItem(KEY, JSON.stringify(shots));

async function load() {
  if (loaded) return;
  loaded = true;
  const raw = await AsyncStorage.getItem(KEY);
  shots = raw ? JSON.parse(raw) : [];
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  load();
  return () => listeners.delete(l);
}

export function useShots() {
  return useSyncExternalStore(subscribe, () => shots);
}

function upsert(shot: Shot) {
  shots = [shot, ...shots.filter((s) => s.id !== shot.id)];
  emit();
  return persist();
}

export function decide(day: string, o: PoolOdds, decision: Shot['decision'], mode: Shot['mode'], txSig?: string) {
  const now = new Date();
  return upsert({
    id: `${day}:${o.pool.address}`,
    day,
    poolAddress: o.pool.address,
    symbol: o.pool.symbol,
    decision,
    mode,
    fairOdds: o.fairOdds,
    pTenX: o.pTenX,
    baseRate: o.baseRates['10x+'],
    probs: o.probs,
    entryPriceUsd: o.pool.priceUsd,
    stakeSol: decision === 'take' ? o.stake.sol : 0,
    decidedAt: now.toISOString(),
    resolvesAt: new Date(now.getTime() + RESOLVE_DAYS * 86_400_000).toISOString(),
    ...(txSig ? { txSig } : {}),
  });
}

/** Practice shots happened in the past, so they resolve the moment you decide. */
export function decidePractice(p: PracticeShot, decision: Shot['decision'], bagSol: number) {
  const now = new Date().toISOString();
  return upsert({
    id: p.id,
    day: p.day,
    poolAddress: p.address,
    symbol: p.symbol,
    decision,
    mode: 'paper',
    practice: true,
    fairOdds: p.fairOdds,
    pTenX: p.pTenX,
    baseRate: p.baseRate,
    probs: p.probs,
    entryPriceUsd: 0,
    stakeSol: decision === 'take' ? +(p.stakeFraction * bagSol).toFixed(3) : 0,
    decidedAt: now,
    resolvesAt: now,
    resolved: {
      multiple: p.outcome.multiple,
      realized: p.outcome.realized,
      hit10x: p.outcome.hit10x,
      bucket: p.outcome.bucket,
      at: now,
    },
  });
}

export function undo(id: string) {
  shots = shots.filter((s) => s.id !== id);
  emit();
  return persist();
}

export function resetPractice() {
  shots = shots.filter((s) => !s.practice);
  emit();
  return persist();
}

/** Consecutive UTC days (ending today or yesterday) with a real (non-practice) decision. */
export function streak(list: Shot[], today = new Date().toISOString().slice(0, 10)) {
  const days = new Set(list.filter((s) => !s.practice).map((s) => s.day));
  let n = 0;
  const d = new Date(`${today}T00:00:00Z`);
  if (!days.has(today)) d.setUTCDate(d.getUTCDate() - 1);
  while (days.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}

/**
 * Your forecast for "hits 10x": Take = you think it's likelier than the odds say (p x 1.5),
 * Pass = less likely (p x 0.5).
 */
export const userForecast = (s: Pick<Shot, 'decision' | 'pTenX'>) =>
  Math.min(0.99, Math.max(0.001, s.decision === 'take' ? s.pTenX * 1.5 : s.pTenX * 0.5));

/** Brier scores over resolved shots (lower is better): you vs the model's base rate alone. */
export function calibration(list: Shot[]) {
  const done = list.filter((s) => s.resolved);
  if (!done.length) return null;
  const y = (s: Shot) => (s.resolved!.hit10x ? 1 : 0);
  const mean = (f: (s: Shot) => number) => done.reduce((a, s) => a + f(s), 0) / done.length;
  return {
    n: done.length,
    you: mean((s) => (userForecast(s) - y(s)) ** 2),
    base: mean((s) => (s.baseRate - y(s)) ** 2),
    model: mean((s) => (s.pTenX - y(s)) ** 2),
  };
}

/** Paper P&L in SOL: a hit auto-sells at 10x, otherwise the day-33 price. */
export const pnl = (list: Shot[]) =>
  list.reduce((a, s) => a + (s.decision === 'take' && s.resolved ? s.stakeSol * (s.resolved.realized - 1) : 0), 0);
