// Watch-only wallet: the user's public address, persisted. Balances come from /wallet/:address.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { get } from './api';

export type WalletSummary = {
  address: string;
  sol: number;
  totalUsd: number;
  change24h: number;
  unpriced: number;
  holdings: {
    mint: string;
    symbol: string;
    name: string;
    image: string | null;
    amount: number;
    priceUsd: number | null;
    change24h: number | null;
    valueUsd: number | null;
  }[];
};

const KEY = 'longshot.wallet.v1';
let address: string | null = null;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(l: () => void) {
  listeners.add(l);
  if (!loaded) {
    loaded = true;
    AsyncStorage.getItem(KEY).then((a) => {
      address = a;
      emit();
    });
  }
  return () => listeners.delete(l);
}

export const isSolanaAddress = (s: string) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s.trim());

export function useWalletAddress() {
  return useSyncExternalStore(subscribe, () => address);
}

export async function setWalletAddress(a: string | null) {
  address = a?.trim() || null;
  emit();
  if (address) await AsyncStorage.setItem(KEY, address);
  else await AsyncStorage.removeItem(KEY);
}

// One shared balance for the whole app, so Home, Assets and stake sizing always agree.
type Summary = { forAddress: string | null; data?: WalletSummary; error?: string; loading: boolean };
let summary: Summary = { forAddress: null, loading: false };
const summaryListeners = new Set<() => void>();
const emitSummary = () => summaryListeners.forEach((l) => l());

export function reloadWallet() {
  const a = address;
  if (!a) {
    summary = { forAddress: null, loading: false };
    return emitSummary();
  }
  summary = { forAddress: a, data: summary.forAddress === a ? summary.data : undefined, loading: true };
  emitSummary();
  get<WalletSummary>(`/wallet/${a}`)
    .then((data) => {
      if (address === a) summary = { forAddress: a, data, loading: false }; // ignore answers for an old address
    })
    .catch((e) => {
      if (address === a) summary = { forAddress: a, data: summary.data, error: String(e?.message ?? e), loading: false };
    })
    .finally(emitSummary);
}

function subscribeSummary(l: () => void) {
  summaryListeners.add(l);
  const unsub = subscribe(() => {
    if (summary.forAddress !== address) reloadWallet(); // address changed (import, switch, stop watching)
    l();
  });
  if (summary.forAddress !== address && loaded) reloadWallet();
  return () => {
    summaryListeners.delete(l);
    unsub();
  };
}

export function useWallet() {
  const addr = useWalletAddress();
  const s = useSyncExternalStore(subscribeSummary, () => summary);
  const current: Summary = s.forAddress === addr ? s : { forAddress: addr, loading: !!addr };
  return { address: addr, data: current.data, error: current.error, loading: current.loading, reload: reloadWallet };
}

export const DEMO_BAG_SOL = 25;

/** Bag used to size stakes: the imported wallet's SOL, else a demo bag. */
export function useBag() {
  const w = useWallet();
  return w.data ? { sol: w.data.sol, demo: false } : { sol: DEMO_BAG_SOL, demo: true };
}

export const shortAddress = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
