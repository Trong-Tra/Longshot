// First-launch intro: three cards, shown once.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PressScale } from './anim';
import { Logo } from './icons';
import { DotGrid } from './shoot/DotGrid';
import { C } from './theme';
import { T } from './ui';

const KEY = 'longshot.intro.v1';

// lets the header replay the intro (long-press the logo), e.g. for demos
const replayers = new Set<() => void>();
export const replayIntro = () => replayers.forEach((r) => r());

const CARDS = [
  {
    big: '+2400',
    title: 'Every token is a longshot.',
    body: '4 in 100 young Solana tokens touch 10× within a month. Longshot tells you the real odds.',
  },
  {
    grid: true,
    title: 'Priced by its twins.',
    body: 'Each token is matched to the past tokens that looked most like it. What they did sets the price.',
  },
  {
    swipe: true,
    title: 'Take it or pass.',
    body: 'One shot a day. Paper by default. You’re scored on how well you call it, not on luck.',
  },
] as const;

export function Intro() {
  const [show, setShow] = useState(false);
  const [i, setI] = useState(0);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => !v && setShow(true));
    const replay = () => {
      setI(0);
      setShow(true);
    };
    replayers.add(replay);
    return () => {
      replayers.delete(replay);
    };
  }, []);

  if (!show) return null;
  const card = CARDS[i];
  const done = () => {
    setShow(false);
    AsyncStorage.setItem(KEY, '1');
  };

  return (
    <Animated.View
      exiting={FadeOut.duration(200)}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: C.bg, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20, paddingHorizontal: 24, zIndex: 100 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Logo />
          <T bold size={18}>
            Longshot
          </T>
        </View>
        <Pressable accessibilityRole="button" onPress={done} style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'flex-end' }}>
          <T size={14} color={C.muted}>
            Skip
          </T>
        </Pressable>
      </View>

      <Animated.View key={i} entering={FadeIn.duration(300)} style={{ flex: 1, justifyContent: 'center', gap: 28 }}>
        <View style={{ minHeight: 160, justifyContent: 'center' }}>
          {'big' in card && (
            <T mono bold size={88} color={C.accent} style={{ letterSpacing: -4 }}>
              {card.big}
            </T>
          )}
          {'grid' in card && <DotGrid probs={{ '10x+': 0.05, '2-10x': 0.03, flat: 0.41, rekt: 0.51 }} />}
          {'swipe' in card && (
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1, height: 64, borderRadius: 18, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' }}>
                <T bold size={17}>
                  ← Pass
                </T>
              </View>
              <View style={{ flex: 1.4, height: 64, borderRadius: 18, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
                <T bold size={17} color={C.bg}>
                  Take →
                </T>
              </View>
            </View>
          )}
        </View>
        <Animated.View entering={FadeInDown.delay(120).duration(300)} style={{ gap: 10 }}>
          <T bold size={30} style={{ letterSpacing: -0.6 }}>
            {card.title}
          </T>
          <T size={16} color={C.muted} style={{ lineHeight: 23 }}>
            {card.body}
          </T>
        </Animated.View>
      </Animated.View>

      <View style={{ gap: 18 }}>
        <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }}>
          {CARDS.map((_, j) => (
            <View key={j} style={{ width: j === i ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: j === i ? C.accent : C.border }} />
          ))}
        </View>
        <PressScale
          accessibilityRole="button"
          onPress={() => {
            if (i < CARDS.length - 1) return setI(i + 1);
            done();
            router.navigate('/shoot');
          }}
          style={{ height: 60, borderRadius: 18, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
          <T bold size={17} color={C.bg}>
            {i < CARDS.length - 1 ? 'Next' : 'See today’s shot'}
          </T>
        </PressScale>
      </View>
    </Animated.View>
  );
}
