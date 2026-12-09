import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useShots, type Shot } from '@/shots';
import { bucketColor, C, fmtMultiple, fmtOdds } from '@/theme';
import { Label, T } from '@/ui';

const daysLeft = (s: Shot) => Math.max(0, Math.ceil((Date.parse(s.resolvesAt) - Date.now()) / 86_400_000));
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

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

export function MyShotsView() {
  const shots = useShots();
  const [tab, setTab] = useState<'open' | 'resolved'>('open');
  const taken = shots.filter((s) => s.decision === 'take');
  const resolved = shots.filter((s) => s.resolved);
  const hits = taken.filter((s) => s.resolved?.bucket === '10x+').length;
  const pnl = taken.reduce((a, s) => a + (s.resolved ? s.stakeSol * (s.resolved.multiple - 1) : 0), 0);
  const nextResolve = shots.filter((s) => !s.resolved).map((s) => s.resolvesAt).sort()[0];
  const rows = tab === 'open' ? shots.filter((s) => !s.resolved) : resolved;

  return (
    <View style={{ gap: 14 }}>
      <View style={{ backgroundColor: C.surface, borderRadius: 22, padding: 18, gap: 14 }}>
        <Label>Your calibration · 30 days</Label>
        {/* Brier scoring lands with the resolution job (build step 5). */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 16 }}>
          <View style={{ gap: 2 }}>
            <T mono bold size={44} color={C.accent} style={{ lineHeight: 48 }}>
              —
            </T>
            <T size={12} color={C.muted}>
              Your Brier score
            </T>
          </View>
          <View style={{ gap: 2 }}>
            <T mono bold size={24}>
              —
            </T>
            <T size={12} color={C.muted}>
              Base rates alone
            </T>
          </View>
        </View>
        <T size={14} style={{ lineHeight: 20 }}>
          {shots.length === 0
            ? 'Take or pass today’s shot. Every call resolves after 30 days, and we score it against the base rates.'
            : `Lower is better. Your first call resolves ${nextResolve ? shortDate(nextResolve) : 'soon'}.`}
        </T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stat value={String(taken.length)} label="Shots taken" />
          <Stat value={String(hits)} label="Hit 10×" />
          <Stat value={`${pnl >= 0 ? '+' : '−'}${Math.abs(pnl).toFixed(2)}`} label="SOL, paper" color={pnl > 0 ? C.up : pnl < 0 ? C.down : C.text} />
        </View>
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
            {tab === 'open' ? 'No open shots yet.' : 'Nothing resolved yet. Calls settle 30 days after you make them.'}
          </T>
        )}
        {rows.map((s) => (
          <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 54, borderBottomWidth: 1, borderBottomColor: C.border }}>
            <View style={{ flex: 1, gap: 2 }}>
              <T bold>
                ${s.symbol}{' '}
                <T mono size={12} color={C.muted}>
                  at {fmtOdds(s.fairOdds)}
                </T>
              </T>
              <T size={12} color={C.muted}>
                {s.resolved
                  ? `Resolved ${shortDate(s.resolved.at)}`
                  : `${s.decision === 'take' ? `${s.stakeSol} SOL` : 'Passed'} · ${daysLeft(s)} days left`}
              </T>
            </View>
            {s.resolved ? (
              <T mono bold size={14} color={bucketColor[s.resolved.bucket]}>
                {s.resolved.bucket === '10x+' ? `Hit ${fmtMultiple(s.resolved.multiple)}` : fmtMultiple(s.resolved.multiple)}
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
