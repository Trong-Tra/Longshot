// "Does it work?" The walk-forward backtest, shown as two plain comparisons.
import { View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApi, type Backtest } from '@/api';
import { C } from '@/theme';
import { Label, T } from '@/ui';

function Bars({ rows }: { rows: { label: string; value: number; color: string }[] }) {
  const max = Math.max(...rows.map((r) => r.value), 1e-9);
  return (
    <View style={{ gap: 6 }}>
      {rows.map((r) => (
        <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T size={12} color={C.muted} style={{ width: 92 }}>
            {r.label}
          </T>
          <View style={{ flex: 1, height: 12, borderRadius: 6, backgroundColor: C.bg, overflow: 'hidden' }}>
            <View style={{ width: `${(r.value / max) * 100}%`, height: '100%', borderRadius: 6, backgroundColor: r.color }} />
          </View>
          <T mono bold size={12} style={{ width: 44, textAlign: 'right' }}>
            {(r.value * 100).toFixed(1)}%
          </T>
        </View>
      ))}
    </View>
  );
}

export function TrackRecord() {
  const { data } = useApi<Backtest>('/backtest');
  if (!data) return null;
  const d = data.deciles;
  const top = (d[0].actual * d[0].n + d[1].actual * d[1].n) / (d[0].n + d[1].n);
  const bottom = (d[8].actual * d[8].n + d[9].actual * d[9].n) / (d[8].n + d[9].n);

  return (
    <Animated.View entering={FadeInDown.delay(200).duration(350)} style={{ backgroundColor: C.surface, borderRadius: 20, padding: 16, gap: 14 }}>
      <View style={{ gap: 2 }}>
        <Label>Does it work?</Label>
        <T size={13} color={C.muted}>
          Tested blind on {data.tested.toLocaleString('en-US')} later tokens it never saw.
        </T>
      </View>
      <View style={{ gap: 6 }}>
        <T bold size={14}>
          Hit 10×
        </T>
        <Bars
          rows={[
            { label: 'rated highest', value: top, color: C.accent },
            { label: 'rated lowest', value: bottom, color: C.ghost },
          ]}
        />
      </View>
      <View style={{ gap: 6 }}>
        <T bold size={14}>
          Lost 80%+
        </T>
        <Bars
          rows={[
            { label: 'flagged', value: data.rekt.topDecileActual, color: C.down },
            { label: 'all tokens', value: data.rekt.rate, color: C.ghost },
          ]}
        />
      </View>
    </Animated.View>
  );
}
