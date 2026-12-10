import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { calibration, pnl, useShots, type Shot } from '@/shots';
import { bucketColor, C, fmtMultiple, fmtOdds } from '@/theme';
import { Button, Label, T } from '@/ui';

const daysLeft = (s: Shot) => Math.max(0, Math.ceil((Date.parse(s.resolvesAt) - Date.now()) / 86_400_000));
const shortDate = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function Stat({ value, label, color = C.text }: { value: string; label: string; color?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, borderRadius: 12, padding: 10, gap: 2 }}>
      <T mono bold size={17} color={color}>
        {value}
      </T>
      <T size={11} color={C.muted}>
        {label}
      </T>
    </View>
  );
}

function verdict(cal: NonNullable<ReturnType<typeof calibration>>) {
  if (cal.n < 5) return `Lower is better. ${cal.n} call${cal.n === 1 ? '' : 's'} scored so far; play a few more to see a trend.`;
  if (cal.you < cal.base) return 'Lower is better. You’re beating the base rates: your passes skip the rugs the odds can’t see.';
  return 'Lower is better. The base rates are beating you for now. Passing is a skill too: most longshots miss.';
}

export function MyShotsView() {
  const shots = useShots();
  const [tab, setTab] = useState<'open' | 'resolved'>('open');
  const taken = shots.filter((s) => s.decision === 'take');
  const hits = taken.filter((s) => s.resolved?.hit10x).length;
  const paper = pnl(shots);
  const cal = calibration(shots);
  const practiced = shots.filter((s) => s.practice).length;
  const rows = tab === 'open' ? shots.filter((s) => !s.resolved) : shots.filter((s) => s.resolved);

  return (
    <View style={{ gap: 14 }}>
      <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 18, gap: 14 }}>
        <Label>Your calibration{practiced ? ' · incl. practice' : ''}</Label>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}>
          <View style={{ gap: 2 }}>
            <T mono bold size={44} color={C.accent} style={{ lineHeight: 48 }}>
              {cal ? cal.you.toFixed(3) : '—'}
            </T>
            <T size={12} color={C.muted}>
              Your Brier score
            </T>
          </View>
          <View style={{ gap: 2 }}>
            <T mono bold size={24}>
              {cal ? cal.base.toFixed(3) : '—'}
            </T>
            <T size={12} color={C.muted}>
              Base rates alone
            </T>
          </View>
        </View>
        <T size={14} style={{ lineHeight: 20 }}>
          {cal ? verdict(cal) : 'Take or pass your daily shot. Every call resolves after 30 days and is scored against the base rates.'}
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stat value={String(taken.length)} label="Shots taken" />
          <Stat value={String(hits)} label="Hit 10×" color={hits ? C.accent : C.text} />
          <Stat
            value={`${paper >= 0 ? '+' : '−'}${Math.abs(paper).toFixed(2)}`}
            label="SOL, paper"
            color={paper > 0 ? C.up : paper < 0 ? C.down : C.text}
          />
        </View>
      </View>

      <View style={{ borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 16, gap: 10 }}>
        <T bold size={16}>
          Practice on the past 30 days
        </T>
        <T size={13} color={C.muted} style={{ lineHeight: 18 }}>
          Real shots take 30 days to resolve. Replay past days instead: same odds you would have seen then, and the
          outcome right after you call it.
        </T>
        <Button label={practiced ? `Keep practising (${practiced} played)` : 'Start practice'} onPress={() => router.push('/practice')} style={{ height: 48 }} />
      </View>

      <View style={{ gap: 4 }}>
        <View style={{ flexDirection: 'row', gap: 8, paddingBottom: 4 }}>
          {(['open', 'resolved'] as const).map((k) => (
            <Pressable
              key={k}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === k }}
              onPress={() => setTab(k)}
              style={{ paddingVertical: 6, paddingHorizontal: 12, minHeight: 36, justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: tab === k ? C.text : C.border }}>
              <T bold size={14}>
                {k === 'open' ? 'Open' : 'Resolved'}
              </T>
            </Pressable>
          ))}
        </View>
        {rows.length === 0 && (
          <T size={13} color={C.muted} style={{ paddingVertical: 16 }}>
            {tab === 'open' ? 'No open shots yet.' : 'Nothing resolved yet. Practice resolves instantly.'}
          </T>
        )}
        {rows.slice(0, 50).map((s) => (
          <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, borderBottomWidth: 1, borderBottomColor: C.border }}>
            <View style={{ flex: 1, gap: 2 }}>
              <T bold numberOfLines={1}>
                ${s.symbol}{' '}
                <T mono size={12} color={C.muted}>
                  at {fmtOdds(s.fairOdds)}
                </T>
              </T>
              <T size={12} color={C.muted}>
                {s.practice ? `Practice · ${shortDate(s.day)} · ` : ''}
                {s.decision === 'take' ? `Took ${s.stakeSol} SOL` : 'Passed'}
                {s.resolved ? '' : ` · ${daysLeft(s)} days left`}
              </T>
            </View>
            {s.resolved ? (
              <T mono bold size={14} color={s.resolved.hit10x ? C.accent : s.resolved.bucket === 'flat' ? C.muted : bucketColor[s.resolved.bucket]}>
                {s.resolved.hit10x ? 'Hit 10×' : fmtMultiple(s.resolved.multiple)}
              </T>
            ) : (
              <T mono size={12} color={C.muted}>
                {s.mode}
              </T>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}
