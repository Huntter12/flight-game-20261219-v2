// Audio: WebAudio synthesis only — engine, wind, scoop spray, chimes, alarm. No files, no network.
export function createAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 62;
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
      engineGain = ctx.createGain(); engineGain.gain.value = 0;
      engine.connect(filter).connect(engineGain).connect(ctx.destination); engine.start();
      return true;
    } catch { return false; }
  }
  function tone(freq, dur = 0.18, type = 'sine', vol = 0.16, slide = 0) {
    if (muted || !ensure()) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur = 0.5, vol = 0.12, freq = 900) {
    if (muted || !ensure()) return;
    const len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(ctx.destination); src.start();
  }
  return {
    unlock: ensure,
    setEngine(throttle, speed, flying) {
      if (!ctx || !engine) return;
      engine.frequency.value = 52 + throttle * 74 + speed * 0.12;
      engineGain.gain.value = muted || !flying ? 0 : 0.018 + throttle * 0.035;
    },
    chime() { tone(880, 0.16); setTimeout(() => tone(1318, 0.24), 90); },
    fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.2), i * 130)); },
    alarm() { tone(1180, 0.14, 'square', 0.07, -420); },
    splash() { noise(0.65, 0.16, 650); },
    spray() { noise(0.4, 0.1, 1500); },
    thud() { tone(72, 0.4, 'sine', 0.3, -34); noise(0.3, 0.14, 220); },
    click() { tone(660, 0.07, 'triangle', 0.1); },
    toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; },
    get muted() { return muted; },
  };
}
