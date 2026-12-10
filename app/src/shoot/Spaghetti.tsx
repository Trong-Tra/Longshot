// Twin price paths, day 3 -> day 33, log scale, entry dashed. Hit 10x lime, ended 2x+ blue, the rest grey.
import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';
import { C } from '@/theme';
import { T } from '@/ui';

const TOP = 30; // 30x
const BOTTOM = 0.01; // -99%
const ly = (m: number) => Math.log10(Math.min(TOP, Math.max(BOTTOM, m)));

export function Spaghetti({ paths, height = 170 }: { paths: { multiple: number; hit10x: boolean; path: number[] }[]; height?: number }) {
  const [width, setWidth] = useState(0);
  const y = (m: number) => ((ly(TOP) - ly(m)) / (ly(TOP) - ly(BOTTOM))) * height;
  const colour = (p: { multiple: number; hit10x: boolean }) => (p.hit10x ? C.accent : p.multiple >= 2 ? C.up : C.ghost);
  // draw losers first so winners sit on top
  const rank = (p: { multiple: number; hit10x: boolean }) => (p.hit10x ? 1e6 : p.multiple);
  const sorted = [...paths].sort((a, b) => rank(a) - rank(b));
  const winners = paths.filter((p) => p.hit10x).length;

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T size={11} color={C.muted}>
          30×
        </T>
        <T size={11} color={C.muted}>
          Day 3 → Day 33 · log scale
        </T>
      </View>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Price paths of ${paths.length} closest twins: ${winners} hit 10×, ${paths.length - winners} did not.`}>
        {width > 0 && (
          <Svg width={width} height={height}>
            {sorted.map((p, i) => {
              const n = p.path.length - 1;
              const pts = p.path.map((m, j) => `${((j / n) * width).toFixed(1)},${y(m).toFixed(1)}`).join(' ');
              const c = colour(p);
              return <Polyline key={i} points={pts} fill="none" stroke={c} strokeOpacity={c === C.ghost ? 0.35 : 0.95} strokeWidth={1.5} />;
            })}
            <Line x1={0} x2={width} y1={y(1)} y2={y(1)} stroke={C.text} strokeOpacity={0.5} strokeDasharray="4 4" />
          </Svg>
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T size={11} color={C.muted}>
          −99% · entry = dashed line
        </T>
        <T size={11} color={C.muted}>
          <T size={11} color={C.accent}>■</T> hit 10× <T size={11} color={C.up}>■</T> ended 2×+ <T size={11} color={C.ghost}>■</T> other
        </T>
      </View>
    </View>
  );
}
