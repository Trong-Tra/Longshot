// Swipe right to take, left to pass. Buttons can fling it too (via `ref.fling`).
import { useImperativeHandle, type ReactNode, type Ref } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, Extrapolation, interpolate, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { C } from '@/theme';
import { T } from '@/ui';

export type SwipeHandle = { fling: (dir: 'take' | 'pass') => void };
const THRESHOLD = 110;

function Stamp({ label, color, side }: { label: string; color: string; side: 'left' | 'right' }) {
  return (
    <View
      style={{
        position: 'absolute',
        top: 28,
        [side]: 22,
        borderWidth: 3,
        borderColor: color,
        borderRadius: 12,
        paddingVertical: 4,
        paddingHorizontal: 12,
        transform: [{ rotate: side === 'left' ? '-12deg' : '12deg' }],
      }}>
      <T mono bold size={26} color={color}>
        {label}
      </T>
    </View>
  );
}

export function SwipeCard({
  children,
  onDecide,
  disabled,
  ref,
}: {
  children: ReactNode;
  onDecide: (d: 'take' | 'pass') => void;
  disabled?: boolean;
  ref?: Ref<SwipeHandle>;
}) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const enter = useSharedValue(1);

  const finish = (d: 'take' | 'pass') => {
    onDecide(d);
    // come back from below, the decision stamp is drawn by the parent
    x.value = 0;
    enter.value = 0;
    enter.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
  };

  const flingTo = (d: 'take' | 'pass') => {
    'worklet';
    x.value = withTiming(d === 'take' ? width * 1.3 : -width * 1.3, { duration: 260 }, (done) => {
      if (done) scheduleOnRN(finish, d);
    });
  };

  useImperativeHandle(ref, () => ({ fling: (d) => flingTo(d) }));

  const pan = usePanGesture({
    enabled: !disabled,
    activeOffsetX: [-12, 12],
    failOffsetY: [-14, 14],
    onUpdate: (e) => {
      'worklet';
      x.value = e.translationX;
    },
    onDeactivate: (e) => {
      'worklet';
      if (x.value > THRESHOLD || e.velocityX > 900) flingTo('take');
      else if (x.value < -THRESHOLD || e.velocityX < -900) flingTo('pass');
      else x.value = withTiming(0, { duration: 200, easing: Easing.out(Easing.cubic) });
    },
  });

  const card = useAnimatedStyle(() => ({
    opacity: interpolate(enter.value, [0, 1], [0, 1]),
    transform: [
      { translateX: x.value },
      { translateY: interpolate(enter.value, [0, 1], [24, 0]) },
      { scale: interpolate(enter.value, [0, 1], [0.94, 1]) },
      { rotate: `${interpolate(x.value, [-width, width], [-14, 14])}deg` },
    ],
  }));
  const takeHint = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [20, THRESHOLD], [0, 1], Extrapolation.CLAMP) }));
  const passHint = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-THRESHOLD, -20], [1, 0], Extrapolation.CLAMP) }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={card}>
        {children}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0 }, takeHint]}>
          <Stamp label="TAKE" color={C.accent} side="left" />
        </Animated.View>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0 }, passHint]}>
          <Stamp label="PASS" color={C.down} side="right" />
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

export { Stamp };
