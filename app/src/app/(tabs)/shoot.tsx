import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useApi, type Deal } from '@/api';
import { MyShotsView } from '@/shoot/MyShots';
import { TodayView } from '@/shoot/Today';
import { TwinsView } from '@/shoot/Twins';
import { streak, useShots } from '@/shots';
import { useUserId } from '@/user';
import { C } from '@/theme';
import { ErrorState, Loading, Segmented, T } from '@/ui';

type Seg = 'today' | 'twins' | 'mine';

export default function Shoot() {
  const params = useLocalSearchParams<{ seg?: Seg }>();
  const [seg, setSeg] = useState<Seg>(params.seg === 'twins' || params.seg === 'mine' ? params.seg : 'today');
  const user = useUserId();
  const today = useApi<Deal>(user ? `/deal?user=${user}` : null);
  const shots = useShots();
  const days = streak(shots);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 14 }}
        refreshControl={<RefreshControl tintColor={C.accent} refreshing={false} onRefresh={today.reload} />}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T bold size={26} accessibilityRole="header" style={{ letterSpacing: -0.5 }}>
            Shoot
          </T>
          <View style={{ borderWidth: 1, borderColor: C.border, borderRadius: 12, paddingVertical: 6, paddingHorizontal: 10 }}>
            <T mono size={12} color={C.muted}>
              Streak {days} {days === 1 ? 'day' : 'days'}
            </T>
          </View>
        </View>

        <Segmented<Seg>
          value={seg}
          onChange={setSeg}
          options={[
            { key: 'today', label: 'Today' },
            { key: 'twins', label: 'Twins' },
            { key: 'mine', label: 'My shots' },
          ]}
        />

        {seg === 'mine' ? (
          <MyShotsView />
        ) : today.error ? (
          <ErrorState message={today.error} onRetry={today.reload} />
        ) : !today.data ? (
          <Loading label="Dealing your shot" />
        ) : seg === 'today' ? (
          <TodayView deal={today.data} onTwins={() => setSeg('twins')} />
        ) : (
          <TwinsView poolAddress={today.data.dealt.pool.address} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
