// "Of 100 tokens like this one": a 20x5 grid of dots coloured by outcome, filled in with a quick stagger.
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import type { Bucket, Probs } from '@/api';
import { bucketColor, C } from '@/theme';
import { T } from '@/ui';

const ORDER: Bucket[] = ['10x+', '2-10x', 'flat', 'rekt'];
const LABEL: Record<Bucket, string> = { '10x+': 'hit 10×', '2-10x': '2–10×', flat: 'flat', rekt: '−80%' };
const COLS = 20;

/** Largest-remainder rounding so the counts always add up to 100. */
export function toHundred(probs: Probs): Record<Bucket, number> {
  const raw = ORDER.map((b) => probs[b] * 100);
  const base = raw.map(Math.floor);
  let left = 100 - base.reduce((a, b) => a + b, 0);
  raw
    .map((r, i) => [r - Math.floor(r), i] as const)
    .sort((a, b) => b[0] - a[0])
    .forEach(([, i]) => left-- > 0 && base[i]++);
  return Object.fromEntries(ORDER.map((b, i) => [b, base[i]])) as Record<Bucket, number>;
}

export function DotGrid({ probs, animate = true }: { probs: Probs; animate?: boolean }) {
  const [w, setW] = useState(0);
  const counts = toHundred(probs);
  const dots: Bucket[] = ORDER.flatMap((b) => Array(counts[b]).fill(b));
  const gap = 4;
  const size = w ? (w - gap * (COLS - 1)) / COLS : 0;

  return (
    <View style={{ gap: 10 }}>
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Of 100 tokens like this: ${ORDER.map((b) => `${counts[b]} ${LABEL[b]}`).join(', ')}`}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap, minHeight: size * 5 + gap * 4 }}>
        {size > 0 &&
          dots.map((b, i) => (
            <Animated.View
              key={i}
              entering={animate ? FadeIn.delay(i * 6).duration(180) : undefined}
              style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                backgroundColor: bucketColor[b],
                opacity: b === 'flat' ? 0.55 : 1,
              }}
            />
          ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {ORDER.map((b) => (
          <View key={b} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: bucketColor[b] }} />
            <T mono bold size={12}>
              {counts[b]}
            </T>
            <T size={11} color={C.muted}>
              {LABEL[b]}
            </T>
          </View>
        ))}
      </View>
    </View>
  );
}
