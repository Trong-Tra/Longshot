// Brand bar pinned above every tab: profile (wallet), logo, notifications.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PressScale } from './anim';
import { IconBell, IconProfile, Logo } from './icons';
import { useNotes } from './notifications';
import { C } from './theme';
import { T } from './ui';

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
      <RoundButton label="Wallet" onPress={() => router.push('/wallet')}>
        <IconProfile />
      </RoundButton>
      <Pressable accessibilityRole="link" accessibilityLabel="Longshot home" onPress={() => router.navigate('/')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
        <Logo />
        <T bold size={20} style={{ letterSpacing: -0.4 }}>
          Longshot
        </T>
      </Pressable>
      <RoundButton label="Notifications" dot={unread} onPress={() => router.push('/notifications')}>
        <IconBell />
      </RoundButton>
    </View>
  );
}
