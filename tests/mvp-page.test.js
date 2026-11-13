const test = require('node:test');
const assert = require('node:assert/strict');
const { createPage } = require('../pages/index/index');
const { createWechat } = require('../src/platform/wechat');
const { demoDishes } = require('../src/data/demo-catalog');
const { getCandidates, SERIES } = require('../src/core/draw');
function page(dishes = demoDishes, api = {}) {
  let draws = 0;
  const instance = createPage(dishes, () => { draws++; return 0; }, api);
  instance.data = { ...instance.data };
  instance.setData = function (patch) { Object.assign(this.data, patch); };
  instance.onLoad();
  instance.draws = () => draws;
  return instance;
}
const select = (p, id = 'rice') => p.selectSeries({ currentTarget: { dataset: { id } } });
const start = (p, identifier = 1) => p.touchStart({ touches: [{ clientX: 10, identifier }] });
const end = (p, x = 150, identifier = 1) => p.touchEnd({ changedTouches: [{ clientX: x, identifier }] });
test('page gesture cancel, short drag, selection and hide invalidate incomplete rounds', () => {
  const p = page(); select(p); start(p); end(p, 50);
  assert.equal(p.draws(), 0); assert.equal(p.data.phase, 'ready');
  start(p); p.touchCancel(); end(p); assert.equal(p.draws(), 0);
  start(p); select(p, 'drinks'); end(p); assert.equal(p.draws(), 0);
  start(p); p.onHide(); end(p); assert.equal(p.draws(), 0);
});
test('page completes once, copies exact name, resets and survives missing vibration', () => {
  const copied = [];
  const p = page(demoDishes, { setClipboardData: o => { copied.push(o.data); o.success(); } });
  select(p); start(p); end(p); end(p);
  assert.equal(p.draws(), 1); assert.equal(p.data.phase, 'revealed');
  p.copyName(); assert.deepEqual(copied, ['蛋炒饭']);
  const name = p.data.dish.name;
  p.imageError(); assert.equal(p.data.dish.name, name); assert.equal(p.draws(), 1);
  p.reset(); start(p); end(p);
  assert.equal(p.draws(), 2); assert.equal(p.data.dish.name, name);
});
test('empty pool is recoverable without a random draw', () => {
  const p = page([]); select(p); start(p); end(p);
  assert.equal(p.data.empty, true); assert.equal(p.data.dish, null); assert.equal(p.draws(), 0);
  p.reset(); assert.equal(p.data.phase, 'ready');
});
test('clipboard failure is visible and vibration failures are harmless and throttled', () => {
  const messages = []; let time = 0; let vibrations = 0;
  const adapter = createWechat({
    showToast: o => messages.push(o.title),
    setClipboardData: o => o.fail(),
    vibrateShort: () => { vibrations++; throw new Error('unsupported'); },
  }, () => time);
  adapter.copyName('无糖豆浆'); assert.deepEqual(messages, ['复制失败，请重试']);
  adapter.feedback('drag'); adapter.feedback('drag'); time = 150; adapter.feedback('drag');
  assert.equal(vibrations, 2);
  assert.doesNotThrow(() => createWechat({}).feedback('open'));
});
test('demo catalog is explicitly incomplete and covers all five pools without duplicate IDs', () => {
  assert.equal(demoDishes.length, 12); assert.equal(new Set(demoDishes.map(d => d.id)).size, 12);
  for (const series of Object.values(SERIES)) {
    assert.equal(getCandidates(demoDishes, series).length, series === SERIES.ALL ? 12 : 3);
  }
  assert.ok(demoDishes.every(d => d.demo && d.priceMin === null && d.priceMax === null && d.image === ''));
});

test('late old and secondary touch events cannot complete or cancel a new gesture', () => {
  const p = page(); select(p); start(p, 1); p.touchCancel();
  start(p, 2); end(p, 200, 1);
  p.touchMove({ touches: [{ clientX: 200, identifier: 1 }] });
  p.touchCancel({ changedTouches: [{ identifier: 1 }] });
  assert.equal(p.draws(), 0); assert.equal(p.data.phase, 'opening');
  assert.equal(p.data.progress, 0);
  end(p, 200, 2); assert.equal(p.draws(), 1);
  p.reset(); start(p, 3); select(p, 'drinks'); start(p, 4); end(p, 200, 3);
  assert.equal(p.draws(), 1); assert.equal(p.data.phase, 'opening');
  end(p, 200, 4); assert.equal(p.draws(), 2); assert.equal(p.data.dish.series, 'drinks');
});


test('positioning waits for rendering and ignores old transitions and in-progress gestures', () => {
  const renders = [];
  const measurements = [];
  const scrolls = [];
  const p = page(demoDishes, {
    getWindowInfo: () => ({ windowHeight: 600 }),
    pageScrollTo: ({ scrollTop, duration }) => scrolls.push({ scrollTop, duration }),
    createSelectorQuery() {
      let anchor;
      return {
        select(selector) { anchor = selector; return { boundingClientRect() {} }; },
        selectViewport: () => ({ scrollOffset() {} }),
        exec(callback) { measurements.push({ anchor, callback }); },
      };
    },
  });
  p.setData = function (patch, callback) {
    Object.assign(this.data, patch);
    if (callback) renders.push(callback);
  };
  const offscreen = [{ top: 640, bottom: 790 }, { scrollTop: 20 }];
  const visible = [{ top: 80, bottom: 230 }, { scrollTop: 20 }];

  select(p, 'rice');
  select(p, 'drinks');
  assert.equal(measurements.length, 0);
  renders.shift()();
  assert.equal(measurements.length, 0);
  renders.shift()();
  const seal = measurements.shift();
  assert.equal(seal.anchor, '#seal-area');
  start(p);
  seal.callback(offscreen);
  assert.deepEqual(scrolls, []);
  end(p, 50);
  assert.equal(renders.length, 0);

  start(p, 2);
  end(p, 150, 2);
  end(p, 150, 2);
  assert.equal(renders.length, 1);
  renders.shift()();
  const result = measurements.shift();
  assert.equal(result.anchor, '#result-actions');
  result.callback(offscreen);
  p.copyName();
  p.imageError();
  assert.equal(renders.length, 0);
  assert.deepEqual(scrolls, [{ scrollTop: 660, duration: 0 }]);

  p.reset();
  renders.shift()();
  assert.equal(measurements[0].anchor, '#seal-area');
  measurements.shift().callback(visible);
  assert.equal(scrolls.length, 1);
  select(p);
  renders.shift()();
  p.onHide();
  measurements.shift().callback(offscreen);
  assert.equal(scrolls.length, 1);
});
