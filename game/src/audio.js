// Tiny WebAudio sound effects: oscillators only, no audio files, created on
// the first user gesture so the browser never blocks playback.

window.EW = window.EW || {};
(() => {
const EW = window.EW;
let ctx = null;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function sfx(name) {
  try {
    if (name === "play") tone(520, 0.12, "triangle", 0.12, 760);
    else if (name === "hit") { tone(180, 0.16, "sawtooth", 0.14, 70); tone(90, 0.2, "square", 0.08, 50); }
    else if (name === "block") tone(300, 0.14, "sine", 0.14, 210);
    else if (name === "hurt") tone(240, 0.22, "sawtooth", 0.13, 110);
    else if (name === "power") { tone(392, 0.18, "triangle", 0.12); setTimeout(() => tone(587, 0.24, "triangle", 0.12), 90); }
    else if (name === "coin") { tone(988, 0.1, "square", 0.06); setTimeout(() => tone(1319, 0.16, "square", 0.06), 70); }
    else if (name === "bell") { tone(196, 0.9, "sine", 0.2); tone(294, 0.7, "sine", 0.1); }
    else if (name === "win") [523, 659, 784, 1047].forEach((f, i) =>
      setTimeout(() => tone(f, 0.32, "triangle", 0.13), i * 130));
    else if (name === "lose") [392, 330, 262, 196].forEach((f, i) =>
      setTimeout(() => tone(f, 0.4, "triangle", 0.13), i * 170));
  } catch { /* sound is decoration; never break the game for it */ }
}
EW.sfx = sfx;
})();
