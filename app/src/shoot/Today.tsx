import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Deal, PoolOdds, Probs } from '@/api';
import { decide, undo, useShots, type Shot } from '@/shots';
import { useBag } from '@/wallet';
import { bucketColor, C, changeColor, fmtOdds, fmtPct } from '@/theme';
import { Button, Card, T, TokenAvatar } from '@/ui';

const LABELS = [
  ['10x+', 'hit 10×'],
  ['2-10x', '2–10×'],
  ['flat', 'flat'],
  ['rekt', '−80% or worse'],
] as const;

export function OutcomeBar({ probs }: { probs: Probs }) {
  const pct = (p: number) => `${Math.round(p * 100)}%`;
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 }} importantForAccessibility="no-hide-descendants">
        {LABELS.map(([k]) => (
          <View key={k} style={{ flex: Math.max(probs[k], 0.005), backgroundColor: bucketColor[k] }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {LABELS.map(([k, label]) => (
          <View key={k} style={{ flex: 1 }} accessible accessibilityLabel={`${pct(probs[k])} ${label}`}>
            <T mono bold size={12}>
              {pct(probs[k])}
            </T>
            <T size={11} color={C.muted}>
              {label}
            </T>
          </View>
        ))}
      </View>
    </View>
  );
}

export function BigOdds({ odds, caption = 'Fair odds of hitting 10× within 30 days' }: { odds: number; caption?: string }) {
  return (
    <View style={{ gap: 2 }}>
      <T mono bold size={64} color={C.accent} style={{ letterSpacing: -2.5, lineHeight: 68 }}>
        {fmtOdds(odds)}
      </T>
      <T size={13} color={C.muted}>
        {caption}
      </T>
    </View>
  );
}

export function OddsCard({ odds, onTwins, dealtOdds }: { odds: PoolOdds; onTwins?: () => void; dealtOdds?: number }) {
  const p = odds.pool;
  const moved = dealtOdds !== undefined && dealtOdds !== odds.fairOdds;
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <TokenAvatar symbol={p.symbol} />
        <View style={{ flex: 1, gap: 2 }}>
          <T bold size={18} numberOfLines={1}>
            ${p.symbol}
          </T>
          <T size={12} color={C.muted}>
            {p.dex} · pool age {p.ageDays.toFixed(1)} days · Solana
          </T>
        </View>
        <T mono size={13} color={changeColor(p.change24h)}>
          {fmtPct(p.change24h, 0)}
        </T>
      </View>

      <BigOdds odds={odds.fairOdds} />
      {moved && (
        <View style={{ borderRadius: 10, borderWidth: 1, borderColor: C.border, padding: 10 }}>
          <T size={12} color={C.muted}>
            Odds moved since this was dealt ({fmtOdds(dealtOdds!)} → {fmtOdds(odds.fairOdds)}). If a crowd pumped it, you
            pay for that.
          </T>
        </View>
      )}

      <OutcomeBar probs={odds.probs} />

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {p.chips.map((c) => (
          <View key={c.k} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border }}>
            <T size={12}>
              {c.k}{' '}
              <T mono bold size={12}>
                {c.v}
              </T>
            </T>
          </View>
        ))}
      </View>

      {onTwins ? (
        <Pressable accessibilityRole="link" onPress={onTwins} style={{ minHeight: 44, justifyContent: 'center' }}>
          <T bold size={13} color={C.accent}>
            Priced from {odds.twinCount} historical twins →
          </T>
        </Pressable>
      ) : (
        <T size={13} color={C.muted}>
          Priced from {odds.twinCount} historical twins
        </T>
      )}
      {!odds.calibratedForAge && (
        <T size={11} color={C.muted}>
          Twins are matched at day 3. This pool is {p.ageDays.toFixed(1)} days old, so treat the odds as rough.
        </T>
      )}
    </Card>
  );
}

