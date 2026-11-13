const SERIES = Object.freeze({
  RICE: 'rice',
  NOODLES: 'noodles',
  RICE_NOODLES: 'rice-noodles',
  DRINKS: 'drinks',
  ALL: 'all',
});

function getCandidates(dishes, series) {
  if (!Object.values(SERIES).includes(series)) {
    throw new RangeError('Unknown dish series');
  }

  return dishes.filter(
    (dish) => dish.enabled === true && (series === SERIES.ALL || dish.series === series),
  );
}

function drawDish(dishes, series, random = Math.random) {
  const candidates = getCandidates(dishes, series);
  if (candidates.length === 0) {
    return { ok: false, reason: 'empty-pool' };
  }

  const sample = random();
  if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
    throw new RangeError('Random source must return a number in [0, 1)');
  }

  const index = Math.floor(sample * candidates.length);
  return { ok: true, dish: candidates[index], series };
}

module.exports = { SERIES, getCandidates, drawDish };
