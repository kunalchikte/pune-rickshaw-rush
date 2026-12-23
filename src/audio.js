// All sound is synthesised in the browser. No audio files.
let ctx, out, eng, engG, rainG, muted = false, noiseBuf, nextBeat = 0, beat = 0, music;
export function initAudio() {
  if (ctx) { ctx.resume?.(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  try {
    ctx = new AC(); out = ctx.createGain(); out.gain.value = muted ? 0 : .7;
    const comp = ctx.createDynamicsCompressor(); out.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // engine: a saw through a low-pass, chopped by a square wave for the putt-putt
    eng = ctx.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 48;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const chop = ctx.createGain(); chop.gain.value = .5; const lfo = ctx.createOscillator(); lfo.type = 'square'; lfo.frequency.value = 13; const lg = ctx.createGain(); lg.gain.value = .5; lfo.connect(lg).connect(chop.gain);
    engG = ctx.createGain(); engG.gain.value = 0; eng.connect(lp).connect(chop).connect(engG).connect(out); eng.start(); lfo.start(); eng.lfo = lfo;
    const rn = ctx.createBufferSource(); rn.buffer = noiseBuf; rn.loop = true; const rf = ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 2600; rf.Q.value = .4; rainG = ctx.createGain(); rainG.gain.value = 0; rn.connect(rf).connect(rainG).connect(out); rn.start();
    music = ctx.createGain(); music.gain.value = .3; music.connect(out);
  } catch { ctx = null; }
}
export const setMuted = (m) => { muted = m; if (ctx) out.gain.setTargetAtTime(m ? 0 : .7, ctx.currentTime, .02); };
export const suspend = (s) => { if (ctx) s ? ctx.suspend() : ctx.resume(); };
export function engine(v, on, rain) {
  if (!ctx) return; const t = ctx.currentTime;
  eng.frequency.setTargetAtTime(44 + v * 2.6, t, .06); eng.lfo.frequency.setTargetAtTime(11 + v * 1.1, t, .06);
  engG.gain.setTargetAtTime(on ? .1 + v * .003 : 0, t, .1); rainG.gain.setTargetAtTime(rain * .07, t, .4);
}
function tone(type, f0, f1, dur, vol, when = 0, pan = 0, dest = out) {
  if (!ctx) return; const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); let n = o.connect(g);
  if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(dest); o.start(t); o.stop(t + dur + .05);
}
function hiss(f, dur, vol, when = 0, type = 'bandpass', dest = out) {
  if (!ctx) return; const t = ctx.currentTime + when, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(b).connect(g).connect(dest); s.start(t, Math.random() * .5, dur + .05);
}
export const sfx = {
  horn() { for (const w of [0, .15]) { tone('sawtooth', 415, 395, .13, .2, w); tone('square', 522, 498, .13, .09, w); } },
  other(pan, f) { tone('square', f, f * .98, .16 + Math.random() * .2, .025, 0, pan); tone('square', f * 1.25, f * 1.23, .16, .018, 0, pan); },
  crash() { hiss(900, .3, .55, 0, 'lowpass'); tone('sine', 130, 40, .26, .55); hiss(3500, .16, .22, .02); },
  thud() { tone('sine', 95, 36, .2, .6); hiss(500, .1, .25, 0, 'lowpass'); },
  near() { hiss(1800, .18, .16); tone('triangle', 660, 990, .13, .13, .02); },
  chai() { [784, 988, 1319].forEach((f, i) => tone('triangle', f, f, .2, .2, i * .07)); },
  moo() { tone('sawtooth', 150, 105, .8, .16); tone('sine', 152, 108, .8, .22); },
  tick() { tone('square', 1200, 1200, .04, .07); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, .32, .22, i * .1)); },
  lose() { [392, 349, 294, 220].forEach((f, i) => tone('triangle', f, f * .98, .34, .2, i * .17)); },
};
// A small dhol-tasha loop that speeds up as time runs out.
const DHOL = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0], TASHA = [1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1, 2, 1, 2, 2, 2];
export function groove(on, urgency) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; if (!on) { nextBeat = 0; return; }
  if (!nextBeat || nextBeat < t - .3) nextBeat = t + .05;
  while (nextBeat < t + .12) {
    const i = beat++ % 16, w = nextBeat - t;
    if (DHOL[i]) tone('sine', i % 8 ? 118 : 92, 48, .2, i % 8 ? .5 : .8, w, 0, music);
    hiss(4200, .05, TASHA[i] === 2 ? .3 : .11, w, 'highpass', music); if (i % 4 === 2) tone('triangle', 330, 240, .07, .13, w, 0, music);
    nextBeat += .118 - urgency * .022;
  }
}
