const { createOpenBox } = require('../../src/application/open-box');
const { demoDishes } = require('../../src/data/demo-catalog');
const { createWechat } = require('../../src/platform/wechat');
const seriesList = [
  { id: 'rice', name: '搞点饭吃吃', subtitle: '饭类' },
  { id: 'noodles', name: '搞点面吃吃', subtitle: '面类' },
  { id: 'rice-noodles', name: '搞点粉吃吃', subtitle: '粉类' },
  { id: 'drinks', name: '搞点水喝喝', subtitle: '饮品' },
  { id: 'all', name: '搞点啥吃吃', subtitle: '全部随机 · 含饮品' },
];
function createPage(dishes = demoDishes, random = Math.random, api) {
  return {
    data: { seriesList, phase: 'idle', selectedName: '', progress: 0, dish: null, empty: false, imageFailed: false },
    onLoad() {
      this.positionToken = 0;
      this.box = createOpenBox(dishes, random);
      this.platform = createWechat(api || (typeof wx === 'undefined' ? null : wx));
    },
    sync(changes = {}, anchor) {
      const state = this.box.getState();
      const token = anchor ? ++this.positionToken : null;
      const current = () => token === this.positionToken && this.box.getState().phase === state.phase;
      this.setData({ ...changes, phase: state.phase, dish: state.result && state.result.ok ? state.result.dish : null,
        empty: !!(state.result && !state.result.ok) }, anchor ? () => {
        if (current()) this.platform.revealArea(anchor, current);
      } : undefined);
    },
    selectSeries(event) {
      const id = event.currentTarget.dataset.id;
      const selected = seriesList.find(item => item.id === id);
      if (!selected) return;
      this.round = null;
      this.box.selectSeries(id);
      this.sync({ selectedName: selected.name, progress: 0, imageFailed: false }, '#seal-area');
    },
    touchStart(event) {
      if (!event.touches || event.touches.length !== 1) return;
      const round = this.box.begin();
      if (!round) return;
      this.positionToken++;
      this.round = round;
      this.touchId = event.touches[0].identifier;
      this.startX = event.touches[0].clientX;
      this.distance = 0;
      this.platform.feedback('touch');
      this.sync();
    },
    touchMove(event) {
      if (!this.round || !event.touches || event.touches.length !== 1) return;
      const touch = event.touches.find(item => item.identifier === this.touchId);
      if (!touch) return;
      this.distance = Math.max(0, touch.clientX - this.startX);
      this.setData({ progress: Math.min(100, Math.round(this.distance / 120 * 100)) });
      this.platform.feedback('drag');
    },
    touchEnd(event) {
      if (!this.round) return;
      const touch = event.changedTouches && event.changedTouches.find(item => item.identifier === this.touchId);
      if (!touch) return;
      this.distance = Math.max(0, touch.clientX - this.startX);
      const round = this.round;
      this.round = null;
      const completed = this.distance >= 120;
      if (completed) {
        this.box.complete(round);
        this.platform.feedback('open');
      } else { this.box.cancel(round); }
      this.sync({ progress: 0 }, completed ? '#result-actions' : undefined);
    },
    touchCancel(event) {
      if (event && (!event.changedTouches || !event.changedTouches.some(item => item.identifier === this.touchId))) return;
      if (this.round) this.box.cancel(this.round);
      this.round = null;
      this.setData({ progress: 0 });
      this.sync();
    },
    onHide() {
      this.positionToken++;
      if (this.box) this.touchCancel();
    },
    onUnload() { this.onHide(); },
    reset() {
      this.round = null;
      this.box.reset();
      this.sync({ progress: 0, imageFailed: false }, '#seal-area');
    },
    copyName() { if (this.data.dish) this.platform.copyName(this.data.dish.name); },
    imageError() { this.setData({ imageFailed: true }); },
  };
}
if (typeof Page === 'function') Page(createPage());
module.exports = { createPage };
