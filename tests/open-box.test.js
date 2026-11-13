const { test } = require('node:test');
const assert = require('node:assert/strict');
const { SERIES } = require('../src/core/draw');
const { createOpenBox } = require('../src/application/open-box');

const dish = Object.freeze({ id: 'rice-1', series: SERIES.RICE, enabled: true });

function setup() {
  let draws = 0;
  const box = createOpenBox([dish], () => {
    draws += 1;
    return 0;
  });
  return { box, draws: () => draws };
}

test('only completing the active opening draws a dish', () => {
  const { box, draws } = setup();
  assert.equal(box.getState().phase, 'idle');
  assert.equal(box.begin(), null);
  assert.equal(box.complete(null), null);

  box.selectSeries(SERIES.RICE);
  const round = box.begin();
  assert.equal(box.getState().phase, 'opening');
  assert.equal(box.begin(), null);
  assert.equal(draws(), 0);
  const result = box.complete(round);
  assert.deepEqual(result, { ok: true, dish, series: SERIES.RICE });
  assert.deepEqual(box.getState(), { phase: 'revealed', series: SERIES.RICE, result });
  assert.equal(box.complete(round), null);
  assert.equal(box.begin(), null);
  assert.equal(draws(), 1);
});

test('reset permits another draw and rejects callbacks from the previous round', () => {
  const { box, draws } = setup();
  box.selectSeries(SERIES.ALL);
  const first = box.begin();
  box.complete(first);

  box.reset();
  assert.deepEqual(box.getState(), { phase: 'ready', series: SERIES.ALL, result: null });
  const second = box.begin();
  assert.notEqual(first, second);
  assert.equal(box.complete(first), null);
  assert.equal(box.cancel(first), false);
  assert.equal(box.complete(second).dish, dish);
  assert.equal(draws(), 2);
});

test('cancel, reset during opening, and changing series invalidate active rounds', () => {
  const { box, draws } = setup();
  box.selectSeries(SERIES.RICE);
  const cancelled = box.begin();
  assert.equal(box.cancel(cancelled), true);
  assert.equal(box.complete(cancelled), null);
  const reset = box.begin();
  box.reset();
  assert.equal(box.complete(reset), null);
  const switched = box.begin();
  box.selectSeries(SERIES.DRINKS);
  assert.equal(box.complete(switched), null);
  assert.equal(draws(), 0);
});

test('an empty result is presented once and can be reset', () => {
  const { box, draws } = setup();
  box.selectSeries(SERIES.DRINKS);
  const round = box.begin();
  assert.deepEqual(box.complete(round), { ok: false, reason: 'empty-pool' });
  assert.equal(box.getState().phase, 'revealed');
  assert.equal(box.complete(round), null);
  assert.equal(draws(), 0);
  box.reset();
  assert.equal(box.getState().phase, 'ready');
});
