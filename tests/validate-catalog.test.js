const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateCatalog } = require('../src/data/validate-catalog');

const dish = Object.freeze({
  id: 'rice-example',
  name: '测试菜品',
  series: 'rice',
  category: 'rice',
  priceMin: 10,
  priceMax: 20,
  image: 'assets/dishes/rice-example.jpg',
  description: '校验示例',
  cuisine: '测试标签',
  enabled: true,
});

test('accepts complete records and checks local images when provided', () => {
  assert.deepEqual(validateCatalog([dish], (path) => path === dish.image), []);
  assert.deepEqual(validateCatalog([dish], () => false).map((error) => error.field), ['image']);
});

test('reports duplicates, malformed fields, invalid ranges and remote images', () => {
  const invalid = {
    ...dish, name: ' ', series: 'all', enabled: 'false',
    priceMin: 30, priceMax: 20, image: 'https://example.com/dish.jpg',
  };
  const errors = validateCatalog([dish, invalid]);
  assert.deepEqual(errors.map((error) => error.field), [
    'id', 'name', 'series/category', 'enabled', 'priceMax', 'image',
  ]);
  assert.ok(errors.every((error) => error.index === 1 && error.id === dish.id));
});

test('handles malformed catalogs, sparse arrays and nonfinite prices', () => {
  assert.equal(validateCatalog(null)[0].field, 'catalog');
  assert.equal(validateCatalog(Array(1))[0].field, 'dish');
  const invalid = { ...dish, priceMin: -1, priceMax: Infinity, image: '../private.jpg' };
  assert.deepEqual(validateCatalog([invalid]).map((error) => error.field), [
    'priceMin', 'priceMax', 'image',
  ]);
});
