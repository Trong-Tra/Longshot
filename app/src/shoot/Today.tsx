import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

/** Rubber stamp: starts big and faint, slams down once, no bounce. */
function StampIn({ decided }: { decided: 'take' | 'pass' }) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.value = withTiming(1, { duration: 200, easing: Easing.in(Easing.cubic) });
  }, [k]);
  const style = useAnimatedStyle(() => ({ opacity: k.value, transform: [{ scale: 2.4 - 1.4 * k.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 70, right: 10, zIndex: 10 }, style]}>
      <Stamp label={decided === 'take' ? 'TAKEN' : 'PASSED'} color={decided === 'take' ? C.accent : C.down} side="right" />
    </Animated.View>
  );
}
import type { Deal, PoolOdds, Probs } from '@/api';
import { PressScale, useCountUp } from '@/anim';
import { mwaAvailable } from '@/mwa';
import { decide, undo, useShots, type Shot } from '@/shots';
import { buyWithSol, MAX_LIVE_SOL } from '@/swap';
import { bucketColor, C, changeColor, fmtOdds, fmtPct } from '@/theme';
import { Card, T, TokenAvatar } from '@/ui';
import { useBag } from '@/wallet';
import { DotGrid } from './DotGrid';
import { Stamp, SwipeCard, type SwipeHandle } from './SwipeCard';

/** Thin stacked bar, kept for compact places. */
export function OutcomeBar({ probs }: { probs: Probs }) {
  return (
    <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 }}>
      {(['10x+', '2-10x', 'flat', 'rekt'] as const).map((k) => (
        <View key={k} style={{ flex: Math.max(probs[k], 0.005), backgroundColor: bucketColor[k] }} />
      ))}
    </View>
  );
}

/** The big number. Counts up from the 10x base rate's odds to this token's odds. */
export function BigOdds({ odds, from }: { odds: number; from?: number }) {
  const shown = useCountUp(odds, { from: from ?? odds * 1.6 });
  const step = Math.abs(odds) >= 1000 ? 50 : 10;
  return (
    <View>
      <T mono bold size={68} color={C.accent} style={{ letterSpacing: -3, lineHeight: 72 }} accessibilityLabel={`Odds ${fmtOdds(odds)}`}>
        {fmtOdds(Math.round(shown / step) * step)}
      </T>
      <T size={13} color={C.muted}>
        to hit 10× in 30 days
      </T>
    </View>
  );
}

function Chips({ chips }: { chips: PoolOdds['pool']['chips'] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
      {chips.map((c) => (
        <View key={c.k} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border, flexDirection: 'row', gap: 6 }}>
          <T size={12} color={C.muted}>
            {c.k}
          </T>
          <T mono bold size={12}>
            {c.v}
          </T>
        </View>
      ))}
    </ScrollView>
  );
}

