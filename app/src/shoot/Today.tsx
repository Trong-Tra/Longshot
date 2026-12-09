import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { PoolOdds } from '@/api';
import { decide, undo, useShots } from '@/shots';
import { bucketColor, C, changeColor, fmtOdds, fmtPct } from '@/theme';
import { Button, Card, T, TokenAvatar } from '@/ui';

const LABELS = [
  ['10x+', '10×+'],
  ['2-10x', '2–10×'],
  ['flat', 'flat'],
  ['rekt', '−80% or worse'],
] as const;

export function OutcomeBar({ probs }: { probs: PoolOdds['probs'] }) {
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

export function TodayView({ day, odds, onTwins }: { day: string; odds: PoolOdds; onTwins: () => void }) {
  const [mode, setMode] = useState<'paper' | 'live'>('paper');
  const shots = useShots();
  const id = `${day}:${odds.pool.address}`;
  const decided = shots.find((s) => s.id === id);
  const p = odds.pool;

  return (
    <View style={{ gap: 14 }}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TokenAvatar symbol={p.symbol} />
          <View style={{ flex: 1, gap: 2 }}>
            <T bold size={18}>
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

        <View style={{ gap: 2 }}>
          <T mono bold size={64} color={C.accent} style={{ letterSpacing: -2.5, lineHeight: 68 }}>
            {fmtOdds(odds.fairOdds)}
          </T>
          <T size={13} color={C.muted}>
            Fair odds of a 10× within 30 days
          </T>
        </View>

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

        <Pressable accessibilityRole="link" onPress={onTwins} style={{ minHeight: 44, justifyContent: 'center' }}>
          <T bold size={13} color={C.accent}>
            Priced from {odds.twinCount} historical twins →
          </T>
        </Pressable>
        {!odds.calibratedForAge && (
          <T size={11} color={C.muted}>
            Twins are matched at day 3. This pool is {p.ageDays.toFixed(1)} days old, so treat the odds as rough.
          </T>
        )}
      </Card>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1, borderColor: C.border }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T size={12} color={C.muted}>
            Suggested stake (capped Kelly)
          </T>
          {odds.stake.sol > 0 ? (
            <T mono bold size={16}>
              {odds.stake.sol} SOL{' '}
              <T size={12} color={C.muted}>
                · {(odds.stake.fraction * 100).toFixed(1)}% of bag
              </T>
            </T>
          ) : (
            <T mono bold size={16}>
              0 SOL{' '}
              <T size={12} color={C.muted}>
                · the twins say no edge
              </T>
            </T>
          )}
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

      {decided ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button kind="ghost" label="Undo" style={{ width: 110 }} onPress={() => undo(id)} />
          <Button
            label={decided.decision === 'take' ? 'Shot taken ✓' : 'Passed ✓'}
            style={{ flex: 1, backgroundColor: decided.decision === 'take' ? C.accent : C.surface }}
            disabled
          />
        </View>
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button kind="ghost" label="Pass" style={{ width: 110 }} onPress={() => decide(day, odds, 'pass', mode)} />
          <Button
            label={mode === 'live' ? 'Take it · Seed Vault' : 'Take the shot'}
            style={{ flex: 1 }}
            onPress={() => decide(day, odds, 'take', mode)}
          />
        </View>
      )}
      <T size={11} color={C.muted} style={{ textAlign: 'center' }}>
        Odds come from history, not a promise. Paper mode by default; not financial advice.
      </T>
    </View>
  );
}
