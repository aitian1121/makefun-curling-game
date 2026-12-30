// Synthesized sound, no audio files: granite rumble mapped to stone
// speed, bristle sweep, ceramic clack on impact, harbour bell for a
// scored end. Everything is WebAudio noise and oscillators.

export function createAudio() {
  let ctx = null, master = null, muted = false;
  let rumbleGain = null, rumbleFilter = null, sweepGain = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.85;
    master.connect(ctx.destination);
    const noise = noiseBuffer(ctx);
    // Stone rumble: looping noise through a low bandpass.
    const rumble = ctx.createBufferSource();
    rumble.buffer = noise; rumble.loop = true;
    rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'bandpass'; rumbleFilter.frequency.value = 240; rumbleFilter.Q.value = 0.7;
    rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
    rumble.connect(rumbleFilter).connect(rumbleGain).connect(master);
    rumble.start();
    // Sweep: brighter noise, gain follows broom work.
    const sweep = ctx.createBufferSource();
    sweep.buffer = noise; sweep.loop = true; sweep.playbackRate.value = 1.7;
    const sweepFilter = ctx.createBiquadFilter();
    sweepFilter.type = 'bandpass'; sweepFilter.frequency.value = 2600; sweepFilter.Q.value = 0.5;
    sweepGain = ctx.createGain(); sweepGain.gain.value = 0;
    sweep.connect(sweepFilter).connect(sweepGain).connect(master);
    sweep.start();
    return true;
  }

  function noiseBuffer(c) {
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28; // brownish, for granite
      data[i] = last * 2.2;
    }
    return buf;
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.85;
      return muted;
    },
    // speed 0..1 of the fastest running stone; glazed softens the pitch.
    setRumble(level, glazed) {
      if (!ctx) return;
      const t = ctx.currentTime;
      rumbleGain.gain.setTargetAtTime(Math.min(0.5, level * 0.55), t, 0.08);
      rumbleFilter.frequency.setTargetAtTime(glazed ? 170 : 250 + level * 160, t, 0.1);
    },
    setSweep(level) {
      if (!ctx) return;
      sweepGain.gain.setTargetAtTime(Math.min(0.32, level * 0.34), ctx.currentTime, 0.05);
    },
    clack(strength) {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1900 + strength * 900, t);
      osc.frequency.exponentialRampToValueAtTime(720, t + 0.09);
      const g = ctx.createGain();
      const vol = Math.min(0.6, 0.12 + strength * 0.55);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g).connect(master);
      osc.start(t); osc.stop(t + 0.18);
    },
    release() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(150, t + 0.14);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g).connect(master);
      osc.start(t); osc.stop(t + 0.18);
    },
    bell(points) {
      if (!ensure()) return;
      const base = points > 0 ? 523.25 : 392;
      [1, 1.5, 2].forEach((mul, i) => {
        const t = ctx.currentTime + i * 0.16;
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = base * mul;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.22 / (i + 1), t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
        osc.connect(g).connect(master);
        osc.start(t); osc.stop(t + 1.15);
      });
    },
    click() {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'square'; osc.frequency.value = 880;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc.connect(g).connect(master);
      osc.start(t); osc.stop(t + 0.06);
    },
  };
}
