const { SERIES } = require('../core/draw');

const concreteSeries = [SERIES.RICE, SERIES.NOODLES, SERIES.RICE_NOODLES, SERIES.DRINKS];
const imagePath = /^assets\/dishes\/(?:[a-z0-9]+-)*[a-z0-9]+\.(?:jpg|jpeg|webp)$/;

function validateCatalog(dishes, imageExists) {
  if (!Array.isArray(dishes)) {
    return [{ field: 'catalog', message: 'Expected an array' }];
  }

  const errors = [];
  const ids = new Set();
  for (const [index, dish] of dishes.entries()) {
    const report = (field, message) => errors.push({ index, id: dish?.id, field, message });
    if (!dish || typeof dish !== 'object' || Array.isArray(dish)) {
      report('dish', 'Expected a dish record');
      continue;
    }

    if (typeof dish.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(dish.id)) {
      report('id', 'Expected a stable lowercase identifier');
    } else if (ids.has(dish.id)) {
      report('id', 'Duplicate identifier');
    } else {
      ids.add(dish.id);
    }

    for (const field of ['name', 'description', 'cuisine']) {
      if (typeof dish[field] !== 'string' || !dish[field].trim()) {
        report(field, 'Required text');
      }
    }
    if (!concreteSeries.includes(dish.series) || dish.category !== dish.series) {
      report('series/category', 'Expected a matching concrete series and category');
    }
    if (typeof dish.enabled !== 'boolean') {
      report('enabled', 'Expected a boolean');
    }

    const { priceMin, priceMax } = dish;
    if (!Number.isFinite(priceMin) || priceMin < 0) {
      report('priceMin', 'Expected a finite nonnegative number');
    }
    if (!Number.isFinite(priceMax) || priceMax < 0) {
      report('priceMax', 'Expected a finite nonnegative number');
    } else if (Number.isFinite(priceMin) && priceMax < priceMin) {
      report('priceMax', 'Must be greater than or equal to priceMin');
    }

    if (typeof dish.image !== 'string' || !imagePath.test(dish.image)) {
      report('image', 'Expected a local dish image path');
    } else if (imageExists && !imageExists(dish.image)) {
      report('image', 'Local image missing or unreadable');
    }
  }
  return errors;
}

module.exports = { validateCatalog };
