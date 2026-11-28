// Small sound effects made with the Web Audio API, so there are no audio files to load.
const Sound = (() => {
  const KEY = 'battleman.muted';
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem(KEY) === '1'; } catch (e) { /* storage blocked */ }

  // Browsers only allow audio after a key press or tap, so main.js calls this then.
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.45;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, dur, { type = 'square', vol = 0.2, to = null, delay = 0 } = {}) {
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  function noise(dur, { vol = 0.2, freq = 2000, delay = 0 } = {}) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + delay;
    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'lowpass';
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t);
    s.stop(t + dur);
  }

  const notes = (list, opts) => list.forEach((f, i) => tone(f, opts.dur, { ...opts, delay: i * opts.gap }));

  const SFX = {
    swing: () => noise(0.08, { vol: 0.25, freq: 2600 }),
    smash: () => { noise(0.15, { vol: 0.35, freq: 900 }); tone(120, 0.15, { vol: 0.12, to: 60 }); },
    fire: () => tone(720, 0.07, { type: 'sawtooth', vol: 0.06, to: 300 }),
    bow: () => tone(480, 0.08, { type: 'triangle', vol: 0.2, to: 900 }),
    enemyShot: () => tone(400, 0.08, { type: 'triangle', vol: 0.08, to: 250 }),
    hit: () => tone(260, 0.07, { vol: 0.1, to: 130 }),
    kill: () => { noise(0.12, { vol: 0.2, freq: 1500 }); tone(520, 0.1, { vol: 0.08, to: 1040 }); },
    hurt: () => tone(180, 0.25, { type: 'sawtooth', vol: 0.2, to: 70 }),
    block: () => tone(900, 0.1, { type: 'triangle', vol: 0.25, to: 600 }),
    armorBreak: () => { noise(0.25, { vol: 0.3, freq: 3000 }); tone(600, 0.25, { vol: 0.1, to: 150 }); },
    pickup: () => { tone(660, 0.08, { vol: 0.14 }); tone(990, 0.12, { vol: 0.14, delay: 0.08 }); },
    heal: () => notes([523, 659, 784], { type: 'triangle', vol: 0.2, dur: 0.12, gap: 0.07 }),
    select: () => tone(520, 0.05, { vol: 0.08 }),
    pause: () => { tone(440, 0.07, { vol: 0.12 }); tone(330, 0.1, { vol: 0.12, delay: 0.08 }); },
    start: () => notes([392, 523, 659, 784], { vol: 0.12, dur: 0.1, gap: 0.08 }),
    wave: () => { tone(392, 0.1, { vol: 0.12 }); tone(587, 0.15, { vol: 0.12, delay: 0.1 }); },
    clear: () => notes([523, 784, 1046], { type: 'triangle', vol: 0.2, dur: 0.12, gap: 0.09 }),
    bonus: () => { tone(880, 0.06, { vol: 0.1 }); tone(1320, 0.1, { vol: 0.1, delay: 0.06 }); },
    boss: () => { tone(110, 0.6, { type: 'sawtooth', vol: 0.2, to: 55 }); tone(82, 0.8, { vol: 0.12, delay: 0.3, to: 41 }); },
    burst: () => noise(0.3, { vol: 0.3, freq: 600 }),
    charge: () => tone(150, 0.4, { type: 'sawtooth', vol: 0.16, to: 420 }),
    bossDown: () => { noise(0.6, { vol: 0.4, freq: 800 }); notes([523, 659, 784, 1046], { type: 'triangle', vol: 0.2, dur: 0.15, gap: 0.12 }); },
    over: () => notes([392, 330, 262, 196], { type: 'triangle', vol: 0.2, dur: 0.2, gap: 0.18 }),
    zap: () => { noise(0.1, { vol: 0.2, freq: 6000 }); tone(1200, 0.08, { type: 'sawtooth', vol: 0.06, to: 300 }); },
    whoosh: () => { noise(0.25, { vol: 0.18, freq: 1800 }); tone(300, 0.2, { type: 'sine', vol: 0.06, to: 700 }); },
    water: () => { noise(0.1, { vol: 0.15, freq: 1200 }); tone(500, 0.1, { type: 'sine', vol: 0.1, to: 250 }); },
    roar: () => { tone(90, 0.8, { type: 'sawtooth', vol: 0.22, to: 45 }); noise(0.6, { vol: 0.25, freq: 700 }); },
    throw: () => tone(300, 0.12, { type: 'triangle', vol: 0.15, to: 500 }),
    boom: () => { noise(0.35, { vol: 0.4, freq: 500 }); tone(90, 0.3, { vol: 0.15, to: 40 }); },
    bite: () => tone(220, 0.06, { vol: 0.12, to: 440 }),
    snow: () => noise(0.06, { vol: 0.12, freq: 5000 }),
    rune: () => notes([440, 660, 880, 1320], { type: 'sawtooth', vol: 0.08, dur: 0.12, gap: 0.06 }),
    buy: () => notes([784, 1046, 1318], { vol: 0.1, dur: 0.08, gap: 0.05 }),
    nope: () => tone(160, 0.15, { vol: 0.12 }),
    gun: () => noise(0.04, { vol: 0.12, freq: 3500 }),
    punch: () => { noise(0.06, { vol: 0.22, freq: 1200 }); tone(160, 0.06, { vol: 0.1, to: 90 }); },
    splat: () => { noise(0.2, { vol: 0.25, freq: 700 }); tone(200, 0.15, { type: 'sine', vol: 0.12, to: 80 }); },
    dig: () => noise(0.18, { vol: 0.2, freq: 500 }),
  };

  return {
    unlock,
    play(name) {
      if (muted || !ctx) return;
      const fn = SFX[name];
      if (fn) fn();
    },
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch (e) { /* storage blocked */ }
      return muted;
    },
  };
})();
