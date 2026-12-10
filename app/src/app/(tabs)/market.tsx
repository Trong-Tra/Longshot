import { router } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useApi, type Board } from '@/api';
import { C, changeColor, fmtOdds, fmtPct } from '@/theme';
import { ErrorState, Label, Loading, T, TokenAvatar } from '@/ui';

/** Today's board: every young Solana pool we priced, sportsbook-style. */
export default function Market() {
  const board = useApi<Board>('/board');
  const entries = board.data?.entries ?? [];

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 14 }}
        refreshControl={<RefreshControl tintColor={C.accent} refreshing={false} onRefresh={board.reload} />}>
        <T bold size={26} accessibilityRole="header" style={{ letterSpacing: -0.5 }}>
          Today's board
        </T>
        <T size={13} color={C.muted} style={{ lineHeight: 18 }}>
          Young Solana pools (2–6 days old, $10K+ liquidity) priced against their twins. Odds are for hitting 10× within
          30 days. A price, not a pick.
        </T>

        {board.error && <ErrorState message={board.error} onRetry={board.reload} />}
        {!board.data && !board.error && <Loading label="Pricing the board" />}

        {entries.length > 0 && (
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: 4 }}>
              <View style={{ flex: 1 }}>
                <Label>{entries.length} pools</Label>
              </View>
              <T size={12} color={C.muted} style={{ width: 56, textAlign: 'right' }}>
                24h
              </T>
              <T size={12} color={C.muted} style={{ width: 84, textAlign: 'right' }}>
                Odds
              </T>
            </View>
            {entries.map((e) => (
              <Pressable
                key={e.pool.address}
                accessibilityRole="button"
                accessibilityLabel={`${e.pool.symbol}, odds ${fmtOdds(e.fairOdds)}`}
                onPress={() => router.push(`/pool/${e.pool.address}`)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  minHeight: 56,
                  borderBottomWidth: 1,
                  borderBottomColor: C.border,
                  opacity: pressed ? 0.6 : 1,
                })}>
                <TokenAvatar symbol={e.pool.symbol} size={34} />
                <View style={{ flex: 1 }}>
                  <T bold numberOfLines={1}>
                    ${e.pool.symbol}
                  </T>
                  <T size={12} color={C.muted}>
                    {e.pool.ageDays.toFixed(1)}d · {e.pool.dex} · {e.stake.sol > 0 ? 'edge' : 'no edge'}
                  </T>
                </View>
                <T mono size={13} color={changeColor(e.pool.change24h)} style={{ width: 56, textAlign: 'right' }}>
                  {fmtPct(e.pool.change24h, 0)}
                </T>
                <T mono bold size={15} color={C.accent} style={{ width: 84, textAlign: 'right' }}>
                  {fmtOdds(e.fairOdds)}
                </T>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
