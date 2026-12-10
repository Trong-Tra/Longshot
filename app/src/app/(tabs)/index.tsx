import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useApi, type MarketRow, type Today } from '@/api';
import { IconBell, IconProfile, IconSearch, Logo, Sparkline } from '@/icons';
import { C, changeColor, F, fmtOdds, fmtPct, fmtUsd } from '@/theme';
import { ErrorState, Loading, T } from '@/ui';

const GLYPH: Record<string, string> = { BTC: '₿', ETH: 'Ξ', SOL: '◎', USDT: '$' };

function RoundButton({ label, children, dot }: { label: string; children: React.ReactNode; dot?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' }}>
      {children}
      {dot && <View style={{ position: 'absolute', top: 10, right: 11, width: 8, height: 8, borderRadius: 4, backgroundColor: C.accent }} />}
    </Pressable>
  );
}

function InsightsCard({ today }: { today?: Today }) {
  const [tab, setTab] = useState<'insights' | 'highlight'>('insights');
  const shot = today?.shot;
  const priced = today ? today.alsoPriced.length + 1 : 0;
  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {(['insights', 'highlight'] as const).map((k) => (
          <Pressable
            key={k}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === k }}
            onPress={() => setTab(k)}
            style={{ paddingVertical: 10, paddingHorizontal: 16, borderTopLeftRadius: 14, borderTopRightRadius: 14, backgroundColor: tab === k ? C.surface : 'transparent' }}>
            <T size={15} bold={tab === k} color={tab === k ? C.text : C.muted}>
              {k === 'insights' ? 'Insights' : 'Highlight'}
            </T>
          </Pressable>
        ))}
      </View>
      <View style={{ backgroundColor: C.surface, borderRadius: 18, borderTopLeftRadius: 0, padding: 16, flexDirection: 'row', gap: 14 }}>
        <View style={{ flex: 1, gap: 10 }}>
          <T size={12} color={C.muted} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
            {tab === 'insights' ? 'Long tail pulse · today' : "Today's longshot"}
          </T>
          {tab === 'insights' ? (
            <T style={{ lineHeight: 20 }}>
              {today ? `${priced} young Solana pools priced against their twins. One made the cut.` : 'Pricing the long tail…'}
            </T>
          ) : (
            <T style={{ lineHeight: 20 }}>
              {shot
                ? `${shot.pool.symbol}: ${Math.round(shot.pTenX * 100)}% of its ${shot.twinCount} twins went 10×. Fair odds ${fmtOdds(shot.fairOdds)}.`
                : '—'}
            </T>
          )}
          <Pressable accessibilityRole="link" onPress={() => router.navigate('/shoot')} style={{ minHeight: 44, justifyContent: 'center' }}>
            <T bold size={14} color={C.accent}>
              See today's shot →
            </T>
          </Pressable>
        </View>
        {shot && (
          <View style={{ width: 118, backgroundColor: C.bg, borderRadius: 12, padding: 10, gap: 6 }}>
            <T size={11} color={C.muted}>
              Today's shot
            </T>
            <T mono bold size={13}>
              ${shot.pool.symbol}
            </T>
            <Sparkline points={shot.pool.candles.map((c) => c[1])} />
            <T mono size={12} color={changeColor(shot.pool.change24h)}>
              {fmtPct(shot.pool.change24h, 0)}
            </T>
          </View>
        )}
      </View>
    </View>
  );
}

export default function Home() {
  const market = useApi<MarketRow[]>('/market');
  const today = useApi<Today>('/today');
  const [filter, setFilter] = useState<'pinned' | 'all'>('all');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 18 }}
        refreshControl={
          <RefreshControl
            tintColor={C.accent}
            refreshing={market.loading}
            onRefresh={() => {
              market.reload();
              today.reload();
            }}
          />
        }>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <RoundButton label="Profile">
            <IconProfile />
          </RoundButton>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Logo />
            <T bold size={20} style={{ letterSpacing: -0.4 }}>
              Longshot
            </T>
          </View>
          <RoundButton label="Notifications" dot>
            <IconBell />
          </RoundButton>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 48, paddingHorizontal: 16, borderRadius: 24, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border }}>
          <IconSearch />
          <TextInput
            placeholder="Search tokens, pools, contracts"
            placeholderTextColor={C.muted}
            accessibilityLabel="Search"
            style={{ flex: 1, color: C.text, fontFamily: F.ui, fontSize: 15 }}
          />
        </View>

        <View style={{ gap: 4 }}>
          <T size={14} color={C.muted}>
            Wallet value (USD)
          </T>
          {/* Wallet balance arrives with MWA connect (build step 5). */}
          <T mono bold size={38} style={{ letterSpacing: -1 }}>
            —
          </T>
          <T size={13} color={C.muted}>
            Connect a wallet to see your bag
          </T>
        </View>

        <InsightsCard today={today.data} />

        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {(['pinned', 'all'] as const).map((k) => (
              <Pressable
                key={k}
                onPress={() => setFilter(k)}
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === k }}
                style={{ paddingVertical: 6, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: filter === k ? C.text : 'transparent' }}>
                <T size={14} bold={filter === k} color={filter === k ? C.text : C.muted}>
                  {k === 'pinned' ? 'Pinned' : 'All'}
                </T>
              </Pressable>
            ))}
            <View style={{ flex: 1 }} />
            <T size={12} color={C.muted} style={{ width: 64, textAlign: 'right' }}>
              24h
            </T>
            <T size={12} color={C.muted} style={{ width: 64, textAlign: 'right' }}>
              7d
            </T>
          </View>

          {market.error && <ErrorState message={market.error} onRetry={market.reload} />}
          {!market.data && market.loading && <Loading />}
          {filter === 'pinned' ? (
            <T color={C.muted} size={13} style={{ paddingVertical: 16 }}>
              Pin tokens from search to keep them here.
            </T>
          ) : (
            market.data?.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, borderBottomWidth: 1, borderBottomColor: C.border }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.border, alignItems: 'center', justifyContent: 'center' }}>
                  <T bold size={12}>
                    {GLYPH[r.symbol] ?? r.symbol[0]}
                  </T>
                </View>
                <View style={{ flex: 1 }}>
                  <T bold>{r.symbol}</T>
                  <T mono size={12} color={C.muted}>
                    {fmtUsd(r.price)}
                  </T>
                </View>
                <T mono size={13} color={changeColor(r.change24h)} style={{ width: 64, textAlign: 'right' }}>
                  {fmtPct(r.change24h)}
                </T>
                <T mono size={13} color={changeColor(r.change7d)} style={{ width: 64, textAlign: 'right' }}>
                  {fmtPct(r.change7d)}
                </T>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
