// Twin price paths, day 3 -> day 33, log scale, entry dashed. Lines draw themselves in: losers first, hits last.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Line, Polyline } from 'react-native-svg';
import { C } from '@/theme';
import { T } from '@/ui';

const TOP = 30;
const BOTTOM = 0.01;
const ly = (m: number) => Math.log10(Math.min(TOP, Math.max(BOTTOM, m)));
type P = { multiple: number; hit10x: boolean; path: number[] };

export function Spaghetti({ paths, height = 180, showLegend = true }: { paths: P[]; height?: number; showLegend?: boolean }) {
  const [width, setWidth] = useState(0);
  const reduce = useReducedMotion();
  // two sweeps: every path draws in, then the winners draw over them
  // one clock: 0..1 sweeps every path in, 0.6..1.6 sweeps the winners over them
  const t = useSharedValue(reduce ? 2 : 0);
  useEffect(() => {
    if (!width || reduce) return;
    t.value = withTiming(1.6, { duration: 1900, easing: Easing.linear });
  }, [width, reduce, t]);
  const ease = (k: number) => {
    'worklet';
    const c = Math.min(1, Math.max(0, k));
    return 1 - (1 - c) ** 3;
  };
  // a left-to-right wipe: outer view slides in from the left, inner content slides the other way
  const allOuter = useAnimatedStyle(() => ({ transform: [{ translateX: (ease(t.value) - 1) * width }] }));
  const allInner = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - ease(t.value)) * width }] }));
  const winOuter = useAnimatedStyle(() => ({ transform: [{ translateX: (ease(t.value - 0.6) - 1) * width }] }));
  const winInner = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - ease(t.value - 0.6)) * width }] }));
  const layerSvg = (layer: 'all' | 'win') => (
    <Svg width={width} height={height}>
      {sorted
        .filter((p) => (layer === 'win') === (colour(p) !== C.ghost))
        .map((p, i) => {
          const n = p.path.length - 1;
          const c = colour(p);
          return (
            <Polyline
              key={i}
              points={p.path.map((m, j) => `${((j / n) * width).toFixed(1)},${y(m).toFixed(1)}`).join(' ')}
              fill="none"
              stroke={c}
              strokeOpacity={c === C.ghost ? 0.3 : 0.95}
              strokeWidth={c === C.accent ? 2 : 1.5}
            />
          );
        })}
    </Svg>
  );

  const y = (m: number) => ((ly(TOP) - ly(m)) / (ly(TOP) - ly(BOTTOM))) * height;
  const colour = (p: P) => (p.hit10x ? C.accent : p.multiple >= 2 ? C.up : C.ghost);
  const rank = (p: P) => (p.hit10x ? 1e6 : p.multiple);
  const sorted = [...paths].sort((a, b) => rank(a) - rank(b));
  const hits = paths.filter((p) => p.hit10x).length;

  return (
    <View style={{ gap: 8 }}>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Price paths of ${paths.length} closest twins: ${hits} hit 10×.`}>
        {width > 0 && (
          <View style={{ width, height, overflow: 'hidden' }}>
            <Svg width={width} height={height} style={{ position: 'absolute' }}>
              <Line x1={0} x2={width} y1={y(10)} y2={y(10)} stroke={C.accent} strokeOpacity={0.25} strokeDasharray="2 6" />
              <Line x1={0} x2={width} y1={y(1)} y2={y(1)} stroke={C.text} strokeOpacity={0.6} strokeDasharray="4 4" />
            </Svg>
            {([['all', allOuter, allInner], ['win', winOuter, winInner]] as const).map(([layer, outer, inner]) => (
              <Animated.View key={layer} style={[{ position: 'absolute', width, height, overflow: 'hidden' }, outer]}>
                <Animated.View style={inner}>{layerSvg(layer)}</Animated.View>
              </Animated.View>
            ))}
          </View>
        )}
      </View>
      {showLegend && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T mono size={11} color={C.muted}>
            day 3 ─ ─ entry
          </T>
          <T mono size={11} color={C.muted}>
            <T mono size={11} color={C.accent}>
              ━
            </T>{' '}
            hit 10×{'  '}
            <T mono size={11} color={C.up}>
              ━
            </T>{' '}
            2×+{'  '}day 33 →
          </T>
        </View>
      )}
    </View>
  );
}
