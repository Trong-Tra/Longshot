import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';

import { C, F, fmtUsd } from '@/theme';
import { Button, Card, DataCredit, T } from '@/ui';
import { connectWallet, mwaAvailable } from '@/mwa';
import { isSolanaAddress, setWalletAddress, shortAddress, useWallet } from '@/wallet';
import { withSheet } from '@/Sheet';

/** Import a wallet by its public address (watch-only). */
function WalletScreen() {
  const w = useWallet();
  const [input, setInput] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connected, setConnected] = useState<string | null>(null);
  const valid = isSolanaAddress(input);

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 56, gap: 16 }} keyboardShouldPersistTaps="handled">
      {w.address && (
        <Card>
          <T size={12} color={C.muted} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
            Watching
          </T>
          <T mono bold size={18}>
            {shortAddress(w.address)}
          </T>
          {w.data && (
            <T mono size={14} color={C.muted}>
              {fmtUsd(w.data.totalUsd)} · {w.data.sol.toFixed(3)} SOL · {w.data.holdings.length} tokens
            </T>
          )}
          <Button kind="ghost" label="Stop watching" onPress={() => setWalletAddress(null)} style={{ height: 48 }} />
        </Card>
      )}

      <View style={{ gap: 8 }}>
        <T bold size={20}>
          {w.address ? 'Watch a different wallet' : 'Import your wallet'}
        </T>
        <T size={13} color={C.muted}>
          Connect your wallet app, or paste an address just to watch it.
        </T>
      </View>

      {mwaAvailable && (
        <View style={{ gap: 8 }}>
          <Button
            label={connecting ? 'Opening wallet…' : 'Connect wallet app'}
            disabled={connecting}
            onPress={async () => {
              setConnecting(true);
              setConnectError(null);
              setConnected(null);
              try {
                const address = await connectWallet();
                await setWalletAddress(address);
                setConnected(address);
                if (router.canGoBack()) setTimeout(() => router.back(), 900);
              } catch (e) {
                setConnectError(e instanceof Error ? e.message : String(e));
              } finally {
                setConnecting(false);
              }
            }}
          />
          {connected && !connectError && (
            <T size={12} color={C.accent} style={{ textAlign: 'center' }}>
              Connected {shortAddress(connected)}. Live shots are on.
            </T>
          )}
          {connectError && (
            <T size={12} color={C.down}>
              {connectError}
            </T>
          )}
          <T size={12} color={C.muted} style={{ textAlign: 'center' }}>
            Also unlocks Live shots. Your wallet confirms every buy.
          </T>
          <T size={12} color={C.muted} style={{ textAlign: 'center', marginTop: 8 }}>
            or paste an address (view only)
          </T>
        </View>
      )}

      <TextInput
        value={input}
        onChangeText={setInput}
        placeholder="Solana address"
        placeholderTextColor={C.muted}
        autoCapitalize="none"
        autoCorrect={false}
        accessibilityLabel="Solana wallet address"
        style={{
          minHeight: 56,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: input && !valid ? C.down : C.border,
          backgroundColor: C.surface,
          paddingHorizontal: 16,
          color: C.text,
          fontFamily: F.mono,
          fontSize: 14,
        }}
      />
      {!!input && !valid && (
        <T size={12} color={C.down}>
          That doesn't look like a Solana address.
        </T>
      )}
      <Button
        label="Watch wallet"
        disabled={!valid}
        onPress={async () => {
          await setWalletAddress(input);
          router.back();
        }}
      />
      <DataCredit />
    </ScrollView>
  );
}

export default withSheet('Wallet', WalletScreen);
