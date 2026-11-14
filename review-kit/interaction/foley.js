(function (host) {
  'use strict';

  const sampleRate = 24000;
  const names = ['touch', 'rub', 'tear', 'peel', 'slide', 'reveal', 'reset'];

  // Original procedural Foley. Band-shaped noise and grains model contact,
  // film and cardstock; no recordings, instrument tones or third-party assets.
  function renderFoley(name) {
    const duration = { touch: .17, rub: .68, tear: .22, peel: .36, slide: .29, reveal: .19, reset: .24 }[name];
    if (!duration) throw new RangeError('Unknown Foley clip');
    const output = new Float32Array(Math.round(sampleRate * duration));
    let seed = 1709 + names.indexOf(name) * 2098;
    let low = 0;
    let mid = 0;
    let fast = 0;
    const bump = (t, onset, life) => {
      const x = (t - onset) / life;
      return x < 0 || x >= 1 ? 0 : Math.min(1, x * 19) * Math.pow(1 - x, 2.4);
    };
    const crinkles = name === 'peel' ? [[.018, .041, .54], [.062, .05, .85],
      [.092, .023, .65], [.131, .075, 1], [.159, .037, .67], [.206, .06, .54], [.259, .075, .3]] :
      [[.026, .073, 1], [.083, .061, .62], [.136, .075, .37]];
    for (let i = 0; i < output.length; i++) {
      const t = i / sampleRate;
      const phase = t / duration;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const white = seed / 2147483648 - 1;
      low += .027 * (white - low);
      mid += .15 * (white - mid);
      fast += .48 * (white - fast);
      const paper = fast - mid;
      const grit = white - fast;
      const soft = mid - low;
      const film = .65 * paper + .24 * grit + .58 * soft;
      let v = 0;
      if (name === 'rub') {
        const grain = Math.max(0, 1 + .24 * Math.sin(phase * Math.PI * 10) +
          .13 * Math.cos(phase * Math.PI * 34));
        v = grain * (.24 * film + .24 * soft);
      } else if (name === 'tear' || name === 'peel') {
        const waves = crinkles.reduce((sum, [offset, life, gain]) => sum + bump(t, offset, life) * gain, 0);
        v = waves * (.65 * film + .24 * grit) + bump(t, .02, .31) * .15 * soft;
        if (name === 'tear') v *= .58;
      } else if (name === 'touch') {
        v = bump(t, .009, .125) * (.52 * soft + .8 * low + .12 * film) +
          bump(t, .04, .068) * .12 * grit;
      } else if (name === 'slide') {
        v = (Math.sin(Math.PI * phase) ** 1.65) * (.30 * soft + .15 * film) +
          bump(t, .22, .06) * (.22 * soft + .13 * paper);
      } else if (name === 'reveal') {
        v = bump(t, .016, .151) * (.5 * low + .22 * soft) +
          bump(t, .049, .09) * .10 * film;
      } else {
        v = crinkles.reduce((sum, [offset, life, gain]) => sum + bump(t, offset, life) * gain, 0) *
          (.31 * soft + .20 * film + .19 * low);
      }
      const ramp = Math.min(1, i / 100, (output.length - 1 - i) / 100);
      output[i] = Math.tanh(v * 1.65) * ramp;
    }
    return output;
  }

  function createFoley() {
    let context;
    let level;
    let muted = true;
    let materials;
    let oneShot;
    let friction;
    let frictionGain;
    let rubIntensity = 0;

    function audio() {
      if (context) return context;
      const Audio = host.AudioContext || host.webkitAudioContext;
      if (!Audio) return null;
      context = new Audio();
      level = context.createGain();
      level.gain.value = .65;
      level.connect(context.destination);
      materials = new Map();
      return context;
    }

    function halt(source) {
      if (!source) return;
      try { source.stop(); } catch (_) {}
      try { source.disconnect(); } catch (_) {}
    }

    function stopRub() {
      halt(friction);
      friction = null;
      if (frictionGain) try { frictionGain.disconnect(); } catch (_) {}
      frictionGain = null;
    }

    function stop() {
      rubIntensity = 0;
      halt(oneShot);
      oneShot = null;
      stopRub();
    }

    function start(name, loop = false) {
      const source = context.createBufferSource();
      if (!materials.has(name)) {
        const samples = renderFoley(name);
        const buffer = context.createBuffer(1, samples.length, sampleRate);
        buffer.getChannelData(0).set(samples);
        materials.set(name, buffer);
      }
      source.buffer = materials.get(name);
      source.loop = loop;
      return source;
    }

    function whenReady(action) {
      if (muted || host.document?.hidden) return;
      try {
        const active = audio();
        if (!active) return;
        if (active.state === 'running') { action(); return; }
        active.resume().catch(() => {});
        // Do not replay sounds made before the audio context became available.
      } catch (_) { /* Silent fallback. */ }
    }

    function play(name) {
      if (muted || !names.includes(name) || name === 'rub') return;
      if (name !== 'touch' && name !== 'tear') { rubIntensity = 0; stopRub(); }
      whenReady(() => {
        halt(oneShot);
        const source = start(name);
        oneShot = source;
        source.connect(level);
        source.onended = () => {
          try { source.disconnect(); } catch (_) {}
          if (oneShot === source) oneShot = null;
        };
        source.start();
      });
    }

    function rub(active, intensity = .45) {
      if (!active) { rubIntensity = 0; stopRub(); return; }
      if (muted || !Number.isFinite(intensity)) return;
      rubIntensity = Math.max(0, Math.min(1, intensity));
      if (!rubIntensity) { stopRub(); return; }
      whenReady(() => {
        if (!friction) {
          friction = start('rub', true);
          frictionGain = context.createGain();
          frictionGain.gain.value = 0;
          friction.connect(frictionGain);
          frictionGain.connect(level);
          friction.start();
        }
        frictionGain.gain.setTargetAtTime(rubIntensity * .65, context.currentTime, .017);
        friction.playbackRate.setTargetAtTime(.83 + rubIntensity * .31, context.currentTime, .022);
      });
    }

    function setMuted(value) {
      muted = Boolean(value);
      if (muted) stop();
      else whenReady(() => {});
    }

    host.document?.addEventListener('visibilitychange', () => {
      if (host.document.hidden) stop();
    });
    host.addEventListener?.('pagehide', stop);
    return { play, rub, setMuted, stop };
  }

  if (typeof module === 'object' && module.exports) module.exports = { createFoley, renderFoley, sampleRate, names };
  else host.packFoley = createFoley();
})(typeof window === 'object' ? window : globalThis);
