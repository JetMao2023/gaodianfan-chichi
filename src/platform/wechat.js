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
  return { feedback, copyName };
}
module.exports = { createWechat };
