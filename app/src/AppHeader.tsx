// Brand bar pinned above every tab: profile (wallet), logo, notifications.
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PressScale } from './anim';
import { IconBell, IconProfile, Logo } from './icons';
import { replayIntro } from './Intro';
import { useNotes } from './notifications';
import { C } from './theme';
import { T } from './ui';

export const DOCS_URL = 'https://longshot-docs.onrender.com';

function IconHelp() {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={C.text} strokeWidth={1.8} strokeLinecap="round">
      <Path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.4-2.8 4.2" />
      <Circle cx="12" cy="18" r="0.6" fill={C.text} />
    </Svg>
  );
}

function IconPractice() {
  // a clock with a rewind arrow: replay past days
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={C.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <Path d="M3.5 12a8.5 8.5 0 1 0 2.5-6" />
      <Path d="M3 3.5v4h4" />
      <Path d="M12 8v4.2l2.8 1.8" />
    </Svg>
  );
}

function RoundButton({ label, children, dot, onPress }: { label: string; children: ReactNode; dot?: boolean; onPress?: () => void }) {
  return (
    <PressScale
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}>
      {children}
      {dot && <View style={{ position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent }} />}
    </PressScale>
  );
}

export function AppHeader() {
  const insets = useSafeAreaInsets();
  const { unread } = useNotes();
  return (
    <View
      style={{
        paddingTop: insets.top + 6,
        paddingBottom: 8,
        paddingHorizontal: 20,
        backgroundColor: C.bg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <View style={{ width: 96, flexDirection: 'row', gap: 8 }}>
        <RoundButton label="Wallet" onPress={() => router.push('/wallet')}>
          <IconProfile />
        </RoundButton>
        <RoundButton label="Practice on past days" onPress={() => router.push('/practice')}>
          <IconPractice />
        </RoundButton>
      </View>
      <Pressable accessibilityRole="link" accessibilityLabel="Longshot home" onPress={() => router.navigate('/')} onLongPress={replayIntro} delayLongPress={600} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
        <Logo />
        <T bold size={20} style={{ letterSpacing: -0.4 }}>
          Longshot
        </T>
      </Pressable>
      <View style={{ width: 96, flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
        <RoundButton label="How it works" onPress={() => WebBrowser.openBrowserAsync(DOCS_URL, { toolbarColor: C.bg, controlsColor: C.accent })}>
          <IconHelp />
        </RoundButton>
        <RoundButton label="Notifications" dot={unread} onPress={() => router.push('/notifications')}>
          <IconBell />
        </RoundButton>
      </View>
    </View>
  );
}
