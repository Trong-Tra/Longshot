// Twin price paths, day 3 -> day 33, log scale, entry dashed. Lines draw themselves in: losers first, hits last.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Line, Polyline } from 'react-native-svg';
import { C } from '@/theme';
import { T } from '@/ui';

const TOP = 30;
const BOTTOM = 0.01;
const ly = (m: number) => Math.log10(Math.min(TOP, Math.max(BOTTOM, m)));
const APolyline = Animated.createAnimatedComponent(Polyline);

type P = { multiple: number; hit10x: boolean; path: number[] };

function DrawnLine({ points, length, color, opacity, progress, start }: { points: string; length: number; color: string; opacity: number; progress: SharedValue<number>; start: number }) {
  const props = useAnimatedProps(() => {
    const k = Math.min(1, Math.max(0, (progress.value - start) / 0.45));
    return { strokeDashoffset: length * (1 - k) };
  });
  return (
    <APolyline
      points={points}
      fill="none"
      stroke={color}
      strokeOpacity={opacity}
      strokeWidth={color === C.accent ? 2 : 1.5}
      strokeDasharray={[length, length]}
      animatedProps={props}
    />
  );
}

export function Spaghetti({ paths, height = 180, showLegend = true }: { paths: P[]; height?: number; showLegend?: boolean }) {
  const [width, setWidth] = useState(0);
  const reduce = useReducedMotion();
  const progress = useSharedValue(reduce ? 2 : 0);
  useEffect(() => {
    if (width && !reduce) progress.value = withTiming(1.55, { duration: 1500, easing: Easing.out(Easing.cubic) });
  }, [width, reduce, progress]);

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
          <Svg width={width} height={height}>
            <Line x1={0} x2={width} y1={y(10)} y2={y(10)} stroke={C.accent} strokeOpacity={0.25} strokeDasharray="2 6" />
            {sorted.map((p, i) => {
              const n = p.path.length - 1;
              const xy = p.path.map((m, j) => [(j / n) * width, y(m)] as const);
              let length = 0;
              for (let j = 1; j < xy.length; j++) length += Math.hypot(xy[j][0] - xy[j - 1][0], xy[j][1] - xy[j - 1][1]);
              const c = colour(p);
              return (
                <DrawnLine
                  key={i}
                  points={xy.map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join(' ')}
                  length={Math.ceil(length) + 1}
                  color={c}
                  opacity={c === C.ghost ? 0.3 : 0.95}
                  progress={progress}
                  start={(i / Math.max(1, sorted.length - 1)) * 1.1}
                />
              );
            })}
            <Line x1={0} x2={width} y1={y(1)} y2={y(1)} stroke={C.text} strokeOpacity={0.6} strokeDasharray="4 4" />
          </Svg>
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
