const { test } = require('node:test');
const assert = require('node:assert/strict');
const { SERIES, getCandidates, drawDish } = require('../src/core/draw');

const dishes = Object.freeze([
  Object.freeze({ id: 'rice-1', series: SERIES.RICE, enabled: true }),
  Object.freeze({ id: 'noodles-1', series: SERIES.NOODLES, enabled: true }),
  Object.freeze({ id: 'rice-noodles-1', series: SERIES.RICE_NOODLES, enabled: true }),
  Object.freeze({ id: 'drink-1', series: SERIES.DRINKS, enabled: true }),
  Object.freeze({ id: 'rice-disabled', series: SERIES.RICE, enabled: false }),
]);

test('each series selects its enabled dishes, and all includes drinks', () => {
  for (const dish of dishes.slice(0, 4)) {
    assert.deepEqual(getCandidates(dishes, dish.series), [dish]);
  }
  assert.deepEqual(getCandidates(dishes, SERIES.ALL), dishes.slice(0, 4));
});

test('equal-width random intervals map to different candidates', () => {
  const candidates = getCandidates(dishes, SERIES.ALL);
  for (const [index, dish] of candidates.entries()) {
    const start = index / candidates.length;
    const midpoint = (index + 0.5) / candidates.length;
    for (const sample of [start, midpoint]) {
      assert.deepEqual(drawDish(dishes, SERIES.ALL, () => sample), {
        ok: true, dish, series: SERIES.ALL,
      });
    }
  }
  assert.equal(drawDish(dishes, SERIES.ALL, () => 1 - Number.EPSILON / 2).dish, candidates.at(-1));
});

test('draws allow repetition and do not depend on the preceding result', () => {
  const samples = [0.1, 0.1, 0.9, 0.1];
  let calls = 0;
  const random = () => samples[calls++];
  const results = samples.map(() => drawDish(dishes, SERIES.ALL, random).dish.id);
  assert.deepEqual(results, ['rice-1', 'rice-1', 'drink-1', 'rice-1']);
  assert.equal(calls, samples.length);
});

test('an empty pool returns a result without calling the random source', () => {
  const unexpectedRandom = () => assert.fail('unexpected random call');
  const expected = { ok: false, reason: 'empty-pool' };
  assert.deepEqual(drawDish([], SERIES.RICE, unexpectedRandom), expected);
  assert.deepEqual(drawDish([dishes[4]], SERIES.ALL, unexpectedRandom), expected);
  assert.deepEqual(drawDish([dishes[0]], SERIES.DRINKS, unexpectedRandom), expected);
});

test('a single candidate is returned at either end of the random range', () => {
  for (const sample of [0, 1 - Number.EPSILON / 2]) {
    assert.equal(drawDish(dishes, SERIES.RICE, () => sample).dish, dishes[0]);
  }
});

test('unknown series and invalid injected samples fail explicitly', () => {
  assert.throws(() => getCandidates(dishes, 'unknown'), RangeError);
  for (const sample of [-0.1, 1, NaN, Infinity, '0.5']) {
    assert.throws(() => drawDish(dishes, SERIES.ALL, () => sample), RangeError);
  }
});
