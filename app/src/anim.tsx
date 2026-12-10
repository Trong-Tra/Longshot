// Small, cheap animation helpers. Everything runs on the UI thread except CountUp (a short JS tween).
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

/** Tweens a number from its previous value (or `from`) to `value`. */
export function useCountUp(value: number, { from, duration = 700 }: { from?: number; duration?: number } = {}) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : (from ?? value));
  const start = useRef(shown);
  useEffect(() => {
    if (reduce) return setShown(value);
    const a = start.current;
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const k = Math.min(1, (Date.now() - t0) / duration);
      const eased = 1 - (1 - k) ** 3;
      setShown(a + (value - a) * eased);
      if (k < 1) raf = requestAnimationFrame(tick);
      else start.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, reduce]);
  return shown;
}

/** Button that dips slightly when pressed. The touch target is a plain Pressable over the scaling view. */
export function PressScale({ children, style, ...rest }: PressableProps & { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  const s = useSharedValue(1);
  const a = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={[style, a]}>
      {children}
      <Pressable
        {...rest}
        onPressIn={(e) => {
          s.value = withTiming(0.96, { duration: 90 });
          rest.onPressIn?.(e);
        }}
        onPressOut={(e) => {
          s.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.cubic) });
          rest.onPressOut?.(e);
        }}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
    </Animated.View>
  );
}