export function OddsCard({ odds, onTwins, decided }: { odds: PoolOdds; onTwins?: () => void; decided?: Shot['decision'] }) {
  const p = odds.pool;
  return (
    <Card style={{ gap: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <TokenAvatar symbol={p.symbol} />
        <View style={{ flex: 1 }}>
          <T bold size={20} numberOfLines={1}>
            ${p.symbol}
          </T>
          <T mono size={12} color={C.muted}>
            {p.dex} · {p.ageDays.toFixed(1)}d old
          </T>
        </View>
        <T mono bold size={14} color={changeColor(p.change24h)}>
          {fmtPct(p.change24h, 0)}
        </T>
      </View>

      <BigOdds odds={odds.fairOdds} />
      <DotGrid probs={odds.probs} />
      <Chips chips={p.chips} />

      {onTwins && (
        <Pressable accessibilityRole="link" onPress={onTwins} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T bold size={14} color={C.accent}>
            {odds.twinCount} twins
          </T>
          <T size={14} color={C.accent}>
            see what they did →
          </T>
        </Pressable>
      )}

      {decided && <StampIn decided={decided} />}
    </Card>
  );
}

function StakeLine({ fraction, mode, setMode }: { fraction: number; mode: Shot['mode']; setMode: (m: Shot['mode']) => void }) {
  const bag = useBag();
  const sol = +(fraction * bag.sol).toFixed(stakeDecimals(bag.sol));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: C.border }}>
      <View style={{ flex: 1 }}>
        <T size={11} color={C.muted}>
          STAKE
        </T>
        <T mono bold size={17} color={sol > 0 ? C.text : C.muted}>
          {sol > 0 ? `${sol} SOL` : 'no edge'}
          {sol > 0 && (
            <T mono size={12} color={C.muted}>
              {' '}
              {(fraction * 100).toFixed(1)}%
            </T>
          )}
        </T>
      </View>
      <View style={{ flexDirection: 'row', backgroundColor: C.surface, borderRadius: 10, padding: 3 }}>
        {(['paper', 'live'] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityState={{ selected: mode === m }}
            onPress={() => setMode(m)}
            style={{ paddingVertical: 7, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', borderRadius: 8, backgroundColor: mode === m ? C.text : 'transparent' }}>
            <T bold size={12} color={mode === m ? C.bg : C.muted}>
              {m === 'paper' ? 'Paper' : 'Live'}
            </T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function ActionButton({ label, primary, onPress, flex }: { label: string; primary?: boolean; onPress: () => void; flex?: boolean }) {
  return (
    <PressScale
      accessibilityRole="button"
      onPress={onPress}
      style={{
        height: 60,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: primary ? C.accent : 'transparent',
        borderWidth: primary ? 0 : 1,
        borderColor: C.border,
        ...(flex ? { flex: 1 } : { width: 110 }),
      }}>
      <T bold size={17} color={primary ? C.bg : C.text}>
        {label}
      </T>
    </PressScale>
  );
}

/** More decimals for small wallets, so a tiny stake doesn't round to zero. */
const stakeDecimals = (bagSol: number) => (bagSol < 0.1 ? 6 : bagSol < 1 ? 4 : 3);

/** Wallet and swap errors in plain words. */
function friendly(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (/no installed wallet|ERROR_WALLET_NOT_FOUND/i.test(m)) return 'Install a Solana wallet (Phantom, Solflare) to go Live.';
  if (/cancel|declin|reject|not sign/i.test(m)) return 'Cancelled in your wallet. Nothing was bought.';
  if (/insufficient|balance/i.test(m)) return 'Not enough SOL in this wallet for the stake plus fees.';
  return m;
}

/** A priced pool you can swipe or tap to Take / Pass. Used for your dealt shot and any searched pool. */
export function ShotPanel({ day, odds, dealtOdds, onTwins }: { day: string; odds: PoolOdds; dealtOdds?: number; onTwins?: () => void }) {
  const [mode, setMode] = useState<Shot['mode']>('paper');
  const shots = useShots();
  const bag = useBag();
  const card = useRef<SwipeHandle>(null);
  const id = `${day}:${odds.pool.address}`;
  const decided = shots.find((s) => s.id === id)?.decision;
  const sized = { ...odds, stake: { ...odds.stake, sol: +(odds.stake.fraction * bag.sol).toFixed(stakeDecimals(bag.sol)), bagSol: bag.sol } };
  const moved = dealtOdds !== undefined && dealtOdds !== odds.fairOdds;
  const shot = shots.find((s) => s.id === id);
  const [live, setLive] = useState<{ state: 'idle' | 'busy' | 'error'; msg?: string }>({ state: 'idle' });
  // same rounding as the stake line, so the buy matches what's shown
  const liveSol = +Math.min(sized.stake.sol, MAX_LIVE_SOL).toFixed(stakeDecimals(bag.sol));

  const onDecide = async (d: 'take' | 'pass') => {
    if (mode === 'paper' || d === 'pass') return decide(day, sized, d, mode);
    if (!odds.pool.baseToken) return setLive({ state: 'error', msg: 'This pool has no token to buy.' });
    if (liveSol <= 0) return setLive({ state: 'error', msg: 'No edge here, so Longshot won’t size a buy.' });
    setLive({ state: 'busy', msg: 'Confirm in your wallet…' });
    try {
      const { signature } = await buyWithSol(odds.pool.baseToken, liveSol);
      await decide(day, { ...sized, stake: { ...sized.stake, sol: liveSol } }, 'take', 'live', signature);
      setLive({ state: 'idle' });
    } catch (e) {
      setLive({ state: 'error', msg: friendly(e) });
    }
  };

  return (
    <View style={{ gap: 12 }}>
      {moved && (
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <T mono size={12} color={C.down}>
            ▲ odds moved {fmtOdds(dealtOdds!)} → {fmtOdds(odds.fairOdds)}
          </T>
        </View>
      )}
      <SwipeCard ref={card} disabled={!!decided || live.state === 'busy'} onDecide={onDecide}>
        <OddsCard odds={odds} onTwins={onTwins} decided={decided} />
      </SwipeCard>
      <StakeLine fraction={odds.stake.fraction} mode={mode} setMode={setMode} />
      {shot?.txSig ? (
        <T size={12} color={C.accent} onPress={() => Linking.openURL(`https://solscan.io/tx/${shot.txSig}`)}>
          Bought {shot.stakeSol} SOL of ${odds.pool.symbol} · view transaction ↗
        </T>
      ) : mode === 'live' && !decided ? (
        <T size={12} color={live.state === 'error' ? C.down : C.muted}>
          {live.msg ??
            (mwaAvailable
              ? liveSol > 0
                ? `Take buys ${liveSol} SOL of $${odds.pool.symbol} via Jupiter. Your wallet confirms.`
                : 'No edge here, so Live has nothing to buy.'
              : 'Live needs the Android app with a Solana wallet.')}
        </T>
      ) : null}
      {decided ? (
        shot?.mode === 'live' ? null : <ActionButton label="Undo" onPress={() => undo(id)} flex />
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <ActionButton label="Pass" onPress={() => card.current?.fling('pass')} />
          <ActionButton label="Take" primary onPress={() => card.current?.fling('take')} flex />
        </View>
      )}
      <T size={11} color={C.muted} style={{ textAlign: 'center' }}>
        {decided ? 'Scored in 30 days.' : 'Swipe → take  ·  ← pass'}  ·  A price, not a pick.
      </T>
      <T size={11} color={C.muted} style={{ textAlign: 'center', opacity: 0.7 }}>
        Powered by Jupiter
      </T>
    </View>
  );
}

export function TodayView({ deal, onTwins }: { deal: Deal; onTwins: () => void }) {
  const odds = deal.now ?? deal.dealt;
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T mono size={12} color={C.muted}>
          YOUR SHOT · 1 OF {deal.boardSize}
        </T>
        <T mono size={12} color={C.accent} onPress={() => router.navigate('/market')}>
          board →
        </T>
      </View>
      <ShotPanel day={deal.day} odds={odds} dealtOdds={deal.dealt.fairOdds} onTwins={onTwins} />
    </View>
  );
}
