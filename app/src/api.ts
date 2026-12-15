// Longshot server client. The CoinGecko key lives on the server only.
// API_URL: EXPO_PUBLIC_API_URL if set (e.g. the Render URL), otherwise the machine serving the dev bundle on :8788,
// so the emulator and a phone on the same Wi-Fi both work without hard-coding an IP.
import Constants from 'expo-constants';
import { useCallback, useEffect, useRef, useState } from 'react';

const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? (devHost ? `http://${devHost}:8788` : 'http://10.0.2.2:8788');

export type Bucket = '10x+' | '2-10x' | 'flat' | 'rekt';
export type Probs = Record<Bucket, number>;

export type PoolOdds = {
  pool: {
    address: string;
    name: string;
    symbol: string;
    image: string | null;
    dex: string;
    baseToken?: string; // the token's mint address
    ageDays: number;
    priceUsd: number;
    change24h: number;
    chips: { k: string; v: string }[];
    /** last ~72 hourly [unixSeconds, closeUsd] */
    candles: [number, number][];
  };
  fairOdds: number;
  pTenX: number;
  probs: Probs;
  baseRates: Probs;
  twinCount: number;
  medianMultiple: number;
  stake: { fraction: number; sol: number; bagSol: number };
  calibratedForAge: boolean;
  pricedAt: string;
};

/** Your personal shot for today: odds when dealt, and odds right now. */
export type Deal = { day: string; boardSize: number; dealt: PoolOdds; now: PoolOdds | null };

export type Board = { day: string; builtAt: string; entries: PoolOdds[] };

export type Outcome = {
  multiple: number;
  peakMultiple: number;
  hit10x: boolean;
  hitDay: number | null;
  realized: number;
  bucket: Bucket;
  dead: boolean;
  path: number[];
};

export type PracticeShot = {
  id: string;
  day: string;
  boardSize: number;
  address: string;
  symbol: string;
  createdAt: string;
  fairOdds: number;
  pTenX: number;
  probs: Probs;
  stakeFraction: number;
  twinCount: number;
  baseRate: number;
  outcome: Outcome;
};

export type SearchResult = { address: string; name: string; dex: string; ageDays: number; reserveUsd: number; volume24h: number };

export type Twins = {
  symbol: string;
  twinCount: number;
  probs: Probs;
  deadShare: number;
  hitShare: number;
  hits: number;
  medianMultiple: number;
  paths: { multiple: number; hit10x: boolean; path: number[] }[];
  closest: {
    name: string;
    createdAt: string;
    match: number;
    multiple: number;
    hit10x: boolean;
    hitDay: number | null;
    bucket: Bucket;
    dead: boolean;
    path: number[];
  }[];
};

export type MarketRow = {
  id: string;
  symbol: string;
  image: string;
  price: number;
  change24h: number;
  change7d: number;
};

const OFFLINE = "Can't reach Longshot. Check your connection and try again.";

export async function get<T>(path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_URL + path);
  } catch {
    // one quiet retry: flaky mobile networks and a server waking from sleep
    await new Promise((r) => setTimeout(r, 2500));
    try {
      res = await fetch(API_URL + path);
    } catch {
      throw new Error(OFFLINE);
    }
  }
  const body = await res.json().catch(() => ({}));
  if (res.status >= 500) throw new Error('Longshot is waking up. Try again in a moment.');
  if (!res.ok) throw new Error(body?.error ?? `Something went wrong (${res.status}).`);
  return body as T;
}

/** Minimal fetch hook: { data, error, loading, reload }. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: !!path });
  const latest = useRef(path);
  latest.current = path;
  const load = useCallback(() => {
    if (!path) return setState({ loading: false }); // nothing to load: drop the old result
    setState((s) => ({ ...s, loading: true, error: undefined }));
    get<T>(path)
      .then((data) => latest.current === path && setState({ data, loading: false })) // ignore answers for an old path
      .catch((e) => latest.current === path && setState({ error: String(e.message ?? e), loading: false }));
  }, [path]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}

export type Backtest = {
  tested: number;
  hitRate: number;
  skill: number;
  deciles: { predicted: number; actual: number; n: number }[];
  rekt: { rate: number; topDecileActual: number };
};
