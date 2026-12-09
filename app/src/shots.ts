// Local ledger of daily decisions (Take / Pass), persisted in AsyncStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import type { Bucket, PoolOdds, Probs } from './api';

export type Shot = {
  id: string; // `${day}:${poolAddress}`
  day: string; // UTC yyyy-mm-dd the shot was offered
  poolAddress: string;
  symbol: string;
  decision: 'take' | 'pass';
  mode: 'paper' | 'live';
  fairOdds: number;
  pTenX: number;
  probs: Probs;
  entryPriceUsd: number;
  stakeSol: number;
  decidedAt: string;
  resolvesAt: string; // decidedAt + 30 days
  resolved?: { multiple: number; bucket: Bucket; at: string };
};

const KEY = 'longshot.shots.v1';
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

export function decide(day: string, o: PoolOdds, decision: Shot['decision'], mode: Shot['mode']) {
  const now = new Date();
  const shot: Shot = {
    id: `${day}:${o.pool.address}`,
    day,
    poolAddress: o.pool.address,
    symbol: o.pool.symbol,
    decision,
    mode,
    fairOdds: o.fairOdds,
    pTenX: o.pTenX,
    probs: o.probs,
    entryPriceUsd: o.pool.priceUsd,
    stakeSol: decision === 'take' ? o.stake.sol : 0,
    decidedAt: now.toISOString(),
    resolvesAt: new Date(now.getTime() + RESOLVE_DAYS * 86_400_000).toISOString(),
  };
  shots = [shot, ...shots.filter((s) => s.id !== shot.id)];
  emit();
  return persist();
}

export function undo(id: string) {
  shots = shots.filter((s) => s.id !== id);
  emit();
  return persist();
}

/** Consecutive UTC days (ending today or yesterday) with a decision. */
export function streak(list: Shot[], today = new Date().toISOString().slice(0, 10)) {
  const days = new Set(list.map((s) => s.day));
  let n = 0;
  const d = new Date(`${today}T00:00:00Z`);
  if (!days.has(today)) d.setUTCDate(d.getUTCDate() - 1);
  while (days.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}
