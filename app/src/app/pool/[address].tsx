import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';

import { useApi, type PoolOdds } from '@/api';
import { ShotPanel } from '@/shoot/Today';
import { TwinsView } from '@/shoot/Twins';
import { C } from '@/theme';
import { DataCredit, ErrorState, Loading, Segmented } from '@/ui';

/** Price any pool: reached from search or the Market board. */
export default function PoolScreen() {
  const { address } = useLocalSearchParams<{ address: string }>();
  const [seg, setSeg] = useState<'odds' | 'twins'>('odds');
  const { data, error, loading, reload } = useApi<PoolOdds>(`/pool/${address}/odds`);
  const day = new Date().toISOString().slice(0, 10);

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 56, gap: 14 }}>
      <Stack.Screen options={{ title: data ? `$${data.pool.symbol}` : 'Odds' }} />
      <Segmented
        value={seg}
        onChange={setSeg}
        options={[
          { key: 'odds', label: 'Odds' },
          { key: 'twins', label: 'Twins' },
        ]}
      />
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data || loading ? (
        <Loading label="Pricing against its twins" />
      ) : seg === 'odds' ? (
        <ShotPanel day={day} odds={data} onTwins={() => setSeg('twins')} />
      ) : (
        <TwinsView poolAddress={address} />
      )}
      <DataCredit />
    </ScrollView>
  );
}
