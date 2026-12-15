import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApi, type Twins } from '@/api';
import { useCountUp } from '@/anim';
import { Sparkline } from '@/icons';
import { bucketColor, C, fmtMultiple } from '@/theme';
import { ErrorState, Label, Loading, T } from '@/ui';
import { Spaghetti } from './Spaghetti';
import { TrackRecord } from './TrackRecord';

const month = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short' });

function Tile({ value, label, color = C.text, delay }: { value: string; label: string; color?: string; delay: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(350)} style={{ flex: 1, backgroundColor: C.surface, borderRadius: 16, padding: 12, gap: 2 }}>
      <T mono bold size={22} color={color}>
        {value}
      </T>
      <T size={11} color={C.muted}>
        {label}
      </T>
    </Animated.View>
  );
}

export function TwinsView({ poolAddress }: { poolAddress: string }) {
  const { data, error, loading, reload } = useApi<Twins>(`/pool/${poolAddress}/twins`);
  const count = useCountUp(data?.twinCount ?? 0, { from: 0, duration: 900 });
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data || loading) return <Loading label="Finding twins" />;

  return (
    <View style={{ gap: 16 }}>
      <View>
        <T mono bold size={56} color={C.accent} style={{ letterSpacing: -2, lineHeight: 60 }}>
          {Math.round(count)}
        </T>
        <T size={15}>
          tokens looked like <T bold>${data.symbol}</T> at day 3
        </T>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Tile value={String(data.hits)} label="hit 10×" color={C.accent} delay={100} />
        <Tile value={fmtMultiple(data.medianMultiple)} label="median, day 33" color={data.medianMultiple < 1 ? C.down : C.up} delay={180} />
        <Tile value={`${Math.round(data.deadShare * 100)}%`} label="dead" delay={260} />
      </View>

      <View style={{ backgroundColor: C.surface, borderRadius: 20, padding: 14 }}>
        <Spaghetti paths={data.paths} />
      </View>

      <View style={{ gap: 2 }}>
        <Label>Closest twins</Label>
        {data.closest.map((t, i) => (
          <Animated.View
            key={i}
            entering={FadeInDown.delay(350 + i * 60).duration(300)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, borderBottomWidth: 1, borderBottomColor: C.border }}>
            <View style={{ flex: 1 }}>
              <T mono bold size={14} numberOfLines={1}>
                ${t.name}
              </T>
              <T mono size={11} color={C.muted}>
                {month(t.createdAt)} · {t.match}% match
              </T>
            </View>
            <Sparkline points={t.path.map((m) => Math.log10(Math.max(m, 0.01)))} width={64} height={26} color={t.hit10x ? C.accent : t.multiple >= 1 ? C.up : C.ghost} />
            <T mono bold size={14} color={t.hit10x ? C.accent : t.bucket === 'flat' ? C.muted : bucketColor[t.bucket]} style={{ width: 82, textAlign: 'right' }}>
              {t.hit10x ? `10× d${Math.round(t.hitDay ?? 0)}` : t.multiple < 0.01 || (t.dead && t.multiple < 0.2) ? 'dead' : fmtMultiple(t.multiple)}
            </T>
          </Animated.View>
        ))}
      </View>

      <TrackRecord />

      <T size={11} color={C.muted}>
        Dead pools counted. Delisted rugs may be missing, so odds lean optimistic.
      </T>
    </View>
  );
}
