// Longshot API. Holds the CoinGecko key; the app never sees it.
//   GET /today                 today's shot (stable for the UTC day)
//   GET /pool/:address/odds    price any Solana pool
//   GET /pool/:address/twins   twins for the Twins tab (paths + closest list)
//   GET /market                majors for the Home list
//   GET /health
import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cg, callsMade } from '../../pipeline/cg.ts';
import { buildModel, price, type Twin } from './odds.ts';
import { livePool, shotCandidates, type LivePool } from './live.ts';

const DATA = join(import.meta.dirname, '..', '..', 'data');
const twinsFile = JSON.parse(readFileSync(join(DATA, 'twins.json'), 'utf8'));
// Same universe as today's candidates: no raydium-clmm (mostly spoofed copycat pools).
const model = buildModel((twinsFile.twins as Twin[]).filter((t) => t.dex !== 'raydium-clmm'));
console.log(`loaded ${model.twins.length} twins (built ${twinsFile.builtAt})`);

const BAG_SOL = 25; // demo bag until the wallet is connected; the app can pass ?bag=

function odds(pool: LivePool, bagSol = BAG_SOL) {
  if (!pool.fingerprint) return null;
  const p = price(model, pool.fingerprint.features);
  return {
    pool: { ...pool, fingerprint: undefined },
    fairOdds: p.fairOdds,
    pTenX: p.pTenX,
    probs: p.probs,
    baseRates: p.baseRates,
    twinCount: p.twinCount,
    medianMultiple: p.medianMultiple,
    stake: { fraction: p.stakeFraction, sol: +(p.stakeFraction * bagSol).toFixed(3), bagSol },
    calibratedForAge: pool.ageDays >= 2 && pool.ageDays <= 5,
    _price: p,
  };
}

const strip = <T extends { _price?: unknown }>(o: T) => ({ ...o, _price: undefined });

const app = new Hono();
app.use('*', cors());

app.get('/health', (c) => c.json({ ok: true, twins: model.twins.length, cgCallsThisProcess: callsMade() }));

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
    paths: tw.slice(0, 30).map((t) => ({ multiple: t.outcome.multiple, path: t.outcome.path })),
    closest: tw.slice(0, 10).map((t) => ({
      name: t.name,
      createdAt: t.createdAt,
      match: t.match,
      multiple: t.outcome.multiple,
      bucket: t.outcome.bucket,
      dead: t.outcome.dead,
    })),
  });
});

// One shot per UTC day, persisted so every user sees the same pick and it costs ~20 calls/day.
app.get('/today', async (c) => {
  const day = new Date().toISOString().slice(0, 10);
  const dir = join(DATA, 'today');
  const file = join(dir, `${day}.json`);
  if (existsSync(file)) {
    const cached = JSON.parse(readFileSync(file, 'utf8'));
    if (cached.modelBuiltAt === twinsFile.builtAt) return c.json(cached); // re-pick if the twins table was rebuilt
  }

  const priced = [];
  for (const address of (await shotCandidates()).slice(0, 12)) {
    try {
      const o = odds(await livePool(address));
      if (o) priced.push(o);
    } catch (e) {
      console.warn('candidate failed', address, String(e).slice(0, 120));
    }
  }
  if (!priced.length) return c.json({ error: 'no candidates today' }, 503);
  // A "longshot worth a look": positive capped-Kelly stake first, then the best 10x probability.
  priced.sort((a, b) => Number(b.stake.fraction > 0) - Number(a.stake.fraction > 0) || b.pTenX - a.pTenX);
  const result = {
    day,
    modelBuiltAt: twinsFile.builtAt,
    shot: strip(priced[0]),
    alsoPriced: priced.slice(1).map((o) => ({ address: o.pool.address, symbol: o.pool.symbol, fairOdds: o.fairOdds })),
  };
  mkdirSync(dir, { recursive: true });
  writeFileSync(file, JSON.stringify(result));
  return c.json(result);
});

app.get('/market', async (c) => {
  const rows = await cg(
    '/coins/markets',
    { vs_currency: 'usd', ids: 'bitcoin,ethereum,solana,tether', price_change_percentage: '24h,7d' },
    { ttlMs: 5 * 60_000 },
  );
  return c.json(
    rows.map((r: any) => ({
      id: r.id,
      symbol: r.symbol.toUpperCase(),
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
