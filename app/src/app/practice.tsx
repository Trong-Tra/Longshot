import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useApi, type PracticeShot } from '@/api';
import { BigOdds, OutcomeBar } from '@/shoot/Today';
import { Spaghetti } from '@/shoot/Spaghetti';
import { calibration, decidePractice, resetPractice, userForecast, useShots, type Shot } from '@/shots';
import { C, fmtMultiple } from '@/theme';
import { Button, Card, ErrorState, Loading, T, TokenAvatar } from '@/ui';
import { useUserId } from '@/user';
import { useBag } from '@/wallet';

const fmtDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function Reveal({ p, decision }: { p: PracticeShot; decision: Shot['decision'] }) {
  const o = p.outcome;
  const y = o.hit10x ? 1 : 0;
  const yours = (userForecast({ decision, pTenX: p.pTenX }) - y) ** 2;
  const base = (p.baseRate - y) ** 2;
  const goodCall = (decision === 'take') === o.hit10x;
  return (
    <Card style={{ borderColor: o.hit10x ? C.accent : C.border }}>
      <T size={12} color={C.muted} style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
        What happened next
      </T>
      <T mono bold size={34} color={o.hit10x ? C.accent : o.multiple < 0.2 ? C.down : C.text}>
        {o.hit10x ? `Hit 10× · day ${Math.round(o.hitDay ?? 0)}` : `Day 33: ${fmtMultiple(o.multiple)}`}
      </T>
      <View style={{ backgroundColor: C.bg, borderRadius: 14, padding: 10 }}>
        <Spaghetti paths={[{ multiple: o.multiple, hit10x: o.hit10x, path: o.path }]} height={110} />
      </View>
      <T style={{ lineHeight: 20 }}>
        You {decision === 'take' ? 'took' : 'passed'} it.{' '}
        {goodCall ? 'Good call.' : decision === 'take' ? 'The longshot missed, as it usually does.' : 'This one was the longshot that landed.'}
      </T>
      <T size={13} color={C.muted}>
        Brier on this call: you{' '}
        <T mono bold size={13} color={yours <= base ? C.accent : C.down}>
          {yours.toFixed(3)}
        </T>{' '}
        vs base rate{' '}
        <T mono bold size={13}>
          {base.toFixed(3)}
        </T>{' '}
        (lower is better)
      </T>
    </Card>
  );
}

export default function Practice() {
  const user = useUserId();
  const { data, error, reload } = useApi<PracticeShot[]>(user ? `/practice?user=${user}&days=30` : null);
  const shots = useShots();
  const [revealed, setRevealed] = useState<string | null>(null);
  const BAG_SOL = useBag().sol;

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading past days" />;

  const decided = new Map(shots.filter((s) => s.practice).map((s) => [s.id, s]));
  const current = data.find((p) => p.id === revealed) ?? data.find((p) => !decided.has(p.id));
  const done = data.filter((p) => decided.has(p.id)).length;
  const cal = calibration(shots.filter((s) => s.practice));

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: 20, paddingBottom: 56, gap: 14 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T mono size={12} color={C.muted}>
          {done}/{data.length} past days played
        </T>
        {cal && (
          <T mono size={12} color={C.muted}>
            Brier{' '}
            <T mono bold size={12} color={cal.you <= cal.base ? C.accent : C.down}>
              {cal.you.toFixed(3)}
            </T>{' '}
            vs {cal.base.toFixed(3)}
          </T>
        )}
      </View>

      {!current ? (
        <Card>
          <T bold size={20}>
            All {data.length} days played
          </T>
          <T color={C.muted} style={{ lineHeight: 20 }}>
            Your calibration is on My shots. Real shots resolve 30 days after you call them.
          </T>
          <Button label="See my calibration" onPress={() => router.back()} />
          <Button kind="ghost" label="Reset practice" onPress={resetPractice} />
        </Card>
      ) : (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <TokenAvatar symbol={current.symbol} />
              <View style={{ flex: 1, gap: 2 }}>
                <T bold size={18} numberOfLines={1}>
                  ${current.symbol}
                </T>
                <T size={12} color={C.muted}>
                  Replay · {fmtDay(current.day)} · dealt from a board of {current.boardSize}
                </T>
              </View>
            </View>
            <BigOdds odds={current.fairOdds} />
            <OutcomeBar probs={current.probs} />
            <T size={12} color={C.muted}>
              Priced from {current.twinCount} twins known on that day (no peeking at the future). Suggested stake{' '}
              <T mono bold size={12}>
                {current.stakeFraction > 0 ? `${+(current.stakeFraction * BAG_SOL).toFixed(4)} SOL` : '0 SOL'}
              </T>
              .
            </T>
          </Card>

          {revealed === current.id && decided.get(current.id) ? (
            <>
              <Reveal p={current} decision={decided.get(current.id)!.decision} />
              <Button label="Next day →" onPress={() => setRevealed(null)} />
            </>
          ) : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                kind="ghost"
                label="Pass"
                style={{ width: 110 }}
                onPress={() => decidePractice(current, 'pass', BAG_SOL).then(() => setRevealed(current.id))}
              />
              <Button
                label="Take the shot"
                style={{ flex: 1 }}
                onPress={() => decidePractice(current, 'take', BAG_SOL).then(() => setRevealed(current.id))}
              />
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}
