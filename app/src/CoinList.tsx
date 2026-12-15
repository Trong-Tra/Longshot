// Home's Pinned / All coin list: CoinGecko majors by market cap, 20 at a time, with pins.
import { useEffect, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { get, useApi, type MarketRow } from './api';
import { togglePin, usePins } from './pins';
import { C, changeColor, fmtPct, fmtUsd } from './theme';
import { Button, ErrorState, Loading, T } from './ui';

function Star({ on }: { on: boolean }) {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"
        fill={on ? C.accent : 'none'}
        stroke={on ? C.accent : C.muted}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function Row({ r, pinned }: { r: MarketRow; pinned: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 56, borderBottomWidth: 1, borderBottomColor: C.border }}>
      <Image source={{ uri: r.image }} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.border }} />
      <View style={{ flex: 1 }}>
        <T bold numberOfLines={1}>
          {r.symbol}
        </T>
        <T mono size={12} color={C.muted} numberOfLines={1}>
          {fmtUsd(r.price)}
        </T>
      </View>
      <T mono size={13} color={changeColor(r.change24h ?? 0)} style={{ width: 60, textAlign: 'right' }}>
        {r.change24h != null ? fmtPct(r.change24h) : '—'}
      </T>
      <T mono size={13} color={changeColor(r.change7d ?? 0)} style={{ width: 60, textAlign: 'right' }}>
        {r.change7d != null ? fmtPct(r.change7d) : '—'}
      </T>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={pinned ? `Unpin ${r.symbol}` : `Pin ${r.symbol}`}
        onPress={() => togglePin(r.id)}
        hitSlop={8}
        style={{ width: 32, height: 44, alignItems: 'flex-end', justifyContent: 'center' }}>
        <Star on={pinned} />
      </Pressable>
    </View>
  );
}

function AllCoins({ pins, reloadKey }: { pins: string[]; reloadKey: number }) {
  const [rows, setRows] = useState<MarketRow[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (p: number) => {
    setLoading(true);
    setError(null);
    try {
      const next = await get<MarketRow[]>(`/market?page=${p}`);
      setRows((prev) => {
        const seen = new Set(p === 1 ? [] : prev.map((r) => r.id));
        return [...(p === 1 ? [] : prev), ...next.filter((r) => !seen.has(r.id))];
      });
      setPage(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadKey]);

  if (error && !rows.length) return <ErrorState message={error} onRetry={() => load(1)} />;
  if (!rows.length) return <Loading />;
  return (
    <View>
      {rows.map((r) => (
        <Row key={r.id} r={r} pinned={pins.includes(r.id)} />
      ))}
      <Button kind="ghost" label={loading ? 'Loading…' : 'Load more'} disabled={loading} onPress={() => load(page + 1)} style={{ marginTop: 12, height: 48 }} />
    </View>
  );
}

function PinnedCoins({ pins }: { pins: string[] }) {
  const { data, error, reload } = useApi<MarketRow[]>(pins.length ? `/market?ids=${pins.join(',')}` : null);
  if (!pins.length)
    return (
      <View style={{ paddingVertical: 24, alignItems: 'center', gap: 8 }}>
        <Star on={false} />
        <T color={C.muted} size={13}>
          Tap the star on any coin to pin it here.
        </T>
      </View>
    );
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading />;
  // keep the order the user pinned them in
  const byId = new Map(data.map((r) => [r.id, r]));
  return (
    <View>
      {pins.map((id) => byId.get(id)).filter((r): r is MarketRow => !!r).map((r) => (
        <Row key={r.id} r={r} pinned />
      ))}
    </View>
  );
}

export function CoinList({ filter, reloadKey }: { filter: 'pinned' | 'all'; reloadKey: number }) {
  const pins = usePins();
  return filter === 'pinned' ? <PinnedCoins pins={pins} /> : <AllCoins pins={pins} reloadKey={reloadKey} />;
}
