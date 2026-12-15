import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { IconBell } from '@/icons';
import { markSeen, useNotes } from '@/notifications';
import { C } from '@/theme';
import { T } from '@/ui';
import { withSheet } from '@/Sheet';

const TONE = { accent: C.accent, up: C.up, down: C.down, muted: C.flat };

function Notifications() {
  const { notes, seenAt } = useNotes();
  // the seen mark from when the screen opened, so new items stay highlighted while you look
  const [openedSeen] = useState(seenAt);
  useEffect(() => {
    markSeen();
  }, []);

  if (!notes.length)
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 32 }}>
        <IconBell />
        <T color={C.muted}>Nothing new.</T>
      </View>
    );

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, gap: 10 }}>
      {notes.map((n) => (
        <Pressable
          key={n.id}
          accessibilityRole="button"
          onPress={() => {
            router.back();
            router.navigate(n.href);
          }}
          style={{ flexDirection: 'row', gap: 12, alignItems: 'center', padding: 16, minHeight: 64, borderRadius: 18, backgroundColor: C.surface, borderWidth: 1, borderColor: n.at > openedSeen ? C.border : C.surface }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: TONE[n.tone] }} />
          <View style={{ flex: 1, gap: 2 }}>
            <T bold>{n.title}</T>
            <T size={13} color={C.muted}>
              {n.body}
            </T>
          </View>
          <T mono size={11} color={C.muted}>
            {n.at.slice(5, 10).replace('-', '/')}
          </T>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export default withSheet('Notifications', Notifications);
