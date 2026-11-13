const { SERIES, drawDish } = require('../core/draw');

function createOpenBox(dishes, random = Math.random) {
  let state = { phase: 'idle', series: null, result: null };
  let activeRound = null;

  function getState() {
    return { ...state, result: state.result && { ...state.result } };
  }

  function selectSeries(series) {
    if (!Object.values(SERIES).includes(series)) {
      throw new RangeError('Unknown dish series');
    }
    activeRound = null;
    state = { phase: 'ready', series, result: null };
  }

  function begin() {
    if (state.phase !== 'ready') return null;
    activeRound = Symbol('open-box round');
    state.phase = 'opening';
    return activeRound;
  }

  function cancel(round) {
    if (state.phase !== 'opening' || round !== activeRound) return false;
    activeRound = null;
    state.phase = 'ready';
    return true;
  }

  function complete(round) {
    if (state.phase !== 'opening' || round !== activeRound) return null;

    const series = state.series;
    cancel(round);
    const result = drawDish(dishes, series, random);
    state = { phase: 'revealed', series, result };
    return { ...result };
  }

  function reset() {
    activeRound = null;
    state = { phase: state.series === null ? 'idle' : 'ready', series: state.series, result: null };
  }

  return { getState, selectSeries, begin, cancel, complete, reset };
}

module.exports = { createOpenBox };
