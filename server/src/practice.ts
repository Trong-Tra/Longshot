// Practice mode: replay past days on history with no lookahead.
// For a past day D, the board is every twin whose day-3 entry fell on D, priced by a model trained only on
// twins whose 30-day outcome was already known on D (created before D - 33 days).
import { FEATURES } from '../../pipeline/features.ts';
import { buildModel, price, type Twin } from './odds.ts';
import { hash, twins, utcDay } from './model.ts';

const DAY = 86_400_000;
const MIN_TRAIN = 800;

type PracticeEntry = {
  address: string;
  symbol: string;
  createdAt: string;
  fairOdds: number;
  pTenX: number;
  probs: Record<string, number>;
  stakeFraction: number;
  twinCount: number;
  baseRate: number;
  outcome: Twin['outcome'];
};

const boards = new Map<string, PracticeEntry[]>();

function boardFor(day: string): PracticeEntry[] {
  const cached = boards.get(day);
  if (cached) return cached;
  const D = Date.parse(`${day}T00:00:00Z`);
  const train = twins.filter((t) => Date.parse(t.createdAt) < D - 33 * DAY);
  const entrants = twins.filter((t) => {
    const entry = Date.parse(t.createdAt) + 3 * DAY;
    return entry >= D && entry < D + DAY;
  });
  let out: PracticeEntry[] = [];
  if (train.length >= MIN_TRAIN && entrants.length) {
    const model = buildModel(train);
    out = entrants
      .filter((t) => FEATURES.every((f) => Number.isFinite(t.features[f])))
      .map((t) => {
        const p = price(model, t.features);
        return {
          address: t.address,
          symbol: t.name,
          createdAt: t.createdAt,
          fairOdds: p.fairOdds,
          pTenX: p.pTenX,
          probs: p.probs,
          stakeFraction: p.stakeFraction,
          twinCount: p.twinCount,
          baseRate: model.baseRates['10x+'],
          outcome: t.outcome,
        };
      });
  }
  boards.set(day, out);
  return out;
}

/** The user's dealt shot for each of `days` past days, newest first, ending 31 days ago. */
export function practice(user: string, days = 30, offset = 0) {
  const today = Date.parse(`${utcDay()}T00:00:00Z`);
  const out = [];
  for (let k = 31 + offset; out.length < days && k < 31 + offset + days * 3; k++) {
    const day = utcDay(new Date(today - k * DAY));
    const board = boardFor(day);
    if (!board.length) continue;
    const shot = board[hash(`${user}:practice:${day}`) % board.length];
    out.push({ id: `practice:${day}:${shot.address}`, day, boardSize: board.length, ...shot });
  }
  return out;
}
