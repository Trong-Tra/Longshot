import { ScrollView, View } from 'react-native';

import { useCountUp } from '@/anim';
import { IconHistory } from '@/AppHeader';
import { useShots, type Shot } from '@/shots';
import { C, fmtMultiple } from '@/theme';
import { T } from '@/ui';
import { withSheet } from '@/Sheet';

const shortDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** A call is a hit when the swipe was right: took a token that touched 10×, or passed on one that didn't. */
const isHit = (s: Shot) => (s.decision === 'take') === !!s.resolved?.hit10x;

function Count({ value, color }: { value: number; color: string }) {
  const v = useCountUp(value, { duration: 700 });
  return (
    <T mono bold size={56} color={color} style={{ letterSpacing: -2 }}>
      {Math.round(v)}
    </T>
  );
}

function Row({ s }: { s: Shot }) {
  const r = s.resolved!;
  const hit = isHit(s);
  const took = s.decision === 'take';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, borderBottomWidth: 1, borderBottomColor: C.border }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: hit ? C.accent : C.down }} />
      <View style={{ flex: 1, gap: 2 }}>
        <T bold numberOfLines={1}>
          ${s.symbol}
        </T>
        <T mono size={12} color={C.muted}>
          {shortDate(s.day)}
        </T>
      </View>
      <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, borderWidth: 1, borderColor: took ? C.accent : C.border }}>
        <T mono size={11} color={took ? C.accent : C.muted}>
          {took ? 'TOOK' : 'PASSED'}
        </T>
      </View>
      <T mono bold size={14} color={r.hit10x ? C.accent : r.multiple < 0.2 ? C.down : C.muted} style={{ width: 72, textAlign: 'right' }}>
        {r.hit10x ? '10×' : fmtMultiple(r.multiple)}
      </T>
    </View>
  );
}

function History() {
  const resolved = useShots()
    .filter((s) => s.resolved)
    .sort((a, b) => (b.resolved!.at > a.resolved!.at ? 1 : -1));
  const hits = resolved.filter(isHit).length;
  const misses = resolved.length - hits;

  if (!resolved.length)
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 }}>
        <IconHistory />
        <T color={C.muted}>No resolved shots yet.</T>
      </View>
    );

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 56, gap: 20 }}>
      <View style={{ backgroundColor: C.surface, borderRadius: 24, padding: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <View>
            <Count value={hits} color={C.accent} />
            <T size={13} color={C.muted}>
              hit
            </T>
          </View>
          <T mono size={28} color={C.flat} style={{ marginBottom: 26 }}>
            :
          </T>
          <View style={{ alignItems: 'flex-end' }}>
            <Count value={misses} color={C.down} />
            <T size={13} color={C.muted}>
              miss
            </T>
          </View>
        </View>
        <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 3 }}>
          {hits > 0 && <View style={{ flex: hits, backgroundColor: C.accent, borderRadius: 5 }} />}
          {misses > 0 && <View style={{ flex: misses, backgroundColor: C.down, borderRadius: 5 }} />}
        </View>
        <T mono size={12} color={C.muted}>
          {Math.round((100 * hits) / resolved.length)}% right · {resolved.length} calls
        </T>
      </View>

      <View>
        {resolved.map((s) => (
          <Row key={s.id} s={s} />
        ))}
      </View>
    </ScrollView>
  );
}

export default withSheet('History', History);
