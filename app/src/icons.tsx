// Icons lifted from the design SVGs.
import Svg, { Circle, Path, Polyline, Rect } from 'react-native-svg';
import { C } from './theme';

type P = { size?: number; color?: string };
const stroke = (color: string, w = 1.8) => ({ fill: 'none', stroke: color, strokeWidth: w });

export const IconHome = ({ size = 22, color = C.text }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
    <Path d="M3 11l9-7 9 7v9H3z" />
  </Svg>
);
export const IconMarket = ({ size = 22, color = C.text }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
    <Path d="M4 18l5-6 4 3 7-9" />
  </Svg>
);
export const IconShoot = ({ size = 18, color = C.bg }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color, 2.2)}>
    <Circle cx="12" cy="12" r="8" />
    <Circle cx="12" cy="12" r="3" />
  </Svg>
);
export const IconAssets = ({ size = 22, color = C.text }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
    <Rect x="3" y="6" width="18" height="14" rx="3" />
    <Path d="M16 13h2" />
  </Svg>
);
export const IconProfile = ({ size = 20, color = C.text }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
    <Circle cx="12" cy="8" r="4" />
    <Path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </Svg>
);
export const IconBell = ({ size = 20, color = C.text }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color)}>
    <Path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" />
    <Path d="M10 21h4" />
  </Svg>
);
export const IconSearch = ({ size = 18, color = C.muted }: P) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" {...stroke(color, 2)}>
    <Circle cx="11" cy="11" r="7" />
    <Path d="M20 20l-4-4" />
  </Svg>
);
export const Logo = ({ size = 26 }: P) => (
  <Svg width={size} height={size} viewBox="0 0 26 26" fill="none" stroke={C.accent} strokeWidth={2}>
    <Path d="M5 20 L22 4" strokeLinecap="round" />
    <Path d="M14 4 H22 V12" />
    <Circle cx="5" cy="20" r="3" fill={C.accent} />
  </Svg>
);
export const Sparkline = ({ points, width = 98, height = 38, color = C.accent }: { points: number[]; width?: number; height?: number; color?: string }) => {
  if (points.length < 2) return null;
  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const pts = points
    .map((v, i) => `${(i / (points.length - 1)) * width},${height - 2 - ((v - lo) / (hi - lo || 1)) * (height - 4)}`)
    .join(' ');
  return (
    <Svg width={width} height={height}>
      <Polyline points={pts} fill="none" stroke={color} strokeWidth={2} />
    </Svg>
  );
};
