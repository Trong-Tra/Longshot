// Longshot server client. Set EXPO_PUBLIC_API_URL (e.g. http://192.168.1.20:8788 on a phone,
// http://10.0.2.2:8788 on the Android emulator). The CoinGecko key lives on the server only.
import { useCallback, useEffect, useState } from 'react';

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:8788';

export type Bucket = '10x+' | '2-10x' | 'flat' | 'rekt';
export type Probs = Record<Bucket, number>;

export type PoolOdds = {
  pool: {
    address: string;
    name: string;
    symbol: string;
    image: string | null;
    dex: string;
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
};

export type Today = { day: string; shot: PoolOdds; alsoPriced: { address: string; symbol: string; fairOdds: number }[] };

export type Twins = {
  symbol: string;
  twinCount: number;
  probs: Probs;
  deadShare: number;
  paths: { multiple: number; path: number[] }[];
  closest: { name: string; createdAt: string; match: number; multiple: number; bucket: Bucket; dead: boolean }[];
};

export type MarketRow = {
  id: string;
  symbol: string;
  image: string;
  price: number;
  change24h: number;
  change7d: number;
};

export async function get<T>(path: string): Promise<T> {
  const res = await fetch(API_URL + path);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error ?? `HTTP ${res.status}`);
  return body as T;
}

/** Minimal fetch hook: { data, error, loading, reload }. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: !!path });
  const load = useCallback(() => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    get<T>(path)
      .then((data) => setState({ data, loading: false }))
      .catch((e) => setState({ error: String(e.message ?? e), loading: false }));
  }, [path]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}