export function StakeRow({ fraction, mode, setMode }: { fraction: number; mode: Shot['mode']; setMode: (m: Shot['mode']) => void }) {
  const bag = useBag();
  const sol = +(fraction * bag.sol).toFixed(bag.sol < 1 ? 4 : 3);
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: C.border }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={12} color={C.muted}>
            Suggested stake (capped Kelly)
          </T>
          <T mono bold size={16}>
            {sol > 0 ? `${sol} SOL` : '0 SOL'}{' '}
            <T size={12} color={C.muted}>
              {sol > 0 ? `· ${(fraction * 100).toFixed(1)}% of ${bag.demo ? 'demo bag' : 'your bag'}` : '· the twins say no edge'}
            </T>
          </T>
        </View>
        <View style={{ flexDirection: 'row', backgroundColor: C.surface, borderRadius: 10, padding: 3 }}>
          {(['paper', 'live'] as const).map((m) => (
            <Pressable
              key={m}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === m }}
              onPress={() => setMode(m)}
              style={{ paddingVertical: 7, paddingHorizontal: 10, minHeight: 36, justifyContent: 'center', borderRadius: 8, backgroundColor: mode === m ? C.text : 'transparent' }}>
              <T bold size={12} color={mode === m ? C.bg : C.muted}>
                {m === 'paper' ? 'Paper' : 'Live'}
              </T>
            </Pressable>
          ))}
        </View>
      </View>
      {mode === 'live' && (
        <T size={11} color={C.muted} style={{ lineHeight: 16 }}>
          Live shots are coming with Seed Vault. They'll be capped so Longshot never becomes the crowd: pools with $100K+
          liquidity only, and at most 0.1% of the pool per shot.
        </T>
      )}
    </View>
  );
}

export function DecisionButtons({
  decided,
  mode,
  onPass,
  onTake,
  onUndo,
}: {
  decided?: Shot['decision'];
  mode: Shot['mode'];
  onPass: () => void;
  onTake: () => void;
  onUndo?: () => void;
}) {
  if (decided)
    return (
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {onUndo && <Button kind="ghost" label="Undo" style={{ width: 110 }} onPress={onUndo} />}
        <Button
          label={decided === 'take' ? 'Shot taken ✓' : 'Passed ✓'}
          style={{ flex: 1, backgroundColor: decided === 'take' ? C.accent : C.surface }}
          disabled
        />
      </View>
    );
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Button kind="ghost" label="Pass" style={{ width: 110 }} onPress={onPass} />
      <Button label={mode === 'live' ? 'Live soon · paper for now' : 'Take the shot'} style={{ flex: 1 }} onPress={onTake} />
    </View>
  );
}

/** A priced pool you can Take or Pass: used for your dealt shot and for any searched pool. */
export function ShotPanel({ day, odds, dealtOdds, onTwins }: { day: string; odds: PoolOdds; dealtOdds?: number; onTwins?: () => void }) {
  const [mode, setMode] = useState<Shot['mode']>('paper');
  const shots = useShots();
  const bag = useBag();
  const id = `${day}:${odds.pool.address}`;
  const sized = { ...odds, stake: { ...odds.stake, sol: +(odds.stake.fraction * bag.sol).toFixed(4), bagSol: bag.sol } };
  const decided = shots.find((s) => s.id === id);
  return (
    <View style={{ gap: 14 }}>
      <OddsCard odds={odds} dealtOdds={dealtOdds} onTwins={onTwins} />
      <StakeRow fraction={odds.stake.fraction} mode={mode} setMode={setMode} />
      <DecisionButtons
        decided={decided?.decision}
        mode={mode}
        onPass={() => decide(day, sized, 'pass', 'paper')}
        onTake={() => decide(day, sized, 'take', 'paper')}
        onUndo={() => undo(id)}
      />
      <T size={11} color={C.muted} style={{ textAlign: 'center' }}>
        This is a price, not a pick. Odds come from history; paper mode; not financial advice.
      </T>
    </View>
  );
}

export function TodayView({ deal, onTwins }: { deal: Deal; onTwins: () => void }) {
  const odds = deal.now ?? deal.dealt;
  return (
    <View style={{ gap: 10 }}>
      <T size={12} color={C.muted}>
        Dealt to you from today's board of {deal.boardSize} priced pools. Everyone gets a different shot.
      </T>
      <ShotPanel day={deal.day} odds={odds} dealtOdds={deal.dealt.fairOdds} onTwins={onTwins} />
    </View>
  );
}
