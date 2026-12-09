// Design tokens from CLAUDE.md / design/*.html
export const C = {
  bg: '#0E0F0C',
  surface: '#1A1B17',
  border: '#2A2C25',
  text: '#F2F1EA',
  muted: '#A3A596',
  accent: '#D4FF3A',
  up: '#6CB8FF',
  down: '#FF8A5C',
  flat: '#5A5C52',
  ghost: '#8A8C80',
} as const;

export const F = {
  ui: 'SpaceGrotesk_400Regular',
  uiMedium: 'SpaceGrotesk_500Medium',
  uiBold: 'SpaceGrotesk_700Bold',
  mono: 'JetBrainsMono_400Regular',
  monoSemi: 'JetBrainsMono_600SemiBold',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

export const R = { card: 24, cardSm: 20, button: 18, chip: 10 } as const;

/** Colour for an outcome bucket. Lime is reserved for 10x+ everywhere. */
export const bucketColor = {
  '10x+': C.accent,
  '2-10x': C.up,
  flat: C.flat,
  rekt: C.down,
} as const;

export const changeColor = (pct: number) => (pct > 0.05 ? C.up : pct < -0.05 ? C.down : C.muted);

export const fmtPct = (pct: number, digits = 1) =>
  `${pct > 0 ? '+' : pct < 0 ? '−' : ''}${Math.abs(pct).toFixed(digits)}%`;

export const fmtOdds = (odds: number) => (odds > 0 ? `+${odds}` : `−${Math.abs(odds)}`);

export const fmtMultiple = (m: number) =>
  m >= 2 ? `${m.toFixed(1)}×` : `${m >= 1 ? '+' : '−'}${Math.abs((m - 1) * 100).toFixed(0)}%`;

export const fmtUsd = (n: number) =>
  n >= 1
    ? `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
    : `$${n.toPrecision(3)}`;
