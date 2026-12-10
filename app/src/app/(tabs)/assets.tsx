import { router } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { C, changeColor, fmtPct, fmtUsd } from '@/theme';
import { Button, ErrorState, Loading, T, TokenAvatar } from '@/ui';
import { shortAddress, useWallet } from '@/wallet';

const fmtAmount = (n: number) => (n >= 1000 ? n.toLocaleString('en-US', { maximumFractionDigits: 0 }) : n.toPrecision(4).replace(/\.?0+$/, ''));

export default function Assets() {
  const w = useWallet();

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 16 }}
        refreshControl={<RefreshControl tintColor={C.accent} refreshing={false} onRefresh={w.reload} />}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T bold size={26} accessibilityRole="header">
            Assets
          </T>
          {w.address && (
            <T mono size={12} color={C.muted} onPress={() => router.push('/wallet')}>
              {shortAddress(w.address)} ›
            </T>
          )}
        </View>

        {!w.address ? (
          <View style={{ gap: 14, paddingTop: 40, alignItems: 'center' }}>
            <T bold size={20}>
              No wallet yet
            </T>
            <T color={C.muted} style={{ textAlign: 'center' }}>
              Paste your public address to see your bag. Stakes get sized from it.
            </T>
            <Button label="Import wallet" onPress={() => router.push('/wallet')} style={{ alignSelf: 'stretch' }} />
          </View>
        ) : w.error ? (
          <ErrorState message={w.error} onRetry={w.reload} />
        ) : !w.data ? (
          <Loading label="Reading your wallet" />
        ) : (
          <>
            <View style={{ gap: 4 }}>
              <T mono bold size={38} style={{ letterSpacing: -1 }}>
                {fmtUsd(w.data.totalUsd)}
              </T>
              <T mono size={14} color={changeColor(w.data.change24h)}>
                {fmtPct(w.data.change24h, 2)} · 24h
              </T>
            </View>
            <View>
              {w.data.holdings.map((h) => (
                <View key={h.mint} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, borderBottomWidth: 1, borderBottomColor: C.border }}>
                  <TokenAvatar symbol={h.symbol} size={34} />
                  <View style={{ flex: 1 }}>
                    <T bold numberOfLines={1}>
                      {h.symbol}
                    </T>
                    <T mono size={12} color={C.muted}>
                      {fmtAmount(h.amount)}
                    </T>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <T mono bold size={14}>
                      {h.valueUsd != null ? fmtUsd(h.valueUsd) : '—'}
                    </T>
                    {h.change24h != null && (
                      <T mono size={12} color={changeColor(h.change24h)}>
                        {fmtPct(h.change24h)}
                      </T>
                    )}
                  </View>
                </View>
              ))}
            </View>
            {w.data.unpriced > 0 && (
              <T size={12} color={C.muted}>
                {w.data.unpriced} token{w.data.unpriced === 1 ? '' : 's'} without a CoinGecko price.
              </T>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
