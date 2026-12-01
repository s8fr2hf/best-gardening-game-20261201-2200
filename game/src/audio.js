// Little synthesized sounds, made with the Web Audio API — no audio files.
// A pluck for planting, a splash for watering, a chime for harvest, a jingle
// for coins. Nothing plays until the gardener first clicks or presses a key.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, at, dur, type, gain) {
    const c = ensure();
    if (!c || muted) return;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, c.currentTime + at);
    amp.gain.linearRampToValueAtTime(gain, c.currentTime + at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.001, c.currentTime + at + dur);
    osc.connect(amp).connect(c.destination);
    osc.start(c.currentTime + at);
    osc.stop(c.currentTime + at + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    plant() { tone(420, 0, 0.12, 'triangle', 0.12); tone(640, 0.05, 0.1, 'triangle', 0.08); },
    water() {
      tone(900, 0, 0.08, 'sine', 0.07);
      tone(700, 0.07, 0.08, 'sine', 0.07);
      tone(520, 0.14, 0.12, 'sine', 0.07);
    },
    harvest() { tone(523, 0, 0.1, 'triangle', 0.1); tone(659, 0.07, 0.1, 'triangle', 0.1); tone(784, 0.14, 0.16, 'triangle', 0.1); },
    coin() { tone(988, 0, 0.09, 'square', 0.05); tone(1319, 0.07, 0.14, 'square', 0.05); },
    weed() { tone(220, 0, 0.08, 'sawtooth', 0.05); tone(180, 0.06, 0.1, 'sawtooth', 0.04); },
    error() { tone(160, 0, 0.15, 'sawtooth', 0.06); },
    day() { tone(392, 0, 0.12, 'triangle', 0.09); tone(523, 0.1, 0.12, 'triangle', 0.09); tone(659, 0.2, 0.2, 'triangle', 0.09); },
  };
}
