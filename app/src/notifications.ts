// In-app inbox built from local state: today's shot, resolved shots, shots about to resolve.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { useShots, type Shot } from './shots';

export type Note = { id: string; at: string; title: string; body: string; tone: 'accent' | 'up' | 'down' | 'muted'; href: '/shoot' };

const KEY = 'longshot.notes.seen.v1';
let seenAt = '';
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function subscribe(l: () => void) {
  listeners.add(l);
  if (!loaded) {
    loaded = true;
    AsyncStorage.getItem(KEY).then((v) => {
      seenAt = v ?? '';
      emit();
    });
  }
  return () => listeners.delete(l);
}

export function markSeen() {
  seenAt = new Date().toISOString();
  emit();
  return AsyncStorage.setItem(KEY, seenAt);
}

const DAY = 86_400_000;
const pct = (m: number) => `${m >= 1 ? '+' : '−'}${Math.abs(Math.round((m - 1) * 100))}%`;

export function buildNotes(shots: Shot[], now = new Date()): Note[] {
  const today = now.toISOString().slice(0, 10);
  const real = shots.filter((s) => !s.practice);
  const notes: Note[] = [];

  if (!real.some((s) => s.day === today))
    notes.push({ id: `today:${today}`, at: `${today}T00:00:00.000Z`, title: "Today's shot is ready", body: 'Take it or pass.', tone: 'accent', href: '/shoot' });

  for (const s of real) {
    if (s.resolved) {
      const r = s.resolved;
      notes.push({
        id: `resolved:${s.id}`,
        at: r.at,
        title: `$${s.symbol} resolved`,
        body: r.hit10x ? `Touched 10×. You ${s.decision === 'take' ? 'took' : 'passed on'} it.` : `${pct(r.multiple)} after 30 days. You ${s.decision === 'take' ? 'took' : 'passed on'} it.`,
        tone: r.hit10x ? 'up' : r.multiple < 0.2 ? 'down' : 'muted',
        href: '/shoot',
      });
    } else {
      const left = Date.parse(s.resolvesAt) - now.getTime();
      if (left > 0 && left < 3 * DAY)
        notes.push({
          id: `soon:${s.id}`,
          at: new Date(Date.parse(s.resolvesAt) - 3 * DAY).toISOString(),
          title: `$${s.symbol} resolves soon`,
          body: `${Math.ceil(left / DAY)} day${left > DAY ? 's' : ''} left.`,
          tone: 'muted',
          href: '/shoot',
        });
    }
  }
  return notes.sort((a, b) => b.at.localeCompare(a.at));
}

export function useNotes() {
  const shots = useShots();
  const seen = useSyncExternalStore(subscribe, () => seenAt);
  const notes = buildNotes(shots);
  return { notes, seenAt: seen, unread: notes.some((n) => n.at > seen) };
}
