import { test } from 'node:test';
import assert from 'node:assert/strict';
import { americanOdds, buildModel, kellyFraction, price, type Twin } from './odds.ts';
import { bucketOf, FEATURES } from '../../pipeline/features.ts';

test('american odds match the sportsbook convention', () => {
  assert.equal(americanOdds(0.04), 2400);
  assert.equal(americanOdds(0.5), 100);
  assert.equal(americanOdds(0.6), -150);
});

test('kelly is zero for a losing bet and capped at 1% for a great one', () => {
  assert.equal(kellyFraction([0.5, 0.5, 1, 0.9]), 0);
  assert.equal(kellyFraction([20, 20, 0.5, 1]), 0.01);
  const f = kellyFraction([...Array(96).fill(0.9), 12, 12, 12, 12]);
  assert.ok(f > 0 && f <= 0.01, `got ${f}`);
});

function twin(x: number, multiple: number): Twin {
  const features = Object.fromEntries(FEATURES.map((f, i) => [f, x + i * 0.01])) as Twin['features'];
  return {
    address: `p${x}`, name: `T${x}`, dex: 'pumpswap', createdAt: '2026-09-01T00:00:00Z', features,
    outcome: {
      multiple, peakMultiple: multiple, hit10x: multiple >= 10, hitDay: multiple >= 10 ? 10 : null,
      realized: Math.min(multiple, 10), bucket: bucketOf(multiple), dead: false, path: [1, multiple],
    },
  };
}

test('nearest twins drive the odds; base rates shrink small samples', () => {
  // 100 twins: low-x region all rug, high-x region all 10x
  const twins = Array.from({ length: 100 }, (_, i) => twin(i, i >= 90 ? 15 : 0.05));
  const model = buildModel(twins);
  assert.equal(model.baseRates['10x+'], 0.1);

  const hot = price(model, twins[95].features, { k: 10, prior: 5 });
  const cold = price(model, twins[5].features, { k: 10, prior: 5 });
  assert.ok(hot.pTenX > 0.5, `hot ${hot.pTenX}`);
  assert.ok(cold.pTenX < 0.1, `cold ${cold.pTenX}`);
  assert.ok(cold.pTenX > 0, 'prior keeps it above zero');
  assert.ok(Math.abs(Object.values(hot.probs).reduce((a, b) => a + b) - 1) < 1e-9);
  assert.equal(hot.twins[0].address, 'p95');
});
