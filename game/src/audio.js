// Tiny synthesized sounds — a chop thock, a pickup chirp, a wolf growl, a fire
// crackle — made with oscillators so the game needs no audio files at all.
// Sound starts only after the first user gesture, as browsers require.

export function createAudio() {
  let context = null;
  let muted = false;
  function ensure() {
    if (context) return context;
    try { context = new (window.AudioContext || window.webkitAudioContext)(); } catch { context = null; }
    return context;
  }
  function tone(freq, dur, type, gain, slide) {
    if (muted) return;
    const ac = ensure(); if (!ac) return;
    const osc = ac.createOscillator(); const g = ac.createGain();
    osc.type = type; osc.frequency.value = freq;
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g); g.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);
  }
  return {
    unlock() { ensure(); if (context && context.state === 'suspended') context.resume(); },
    chop() { tone(160, 0.09, 'square', 0.12, 70); },
    pickup() { tone(660, 0.1, 'sine', 0.1, 990); },
    eat() { tone(320, 0.12, 'sine', 0.1, 220); },
    build() { tone(220, 0.14, 'triangle', 0.14, 330); tone(440, 0.1, 'sine', 0.07); },
    hurt() { tone(120, 0.22, 'sawtooth', 0.16, 60); },
    growl() { tone(82, 0.5, 'sawtooth', 0.1, 55); },
    dawn() { tone(523, 0.16, 'sine', 0.09); setTimeout(() => tone(784, 0.2, 'sine', 0.09), 120); },
    toggleMute() { muted = !muted; return muted; },
  };
}
