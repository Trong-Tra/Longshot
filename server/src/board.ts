// Today's board (every young pool we priced) and the personal deal drawn from it.
// Longshot prices tokens, it doesn't pick them: each user is dealt a different shot, so no crowd forms on one pool.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { livePool, shotCandidates } from './live.ts';
import { DATA, hash, modelBuiltAt, odds, strip, utcDay, type PublicOdds } from './model.ts';

export type Board = { day: string; modelBuiltAt: string; builtAt: string; entries: PublicOdds[] };

const MAX_BOARD = 20;
let building: Promise<Board> | null = null;

async function buildBoard(day: string): Promise<Board> {
  const entries: PublicOdds[] = [];
  for (const address of (await shotCandidates()).slice(0, MAX_BOARD)) {
    try {
      const o = odds(await livePool(address));
      if (o) entries.push(strip(o));
    } catch (e) {
      console.warn('board candidate failed', address, String(e).slice(0, 120));
    }
  }
  entries.sort((a, b) => b.pTenX - a.pTenX);
  return { day, modelBuiltAt, builtAt: new Date().toISOString(), entries };
}

/** The board is built once per UTC day (and again if the twins table changes). */
export async function getBoard(): Promise<Board> {
  const day = utcDay();
  const dir = join(DATA, 'board');
  const file = join(dir, `${day}.json`);
  if (existsSync(file)) {
    const cached: Board = JSON.parse(readFileSync(file, 'utf8'));
    if (cached.modelBuiltAt === modelBuiltAt && cached.entries.length) return cached;
  }
  building ??= buildBoard(day)
    .then((b) => {
      if (b.entries.length) {
        mkdirSync(dir, { recursive: true });
        writeFileSync(file, JSON.stringify(b));
      }
      return b;
    })
    .finally(() => (building = null));
  return building;
}

/** One shot per user per day, plus its odds right now (latecomers pay for any pump). */
export async function deal(user: string) {
  const board = await getBoard();
  if (!board.entries.length) return null;
  const dealt = board.entries[hash(`${user}:${board.day}`) % board.entries.length];
  let now: PublicOdds | null = null;
  try {
    const fresh = odds(await livePool(dealt.pool.address));
    now = fresh ? strip(fresh) : null;
  } catch (e) {
    console.warn('reprice failed', dealt.pool.address, String(e).slice(0, 120));
  }
  return { day: board.day, boardSize: board.entries.length, dealt, now };
}
