// Musica natalizia originale e suoni, generati dal browser (nessun file audio).
let ctx = null, master, mus, sfx, eco, rumore;
let muto = false, timer = null, prossimo = 0, passo = 0;
try { muto = localStorage.getItem('pap-muto') === '1'; } catch { }

export const eMuto = () => muto;
export function setMuto(v) {
  muto = v;
  try { localStorage.setItem('pap-muto', v ? '1' : '0'); } catch { }
  if (master) master.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, .05);
}

export function init() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muto ? 0 : 1; master.connect(ctx.destination);
    eco = ctx.createDelay(); eco.delayTime.value = .27;
    const fb = ctx.createGain(); fb.gain.value = .28;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const wet = ctx.createGain(); wet.gain.value = .3;
    eco.connect(lp); lp.connect(fb); fb.connect(eco); lp.connect(wet); wet.connect(master);
    mus = ctx.createGain(); mus.gain.value = .3; mus.connect(master); mus.connect(eco);
    sfx = ctx.createGain(); sfx.gain.value = .55; sfx.connect(master); sfx.connect(eco);
    rumore = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume();
}

const hz = m => 440 * Math.pow(2, (m - 69) / 12);

function campana(t, f, dur, vol, dest) {
  const o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain();
  o.frequency.value = f; m.frequency.value = f * 2.756;
  mg.gain.setValueAtTime(f * 1.6, t); mg.gain.exponentialRampToValueAtTime(f * .04, t + dur * .7);
  m.connect(mg); mg.connect(o.frequency); o.connect(g); g.connect(dest);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.start(t); m.start(t); o.stop(t + dur + .05); m.stop(t + dur + .05);
}
function tono(t, f, dur, vol, tipo = 'triangle', dest = mus, f2) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  o.connect(g); g.connect(dest);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.start(t); o.stop(t + dur + .05);
}
function soffio(t, dur, vol, freq, tipo = 'bandpass', dest = sfx, q = 2) {
  const src = ctx.createBufferSource(); src.buffer = rumore;
  const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(dest); src.start(t, Math.random() * .5); src.stop(t + dur + .02);
}
function sonagli(t, vol, dest = mus) { for (let i = 0; i < 3; i++) soffio(t + i * .025, .09, vol * (1 - i * .25), 7500 + i * 600, 'bandpass', dest, 4); }

// Melodia originale in Sol maggiore: [battuta, nota midi, durata in battiti]
const MELODIA = [
  [0, 74, 1], [1, 71, .5], [1.5, 72, .5], [2, 74, 1], [3, 79, 1],
  [4, 78, 1], [5, 76, .5], [5.5, 74, .5], [6, 76, 2],
  [8, 72, 1], [9, 69, .5], [9.5, 71, .5], [10, 72, 1], [11, 76, 1],
  [12, 74, 3],
  [16, 71, 1], [17, 72, .5], [17.5, 74, .5], [18, 79, 1], [19, 83, 1],
  [20, 81, 1], [21, 79, .5], [21.5, 78, .5], [22, 79, 2],
  [24, 76, 1], [25, 72, 1], [26, 69, 1], [27, 78, 1],
  [28, 79, 3],
];
const ACCORDI = [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57], [55, 59, 62], [50, 54, 57], [48, 52, 55], [55, 59, 62]];
const BATTITO = 60 / 132;
const PASSI = 64; // ottavi in 8 battute

function suonaPasso(k, t) {
  const beat = k / 2, bar = Math.floor(beat / 4), inBar = beat % 4;
  let acc = ACCORDI[bar];
  if (bar === 6 && inBar >= 2) acc = [50, 54, 57];
  MELODIA.forEach(([b, n, d]) => { if (b === beat) campana(t, hz(n), Math.min(2.2, d * BATTITO * 1.8), .12, mus); });
  if (inBar === 0 || inBar === 2 || (bar === 6 && inBar === 2)) tono(t, hz(acc[0] - 12), BATTITO * 1.6, .16, 'sine');
  if (inBar === 0 || (bar === 6 && inBar === 2)) acc.forEach(n => tono(t, hz(n + 12), BATTITO * (bar === 6 ? 2 : 4) * .95, .025, 'triangle'));
  sonagli(t, k % 2 === 0 ? (inBar === 1 || inBar === 3 ? .07 : .045) : .025);
}
function programma() {
  while (prossimo < ctx.currentTime + .15) {
    suonaPasso(passo, prossimo);
    prossimo += BATTITO / 2; passo = (passo + 1) % PASSI;
  }
}
export function musica(on) {
  if (!ctx) return;
  if (on && !timer) { prossimo = ctx.currentTime + .1; passo = 0; timer = setInterval(programma, 25); }
  if (!on && timer) { clearInterval(timer); timer = null; }
}

const ora = () => ctx ? ctx.currentTime : 0;
export function regalo(molt) {
  if (!ctx) return; const t = ora(); const f = 1046.5 * Math.pow(2, Math.min(molt - 1, 4) * 2 / 12);
  campana(t, f, .45, .15, sfx); campana(t + .06, f * 1.5, .55, .11, sfx);
}
export function oro() {
  if (!ctx) return; const t = ora();
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => campana(t + i * .055, f, .6, .13, sfx)); sonagli(t, .12, sfx);
}
export function stella() {
  if (!ctx) return; const t = ora();
  for (let i = 0; i < 9; i++) campana(t + i * .045, hz(79 + i * 2), .5, .09, sfx);
  soffio(t, .8, .15, 5000, 'highpass', sfx, .7);
}
export function urto() {
  if (!ctx) return; const t = ora();
  soffio(t, .35, .55, 380, 'lowpass', sfx, .8);
  tono(t, 150, .35, .22, 'square', sfx, 55);
}
export function scudoColpo() { if (!ctx) return; const t = ora(); campana(t, 1760, .3, .12, sfx); soffio(t, .2, .2, 3000, 'bandpass', sfx, 1); }
export function conto(finale) { if (!ctx) return; tono(ora(), finale ? 988 : 659, finale ? .5 : .22, .2, 'sine', sfx); }
export function tic() { if (!ctx) return; tono(ora(), 1500, .06, .06, 'sine', sfx); }
export function fine() {
  if (!ctx) return; const t = ora();
  [67, 71, 74, 79, 83].forEach((n, i) => campana(t + i * .11, hz(n + 12), 1.2, .14, sfx)); sonagli(t + .5, .15, sfx);
}
