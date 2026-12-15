import type { NativeStackNavigationOptions } from 'expo-router';
import type { ComponentType } from 'react';
import { Platform, View } from 'react-native';

import { C } from '@/theme';
import { T } from '@/ui';

/** Stack options for a pull-down sheet. iOS gets its native modal; Android gets a form sheet with a grabber. */
export const sheetOptions = (title: string): NativeStackNavigationOptions =>
  Platform.OS === 'android'
    ? ({
        title,
        presentation: 'formSheet' as const,
        headerShown: false,
        sheetAllowedDetents: [0.94],
        sheetGrabberVisible: false,
        sheetCornerRadius: 24,
        contentStyle: { backgroundColor: C.bg },
      })
    : { title, presentation: 'modal' };

/** Android form sheets draw no header, so put a centered title inside the sheet. */
export function withSheet<P extends object>(title: string, Screen: ComponentType<P>) {
  if (Platform.OS !== 'android') return Screen;
  return function SheetScreen(props: P) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.border, marginTop: 10 }} />
        <T bold size={17} style={{ textAlign: 'center', paddingTop: 12, paddingBottom: 6 }}>
          {title}
        </T>
        <Screen {...props} />
      </View>
    );
  };
}
