function createWechat(api, now = Date.now) {
  let lastDrag = -Infinity;
  function toast(title) {
    try { if (api && api.showToast) api.showToast({ title, icon: 'none' }); } catch (_) {}
  }
  function feedback(kind) {
    if (kind === 'drag') {
      const time = now();
      if (time - lastDrag < 150) return;
      lastDrag = time;
    }
    try {
      if (api && api.vibrateShort) api.vibrateShort({ type: kind === 'open' ? 'heavy' : 'light', fail() {} });
    } catch (_) { /* 能力缺失不影响拆封。 */ }
  }
  function copyName(name) {
    try {
      if (!api || !api.setClipboardData) { toast('当前环境无法复制'); return; }
      api.setClipboardData({ data: name, success() { toast('已复制菜名'); }, fail() { toast('复制失败，请重试'); } });
    } catch (_) { toast('复制失败，请重试'); }
  }
  function revealArea(selector, current) {
    try {
      if (!api || !api.createSelectorQuery || !api.pageScrollTo) return;
      const info = api.getWindowInfo ? api.getWindowInfo() :
        api.getSystemInfoSync && api.getSystemInfoSync();
      if (!info || !Number.isFinite(info.windowHeight) || info.windowHeight <= 0) return;

      const query = api.createSelectorQuery();
      query.select(selector).boundingClientRect();
      query.selectViewport().scrollOffset();
      query.exec(results => {
        if (!current() || !results) return;
        const [area, viewport] = results;
        if (!area || !viewport || ![area.top, area.bottom, viewport.scrollTop].every(Number.isFinite)) return;
        if (area.top >= 0 && area.bottom <= info.windowHeight) return;
        try {
          api.pageScrollTo({ scrollTop: Math.max(0, viewport.scrollTop + area.top), duration: 0, fail() {} });
        } catch (_) { /* 页面仍可手动滚动。 */ }
      });
    } catch (_) { /* 不支持自动定位时仍可手动滚动。 */ }
  }
  return { feedback, copyName, revealArea };
}
module.exports = { createWechat };
