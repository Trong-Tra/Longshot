// Longshot API. Holds the CoinGecko key; the app never sees it.
//   GET /board                    today's board: every young pool priced against its twins
//   GET /deal?user=ID             the user's personal shot for today (dealt odds + odds right now)
//   GET /practice?user=ID         past days replayed with no lookahead, outcomes included
//   GET /search?q=                pools by address, token address or name
//   GET /pool/:address/odds       price any Solana pool
//   GET /pool/:address/twins      twins for the Twins tab (paths + closest list)
//   GET /market                   majors for the Home list
//   GET /wallet/:address          watch-only wallet: balances (Solana RPC) priced with CoinGecko
//   GET /health
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { cg, callsMade } from '../../pipeline/cg.ts';
import { deal, getBoard } from './board.ts';
import { livePool, searchPools } from './live.ts';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { BAG_SOL, DATA, model, modelBuiltAt, odds, strip } from './model.ts';
import { practice } from './practice.ts';
import { isAddress, wallet } from './wallet.ts';

const app = new Hono();
app.use('*', cors());

app.get('/health', (c) => c.json({ ok: true, twins: model.twins.length, modelBuiltAt, cgCallsThisProcess: callsMade() }));

// walk-forward backtest of the model (pipeline/backtest.ts), no lookahead
const BACKTEST = join(DATA, 'backtest.json');
const backtest = existsSync(BACKTEST) ? JSON.parse(readFileSync(BACKTEST, 'utf8')) : null;
app.get('/backtest', (c) => (backtest ? c.json(backtest) : c.json({ error: 'no backtest yet' }, 404)));

const userOf = (u: string | undefined) => (u && /^[\w-]{4,64}$/.test(u) ? u : 'anon');

app.get('/board', async (c) => c.json(await getBoard()));

app.get('/deal', async (c) => {
  const d = await deal(userOf(c.req.query('user')));
  return d ? c.json(d) : c.json({ error: 'no pools on the board today' }, 503);
});

app.get('/practice', (c) =>
  c.json(practice(userOf(c.req.query('user')), Math.min(60, Number(c.req.query('days') ?? 30)), Number(c.req.query('offset') ?? 0))),
);

app.get('/search', async (c) => c.json(await searchPools(c.req.query('q') ?? '')));

app.get('/pool/:address/odds', async (c) => {
  const o = odds(await livePool(c.req.param('address')), Number(c.req.query('bag') ?? BAG_SOL));
  if (!o) return c.json({ error: 'not enough trading history to fingerprint' }, 422);
  return c.json(strip(o));
});

app.get('/pool/:address/twins', async (c) => {
  const o = odds(await livePool(c.req.param('address')));
  if (!o) return c.json({ error: 'not enough trading history to fingerprint' }, 422);
  const tw = o._price.twins;
  return c.json({
    symbol: o.pool.symbol,
    twinCount: o.twinCount,
    probs: o.probs,
    deadShare: tw.filter((t) => t.outcome.dead).length / tw.length,
    hitShare: tw.filter((t) => t.outcome.hit10x).length / tw.length,
    hits: tw.filter((t) => t.outcome.hit10x).length,
    medianMultiple: [...tw.map((t) => t.outcome.multiple)].sort((a, b) => a - b)[tw.length >> 1],
    // closest 40 plus every twin that hit, so the chart agrees with the hit count
    paths: [...tw.slice(0, 40), ...tw.slice(40).filter((t) => t.outcome.hit10x)].map((t) => ({ multiple: t.outcome.multiple, hit10x: t.outcome.hit10x, path: t.outcome.path })),
    closest: tw.slice(0, 10).map((t) => ({
      name: t.name,
      createdAt: t.createdAt,
      match: t.match,
      multiple: t.outcome.multiple,
      hit10x: t.outcome.hit10x,
      hitDay: t.outcome.hitDay,
      bucket: t.outcome.bucket,
      dead: t.outcome.dead,
      path: t.outcome.path,
    })),
  });
});

app.get('/wallet/:address', async (c) => {
  const address = c.req.param('address');
  if (!isAddress(address)) return c.json({ error: 'not a Solana address' }, 400);
  return c.json(await wallet(address));
});

// majors for Home: ?page=N pages through coins by market cap (20 a page); ?ids=a,b returns just those (pinned)
app.get('/market', async (c) => {
  const ids = (c.req.query('ids') ?? '').split(',').filter((x) => /^[a-z0-9-]{1,64}$/.test(x)).slice(0, 50);
  const page = Math.min(50, Math.max(1, Number(c.req.query('page') ?? 1) || 1));
  const rows = await cg(
    '/coins/markets',
    ids.length
      ? { vs_currency: 'usd', ids: ids.join(','), price_change_percentage: '24h,7d' }
      : { vs_currency: 'usd', order: 'market_cap_desc', per_page: 20, page, price_change_percentage: '24h,7d' },
    { ttlMs: 5 * 60_000 },
  );
  return c.json(
    (rows as any[]).map((r) => ({
      id: r.id,
      symbol: String(r.symbol).toUpperCase(),
      name: r.name,
      image: r.image,
      price: r.current_price,
      change24h: r.price_change_percentage_24h_in_currency,
      change7d: r.price_change_percentage_7d_in_currency,
    })),
  );
});

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: String(err.message ?? err).slice(0, 200) }, 500);
});

const port = Number(process.env.PORT ?? 8788);
serve({ fetch: app.fetch, port });
console.log(`longshot api on :${port}`);
