// Small shared primitives: themed text, cards, pills, segmented control, states.
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, Text, View, type TextProps, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { C, F, R } from './theme';

type TProps = TextProps & { mono?: boolean; bold?: boolean; size?: number; color?: string };

export function T({ mono, bold, size = 15, color = C.text, style, ...rest }: TProps) {
  const fontFamily = mono ? (bold ? F.monoBold : F.mono) : bold ? F.uiBold : F.ui;
  return <Text {...rest} style={[{ fontFamily, fontSize: size, color }, style]} />;
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <T size={12} color={C.muted} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
      {children}
    </T>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <View
      style={[
        { backgroundColor: C.surface, borderRadius: R.card, borderWidth: 1, borderColor: C.border, padding: 18, gap: 14 },
        style,
      ]}>
      {children}
    </View>
  );
}

export function Segmented<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  const [w, setW] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.key === value));
  const seg = w ? (w - 8) / options.length : 0;
  const pos = useSharedValue(index);
  useEffect(() => {
    pos.value = withTiming(index, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [index, pos]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: pos.value * seg }] }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', backgroundColor: C.surface, borderRadius: 14, padding: 4 }}>
      {seg > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[{ position: 'absolute', top: 4, bottom: 4, left: 4, width: seg, borderRadius: 10, backgroundColor: C.text }, pill]}
        />
      )}
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.key)}
            style={{ flex: 1, minHeight: 40, justifyContent: 'center' }}>
            <T size={14} bold={on} color={on ? C.bg : C.muted} style={{ textAlign: 'center' }}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  style,
  disabled,
}: {
  label: string;
  onPress?: () => void;
  kind?: 'primary' | 'ghost';
  style?: ViewStyle;
  disabled?: boolean;
}) {
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        {
          height: 56,
          borderRadius: R.button,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: primary ? C.accent : 'transparent',
          borderWidth: primary ? 0 : 1,
          borderColor: C.border,
          opacity: pressed || disabled ? 0.7 : 1,
        },
        style,
      ]}>
      <T bold size={16} color={primary ? C.bg : C.text}>
        {label}
      </T>
    </Pressable>
  );
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  // the API runs on a free plan that sleeps when idle; say so if a load drags on
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(t);
  }, []);
  return (
    <View style={{ padding: 40, alignItems: 'center', gap: 12 }}>
      <ActivityIndicator color={C.accent} />
      <T color={C.muted} size={13}>
        {label}
      </T>
      {slow && (
        <T color={C.muted} size={12} style={{ textAlign: 'center' }}>
          Waking the server. It runs on a free plan, so this can take a couple of minutes.
        </T>
      )}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ padding: 24, alignItems: 'center', gap: 12 }}>
      <T color={C.down} size={14} style={{ textAlign: 'center' }}>
        {message}
      </T>
      {onRetry && <Button kind="ghost" label="Try again" onPress={onRetry} style={{ width: 140, height: 44 }} />}
    </View>
  );
}

export function TokenAvatar({ symbol, size = 44, color = C.accent }: { symbol: string; size?: number; color?: string }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: C.border,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <T bold color={color} size={size * 0.36}>
        {symbol.replace(/^\$/, '').slice(0, 1).toUpperCase()}
      </T>
    </View>
  );
}

/** CoinGecko attribution, required on every screen that shows their data. */
export function DataCredit() {
  return (
    <T size={10} color={C.muted} style={{ textAlign: 'center', opacity: 0.7, letterSpacing: 0.3 }}>
      Data by CoinGecko API
    </T>
  );
}
