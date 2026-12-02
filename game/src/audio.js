// Sound and music for Terrace Almanac, made in code with WebAudio: no audio
// files, no network. Short synthesized effects for planting, pouring,
// harvesting and sleeping, plus a quiet pentatonic garden melody.
export function createAudio() {
  let ctx = null;
  let musicTimer = 0;
  let musicOn = false;
  let muted = false;
  let noteIndex = 0;
  // A gentle pentatonic line (A major pentatonic, low octave).
  const MELODY = [220, 277, 330, 370, 440, 370, 330, 277, 220, 277, 330, 440, 554, 440, 330, 277];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, when = 0) {
    const c = ensure();
    if (!c || muted) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain = 0.08, freq = 1200) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = c.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(c.destination);
    src.start();
  }

  const audio = {
    unlock() {
      ensure();
    },
    plant() {
      tone(320, 0.12, 'triangle', 0.14);
      tone(480, 0.1, 'triangle', 0.1, 0.07);
    },
    water() {
      noise(0.7, 0.1, 900);
    },
    harvest() {
      tone(523, 0.14, 'sine', 0.14);
      tone(659, 0.14, 'sine', 0.14, 0.09);
      tone(784, 0.22, 'sine', 0.14, 0.18);
    },
    coin() {
      tone(988, 0.12, 'square', 0.05);
    },
    error() {
      tone(140, 0.18, 'sawtooth', 0.07);
    },
    click() {
      tone(600, 0.05, 'triangle', 0.08);
    },
    sleep() {
      [392, 330, 277, 220].forEach((f, i) => tone(f, 0.5, 'sine', 0.1, i * 0.22));
    },
    startMusic() {
      if (musicOn) return;
      musicOn = true;
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const f = MELODY[noteIndex % MELODY.length];
        noteIndex += 1;
        tone(f, 1.4, 'triangle', 0.035);
        if (noteIndex % 4 === 1) tone(f / 2, 2.2, 'sine', 0.03);
      }, 520);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
  };
  return audio;
}
