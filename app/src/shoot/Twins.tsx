import { View } from 'react-native';
import { useApi, type Twins } from '@/api';
import { bucketColor, C, fmtMultiple } from '@/theme';
import { ErrorState, Label, Loading, T } from '@/ui';
import { Spaghetti } from './Spaghetti';

const month = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

export function TwinsView({ poolAddress }: { poolAddress: string }) {
  const { data, error, loading, reload } = useApi<Twins>(`/pool/${poolAddress}/twins`);
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data || loading) return <Loading label="Finding twins" />;

  return (
    <View style={{ gap: 14 }}>
      <View style={{ gap: 4 }}>
        <T bold size={20} style={{ letterSpacing: -0.2 }}>
          {data.twinCount} tokens looked like ${data.symbol}
        </T>
        <T size={13} color={C.muted} style={{ lineHeight: 18 }}>
          Past Solana pools with the same fingerprint at day 3, matched on CoinGecko on-chain history. Here is what they did next.
        </T>
      </View>

      <View style={{ backgroundColor: C.surface, borderRadius: 20, padding: 14 }}>
        <Spaghetti paths={data.paths} />
      </View>

      <View style={{ gap: 8 }}>
        <Label>Closest twins</Label>
        {data.closest.map((t, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, borderBottomWidth: 1, borderBottomColor: C.border }}>
            <T mono bold size={14} numberOfLines={1} style={{ width: 110 }}>
              ${t.name}
            </T>
            <T size={12} color={C.muted} style={{ flex: 1 }}>
              {month(t.createdAt)} · match {t.match}%
            </T>
            <T mono bold size={14} color={t.hit10x ? C.accent : t.bucket === 'flat' ? C.muted : bucketColor[t.bucket]}>
              {t.hit10x ? `Hit 10× · d${Math.round(t.hitDay ?? 0)}` : t.dead && t.multiple < 0.2 ? 'Dead' : fmtMultiple(t.multiple)}
            </T>
          </View>
        ))}
      </View>

      <T size={11} color={C.muted} style={{ lineHeight: 16 }}>
        {Math.round(data.deadShare * 100)}% of these twins had stopped trading by day 33 and are counted. Pools that were
        rugged and delisted can be missing from history, so these odds lean optimistic.
      </T>
    </View>
  );
}
