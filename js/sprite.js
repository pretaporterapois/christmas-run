// Disegni del gioco, preparati una volta sola (e rifatti se cambia la dimensione dello schermo).
// Tutte le misure sono in "unità di gioco": l'altezza dello schermo vale circa 100 unità.

export function creaSprite(w, h, s, fn) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w * s));
  c.height = Math.max(1, Math.ceil(h * s));
  const g = c.getContext('2d');
  g.scale(c.width / w, c.height / h);
  fn(g, s);
  return { c, w, h };
}

const TAU = Math.PI * 2;
function rr(g, x, y, w, h, r) {
  g.beginPath(); g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function lin(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function rad(g, x0, y0, r0, x1, y1, r1, stops) { const gr = g.createRadialGradient(x0, y0, r0, x1, y1, r1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function cerchio(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); }
function rnd(seed) { let x = seed; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; }

export function creaGlow(s, rgb, size = 10) {
  return creaSprite(size, size, s, g => {
    const r = size / 2;
    g.fillStyle = rad(g, r, r, 0, r, r, r, [[0, `rgba(${rgb},1)`], [.2, `rgba(${rgb},.5)`], [.5, `rgba(${rgb},.14)`], [1, `rgba(${rgb},0)`]]);
    g.fillRect(0, 0, size, size);
  });
}

function stellaPath(g, cx, cy, R, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r : R;
    g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2);
  }
  g.closePath();
}

// ---------------- slitta ----------------
function renna(g, x, y, f) {
  const zampa = (ax, ay, bx, by, cx, cy) => { g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(bx, by, cx, cy); g.stroke(); };
  g.lineCap = 'round';
  g.strokeStyle = '#3d2412'; g.lineWidth = .5;
  if (f === 0) { zampa(x - 1.8, y + .6, x - 3.2, y + 1.6, x - 4.4, y + 1.4); zampa(x + 1.6, y + .7, x + 2.8, y + 1.8, x + 3.9, y + 1.3); }
  else { zampa(x - 1.8, y + .6, x - 2.2, y + 1.9, x - 1.6, y + 2.8); zampa(x + 1.6, y + .7, x + 1.4, y + 2.0, x + 2.2, y + 2.8); }
  g.fillStyle = lin(g, 0, y - 1.4, 0, y + 1.4, [[0, '#a87244'], [1, '#5a3418']]);
  ell(g, x, y, 2.9, 1.35, -.08);
  g.fillStyle = 'rgba(240,220,190,.35)'; ell(g, x + .2, y + .75, 2, .45);
  g.fillStyle = 'rgba(200,220,255,.18)'; ell(g, x + .3, y - .9, 2.2, .35, -.05);
  g.strokeStyle = '#4a2c15'; g.lineWidth = .55;
  if (f === 0) { zampa(x - 1.3, y + .8, x - 2.4, y + 2.2, x - 3.4, y + 2.3); zampa(x + 2, y + .6, x + 3.4, y + 1.4, x + 4.4, y + .9); }
  else { zampa(x - 1.3, y + .8, x - 1.0, y + 2.2, x - .4, y + 2.9); zampa(x + 2, y + .6, x + 2.3, y + 2.0, x + 3.0, y + 2.8); }
  g.fillStyle = '#efe6d6'; ell(g, x - 2.9, y - .5, .45, .3, -.6);
  g.strokeStyle = '#7a4a24'; g.lineWidth = 1.1;
  g.beginPath(); g.moveTo(x + 2.1, y - .3); g.quadraticCurveTo(x + 3, y - 1.2, x + 3.5, y - 2.4); g.stroke();
  g.fillStyle = '#8a5a32'; ell(g, x + 4.1, y - 2.6, 1.15, .62, .25);
  g.fillStyle = '#2a1608'; cerchio(g, x + 5.1, y - 2.3, .32);
  g.fillStyle = '#fff'; cerchio(g, x + 3.9, y - 2.85, .16); g.fillStyle = '#111'; cerchio(g, x + 3.93, y - 2.85, .09);
  g.fillStyle = '#6a3e1c'; ell(g, x + 3.3, y - 3.0, .45, .2, -.7);
  g.strokeStyle = '#e2cb98'; g.lineWidth = .28;
  g.beginPath();
  g.moveTo(x + 3.6, y - 3.1); g.quadraticCurveTo(x + 3.2, y - 4.4, x + 2.4, y - 5.0);
  g.moveTo(x + 3.3, y - 4.0); g.lineTo(x + 3.9, y - 4.7); g.moveTo(x + 2.9, y - 4.6); g.lineTo(x + 2.9, y - 5.4);
  g.moveTo(x + 3.9, y - 3.2); g.quadraticCurveTo(x + 4.2, y - 4.3, x + 4.9, y - 4.8); g.moveTo(x + 4.25, y - 4.2); g.lineTo(x + 4.9, y - 4.1);
  g.stroke();
  g.strokeStyle = '#c8182a'; g.lineWidth = .45; g.beginPath(); g.ellipse(x + 1.9, y - .1, .35, 1.2, .3, 0, TAU); g.stroke();
  g.fillStyle = '#ffd27a'; [-.8, 0, .8].forEach(d => cerchio(g, x + 1.95 + d * .15, y - .1 + d, .28));
}

function slitta(g, f) {
  g.translate(0, 1);
  g.fillStyle = lin(g, 1, 2, 5, 7, [[0, '#a8783f'], [1, '#5e3d1f']]); ell(g, 3.2, 4.8, 2, 2.3, -.2);
  g.fillStyle = '#1d5fb8'; g.fillRect(2.4, 1.7, 1.7, 1.4); g.fillStyle = '#ffd27a'; g.fillRect(3.1, 1.7, .3, 1.4);
  g.fillStyle = '#1f7a44'; g.fillRect(3.7, 2.3, 1.3, 1.1); g.fillStyle = '#fff'; g.fillRect(4.25, 2.3, .22, 1.1);
  g.fillStyle = lin(g, 5, 3, 8, 8, [[0, '#e8303f'], [1, '#8a0b16']]); ell(g, 6.7, 5.4, 2.1, 2.5);
  g.strokeStyle = '#c8182a'; g.lineWidth = 1.05; g.lineCap = 'round';
  g.beginPath(); g.moveTo(7.4, 4.4); g.quadraticCurveTo(8.8, 4.6, 9.6, 5.4); g.stroke();
  g.fillStyle = '#fff'; cerchio(g, 9.3, 5.15, .55);
  g.fillStyle = '#16301f'; cerchio(g, 9.9, 5.55, .5);
  g.fillStyle = '#f1c7a5'; cerchio(g, 7.0, 2.5, 1.15);
  g.fillStyle = '#fff'; ell(g, 7.15, 3.35, 1.25, 1.05); ell(g, 7.55, 2.85, .75, .32);
  g.fillStyle = '#e8a38a'; cerchio(g, 8.05, 2.45, .25);
  g.fillStyle = '#222'; cerchio(g, 7.55, 2.15, .12);
  g.fillStyle = '#d4202f';
  g.beginPath(); g.moveTo(5.8, 1.9); g.quadraticCurveTo(6.1, .1, 4.3, .5); g.quadraticCurveTo(6.8, -.6, 8.3, 1.8); g.closePath(); g.fill();
  g.fillStyle = '#fff'; cerchio(g, 4.3, .55, .5); rr(g, 5.6, 1.55, 2.9, .65, .3); g.fill();
  g.fillStyle = lin(g, 0, 3, 0, 10.5, [[0, '#ef3a48'], [.55, '#b5121f'], [1, '#6e0710']]);
  g.beginPath(); g.moveTo(.8, 3.4); g.quadraticCurveTo(.1, 8.8, 2, 10); g.lineTo(10.4, 10);
  g.quadraticCurveTo(13, 9.8, 12.6, 6.8); g.quadraticCurveTo(12.3, 5.7, 11, 6); g.lineTo(4.6, 6.6);
  g.quadraticCurveTo(3.8, 3.7, 2.6, 3.1); g.quadraticCurveTo(1.5, 2.7, .8, 3.4); g.closePath(); g.fill();
  g.strokeStyle = '#f2c75c'; g.lineWidth = .32; g.stroke();
  g.lineWidth = .22; g.beginPath(); g.moveTo(2.2, 8.9); g.quadraticCurveTo(6, 7.6, 10.8, 8.9); g.stroke();
  g.beginPath(); g.arc(1.7, 4.2, .6, 0, TAU); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = .3; g.beginPath(); g.moveTo(1.6, 4.6); g.quadraticCurveTo(1.3, 7.5, 2.4, 9); g.stroke();
  g.strokeStyle = lin(g, 0, 0, 14, 0, [[0, '#b98a2a'], [.5, '#ffe08a'], [1, '#b98a2a']]); g.lineWidth = .55;
  g.beginPath(); g.moveTo(.3, 11.4); g.lineTo(11.2, 11.4); g.quadraticCurveTo(13.8, 11.3, 13.6, 9.6); g.quadraticCurveTo(13.4, 8.8, 12.7, 9.2); g.stroke();
  g.lineWidth = .4; g.beginPath(); g.moveTo(3, 10); g.lineTo(3, 11.4); g.moveTo(9, 10); g.lineTo(9, 11.4); g.stroke();
  g.strokeStyle = '#ffd27a'; g.lineWidth = .18;
  g.beginPath(); g.moveTo(9.9, 5.6); g.quadraticCurveTo(14, 7.4, 18.3, 6.6); g.moveTo(9.9, 5.6); g.quadraticCurveTo(17, 6.4, 24.6, 5.6); g.stroke();
  renna(g, 16.6, 7.6, f); renna(g, 22.6, 6.6, 1 - f);
}

// ---------------- regali ----------------
function regalo(g, c1, c2, nastro, logo, oro) {
  g.fillStyle = nastro;
  g.beginPath(); g.ellipse(2.5, 1.8, 1.35, .82, -.5, 0, TAU); g.ellipse(4.7, 1.8, 1.35, .82, .5, 0, TAU); g.fill();
  g.fillStyle = 'rgba(0,0,0,.25)'; ell(g, 2.5, 1.8, .55, .3, -.5); ell(g, 4.7, 1.8, .55, .3, .5);
  g.fillStyle = lin(g, 0, 3, 7.2, 8.6, [[0, c1], [1, c2]]); rr(g, .5, 3, 6.2, 5.4, .35); g.fill();
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(5.6, 3.4, 1.1, 4.9);
  g.fillStyle = c1; rr(g, .2, 2.2, 6.8, 1.5, .3); g.fill();
  g.fillStyle = 'rgba(255,255,255,.22)'; rr(g, .2, 2.2, 6.8, .5, .25); g.fill();
  g.fillStyle = nastro; g.fillRect(3.2, 2.2, .8, 6.2); cerchio(g, 3.6, 2.15, .5);
  // medaglione rotondo con il logo a pois, grande quanto il fianco del pacco
  g.fillStyle = '#fff'; g.beginPath(); g.arc(3.6, 5.75, 2.35, 0, TAU); g.fill();
  g.strokeStyle = oro ? '#e9b54a' : 'rgba(0,0,0,.18)'; g.lineWidth = .18; g.stroke();
  if (logo && logo.naturalWidth) g.drawImage(logo, 3.6 - 2.2, 5.75 - 2.2, 4.4, 4.4);
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = .2; g.beginPath(); g.moveTo(.8, 7.8); g.lineTo(.8, 3.8); g.stroke();
  if (oro) {
    g.fillStyle = '#fff';
    [[.6, 1.2, .5], [6.6, 2.2, .4], [6.4, 7.6, .35]].forEach(([x, y, r]) => { stellaPath(g, x, y, r, r * .3); g.fill(); });
  }
}

// ---------------- ostacoli ----------------
function corpoCamino(g, h) {
  g.fillStyle = '#24110c'; g.fillRect(0, 0, 7, h);
  const col = ['#7a3526', '#6a2c20', '#863b2a', '#5e271c', '#71301f'];
  const r = rnd(7);
  for (let i = 0; i * 1 < h; i++) {
    const off = (i % 2) * 1.15;
    for (let x = -1.15 + off; x < 7; x += 2.3) { g.fillStyle = col[Math.floor(r() * col.length)]; g.fillRect(x + .08, i + .08, 2.14, .84); }
  }
  g.fillStyle = lin(g, 0, 0, 7, 0, [[0, 'rgba(0,0,10,.55)'], [.55, 'rgba(0,0,0,0)'], [1, 'rgba(190,210,255,.14)']]); g.fillRect(0, 0, 7, h);
}
function cappelloCamino(g) {
  g.fillStyle = lin(g, 0, 2.6, 0, 4, [[0, '#6b7282'], [1, '#3a3f4c']]); rr(g, .3, 2.6, 8.4, 1.4, .25); g.fill();
  g.fillStyle = lin(g, 0, .2, 0, 3, [[0, '#ffffff'], [1, '#c4d4ee']]);
  g.beginPath(); g.moveTo(.1, 3); g.bezierCurveTo(.4, 1.2, 2.5, .3, 4.5, .4); g.bezierCurveTo(6.5, .3, 8.6, 1.2, 8.9, 3); g.closePath(); g.fill();
  g.fillStyle = '#d6e3f7'; ell(g, 1.4, 4.2, .25, .55); ell(g, 7.2, 4.3, .2, .45); ell(g, 4.8, 4.1, .18, .35);
}
function corpoCampanile(g, h) {
  g.fillStyle = '#2f2b28'; g.fillRect(0, 0, 12, h);
  const r = rnd(3); const col = ['#7a746b', '#6b655d', '#857d72', '#625c55', '#736c63'];
  for (let i = 0; i * 1.6 < h; i++) {
    const off = (i % 2) * 1.5;
    for (let x = -1.5 + off; x < 12; x += 3) { g.fillStyle = col[Math.floor(r() * col.length)]; g.fillRect(x + .1, i * 1.6 + .1, 2.8, 1.4); }
  }
  g.fillStyle = lin(g, 0, 0, 12, 0, [[0, 'rgba(0,0,12,.55)'], [.6, 'rgba(0,0,0,0)'], [1, 'rgba(190,210,255,.16)']]); g.fillRect(0, 0, 12, h);
  for (let y = 8; y < h - 6; y += 22) { g.fillStyle = '#ffb860'; rr(g, 5.2, y, 1.6, 3, .8); g.fill(); g.fillStyle = 'rgba(60,30,10,.6)'; g.fillRect(5.9, y, .2, 3); }
}
function cimaCampanile(g) {
  g.save(); g.translate(1, 10); corpoCampanileParziale(g); g.restore();
  g.fillStyle = '#4b4640'; g.fillRect(.4, 9.4, 13.2, 1.1); g.fillRect(.6, 26.6, 12.8, 1);
  g.fillStyle = '#0d0907'; g.beginPath(); g.moveTo(4.2, 24.5); g.lineTo(4.2, 15.5); g.arc(7, 15.5, 2.8, Math.PI, 0); g.lineTo(9.8, 24.5); g.closePath(); g.fill();
  g.fillStyle = rad(g, 7, 18, 0, 7, 18, 4, [[0, 'rgba(255,200,110,.75)'], [1, 'rgba(255,160,60,0)']]); g.fillRect(4.2, 12, 5.6, 12.5);
  g.fillStyle = lin(g, 5, 0, 9, 0, [[0, '#a5761e'], [.5, '#ffe08a'], [1, '#a5761e']]);
  g.beginPath(); g.moveTo(5.3, 21.5); g.quadraticCurveTo(5.6, 17, 7, 16.6); g.quadraticCurveTo(8.4, 17, 8.7, 21.5); g.closePath(); g.fill();
  cerchio(g, 7, 22, .45);
  g.fillStyle = lin(g, 0, 1, 14, 10, [[0, '#33405a'], [1, '#141a28']]);
  g.beginPath(); g.moveTo(.2, 10); g.lineTo(13.8, 10); g.lineTo(7, 1.2); g.closePath(); g.fill();
  g.fillStyle = '#eaf1ff';
  g.beginPath(); g.moveTo(.2, 10); g.lineTo(7, 1.2); g.lineTo(7.3, 2.4); g.lineTo(1.8, 9.8); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(13.8, 10); g.lineTo(7, 1.2); g.lineTo(6.8, 2.6); g.lineTo(12.6, 9.6); g.closePath(); g.fill();
  g.fillStyle = 'rgba(234,241,255,.9)'; rr(g, -.1, 9.3, 14.2, .9, .4); g.fill();
  g.fillStyle = '#ffd27a'; stellaPath(g, 7, .9, 1, .4); g.fill();
}
function corpoCampanileParziale(g) {
  const r = rnd(11); const col = ['#7a746b', '#6b655d', '#857d72', '#625c55', '#736c63'];
  g.fillStyle = '#2f2b28'; g.fillRect(0, 0, 12, 18);
  for (let i = 0; i * 1.6 < 18; i++) { const off = (i % 2) * 1.5; for (let x = -1.5 + off; x < 12; x += 3) { g.fillStyle = col[Math.floor(r() * col.length)]; g.fillRect(Math.max(0, x + .1), i * 1.6 + .1, Math.min(2.8, 12 - x), 1.4); } }
  g.fillStyle = lin(g, 0, 0, 12, 0, [[0, 'rgba(0,0,12,.55)'], [.6, 'rgba(0,0,0,0)'], [1, 'rgba(190,210,255,.16)']]); g.fillRect(0, 0, 12, 18);
}

function casa(g, v, s) {
  const { w, muro, tetto, finestre, porta, luci, timpano } = v;
  g.fillStyle = lin(g, 0, 8, 0, 19, muro); g.fillRect(1, 8, w - 2, 11);
  g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 9; y < 19; y += 1.4) g.fillRect(1, y, w - 2, .12);
  g.fillStyle = lin(g, 0, 0, w, 0, [[0, 'rgba(0,0,10,.35)'], [.7, 'rgba(0,0,0,0)'], [1, 'rgba(190,210,255,.12)']]); g.fillRect(1, 8, w - 2, 11);
  const neve = '#eef4ff';
  if (timpano) {
    g.fillStyle = neve; g.beginPath(); g.moveTo(-.5, 8.8); g.lineTo(w / 2, .6); g.lineTo(w + .5, 8.8); g.closePath(); g.fill();
    g.fillStyle = tetto; g.beginPath(); g.moveTo(1.3, 8.8); g.lineTo(w / 2, 2.6); g.lineTo(w - 1.3, 8.8); g.closePath(); g.fill();
  } else {
    g.fillStyle = neve; g.beginPath(); g.moveTo(-.6, 8.8); g.lineTo(2.6, 2.2); g.lineTo(w - 2.6, 2.2); g.lineTo(w + .6, 8.8); g.closePath(); g.fill();
    g.fillStyle = tetto; g.beginPath(); g.moveTo(1.2, 8.8); g.lineTo(3.6, 4.2); g.lineTo(w - 3.6, 4.2); g.lineTo(w - 1.2, 8.8); g.closePath(); g.fill();
  }
  g.fillStyle = '#cfe0f7'; for (let x = 1; x < w - 1; x += 1.7) { g.beginPath(); g.moveTo(x, 8.7); g.lineTo(x + .5, 8.7); g.lineTo(x + .25, 9.4 + (x * 7 % 3) * .25); g.closePath(); g.fill(); }
  g.fillStyle = neve; rr(g, -.4, 8.3, w + .8, .8, .4); g.fill();
  finestre.forEach(([x, y]) => {
    g.save(); g.shadowColor = 'rgba(255,170,80,.9)'; g.shadowBlur = 2.2 * s;
    g.fillStyle = rad(g, x + 1.5, y + 1.6, .2, x + 1.5, y + 1.6, 2.4, [[0, '#fff0c2'], [.6, '#ffc260'], [1, '#e8862e']]);
    g.fillRect(x, y, 3, 3.3); g.restore();
    g.fillStyle = '#3a2414'; g.fillRect(x + 1.38, y, .24, 3.3); g.fillRect(x, y + 1.5, 3, .24);
    g.strokeStyle = '#2a1a10'; g.lineWidth = .3; g.strokeRect(x, y, 3, 3.3);
    g.fillStyle = neve; rr(g, x - .3, y + 3.2, 3.6, .5, .25); g.fill();
  });
  if (porta) {
    const [x] = porta; g.fillStyle = lin(g, x, 0, x + 3, 0, [[0, '#3b2416'], [1, '#5a3622']]); rr(g, x, 13.2, 3, 5.8, .9); g.fill();
    g.strokeStyle = '#1f6b3a'; g.lineWidth = .55; g.beginPath(); g.arc(x + 1.5, 14.9, .75, 0, TAU); g.stroke();
    g.fillStyle = '#c8182a'; cerchio(g, x + 1.5, 15.7, .3); [[-.4, .2], [.4, .2]].forEach(([dx]) => ell(g, x + 1.5 + dx, 15.6, .32, .2));
    g.fillStyle = '#ffd27a'; cerchio(g, x + 2.5, 16.4, .16);
  }
  if (luci) {
    const cols = ['#ff4a3a', '#ffd25a', '#4dff8a', '#5aa8ff'];
    g.strokeStyle = 'rgba(20,20,20,.7)'; g.lineWidth = .12; g.beginPath();
    for (let x = .5; x < w; x += 1.6) g.lineTo(x, 9.2 + Math.sin(x * 1.9) * .25 + .25); g.stroke();
    let i = 0;
    for (let x = .5; x < w; x += 1.6, i++) {
      g.save(); g.shadowColor = cols[i % 4]; g.shadowBlur = 1.6 * s; g.fillStyle = cols[i % 4];
      ell(g, x, 9.65 + Math.sin(x * 1.9) * .25, .26, .36); g.restore();
    }
  }
}

function pupazzo(g, lancio) {
  g.translate(0, 1);
  const palla = (x, y, r) => { g.fillStyle = rad(g, x + r * .35, y - r * .4, r * .1, x, y, r, [[0, '#ffffff'], [.7, '#dfe8f5'], [1, '#93a9cb']]); cerchio(g, x, y, r); };
  palla(4, 8.4, 2.6); palla(4, 5.2, 1.95); palla(4, 2.6, 1.4);
  g.strokeStyle = '#5a3a22'; g.lineWidth = .3; g.lineCap = 'round'; g.beginPath();
  g.moveTo(5.7, 5); g.lineTo(7.4, 4.3); g.moveTo(6.8, 4.5); g.lineTo(7.3, 3.8);
  if (lancio) { g.moveTo(2.3, 4.8); g.lineTo(1.5, 1.8); g.moveTo(1.7, 2.6); g.lineTo(1, 2.2); }
  else { g.moveTo(2.3, 5); g.lineTo(.5, 4.2); g.moveTo(1.2, 4.5); g.lineTo(.7, 3.8); }
  g.stroke();
  if (lancio) { g.fillStyle = '#fff'; cerchio(g, 1.4, 1.6, .7); }
  g.fillStyle = '#c8182a'; rr(g, 2.6, 3.7, 2.9, .7, .3); g.fill(); g.fillRect(4.6, 4.1, .7, 1.8);
  g.fillStyle = '#151820'; g.fillRect(2.4, 1.3, 3.2, .4); g.fillRect(2.9, -.6, 2.2, 2);
  g.fillStyle = '#c8182a'; g.fillRect(2.9, .9, 2.2, .35);
  g.fillStyle = '#111'; cerchio(g, 3.5, 2.3, .16); cerchio(g, 4.4, 2.3, .16);
  [4.6, 5.4, 6.2].forEach(y => cerchio(g, 4, y + (y > 5 ? 0 : 0), .15));
  g.fillStyle = '#f08a24'; g.beginPath(); g.moveTo(3.7, 2.7); g.lineTo(1.9, 3.0); g.lineTo(3.7, 3.1); g.closePath(); g.fill();
}

function nuvola(g, lampo) {
  const blob = [[6, 8, 4], [10.5, 6, 5], [15.5, 6.5, 4.6], [19, 8.5, 3.6], [12, 9.5, 4.5], [4, 9.5, 2.8]];
  blob.forEach(([x, y, r]) => {
    g.fillStyle = rad(g, x, y - r * .6, r * .2, x, y, r * 1.1, lampo ? [[0, '#b6b2e8'], [1, '#4d4a86']] : [[0, '#4a4f72'], [1, '#1a1e36']]);
    cerchio(g, x, y, r);
  });
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = lin(g, 0, 0, 0, 13, [[0, 'rgba(225,232,255,.42)'], [.35, 'rgba(225,232,255,0)']]); g.fillRect(0, 0, 24, 13);
  g.fillStyle = lin(g, 0, 8, 0, 14, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,10,.4)']]); g.fillRect(0, 0, 24, 14);
  g.globalCompositeOperation = 'source-over';
}

function bug(g, s) {
  g.strokeStyle = '#7CFFB2'; g.lineWidth = .22; g.lineCap = 'round';
  g.beginPath();
  [[2.8, 1], [4.6, .9], [6.2, 1.2]].forEach(([x, d]) => { g.moveTo(x, 2.2); g.lineTo(x - .5, .8 - d * .2); g.moveTo(x, 5); g.lineTo(x - .5, 6.4 + d * .2); });
  g.moveTo(1.4, 3); g.quadraticCurveTo(.4, 2, .3, 1.1); g.moveTo(1.4, 4.2); g.quadraticCurveTo(.4, 5.2, .3, 6.1);
  g.stroke();
  g.fillStyle = '#7CFFB2'; cerchio(g, .3, 1.1, .25); cerchio(g, .3, 6.1, .25);
  g.fillStyle = rad(g, 4, 3, .3, 4.6, 3.6, 2.6, [[0, '#2a8a5e'], [1, '#0a2a1c']]); ell(g, 4.6, 3.6, 2.5, 1.9);
  g.strokeStyle = '#7CFFB2'; g.lineWidth = .25; g.beginPath(); g.ellipse(4.6, 3.6, 2.5, 1.9, 0, 0, TAU); g.stroke();
  g.lineWidth = .12; g.beginPath(); g.moveTo(3, 3.6); g.lineTo(6.9, 3.6); g.moveTo(4.2, 2.3); g.lineTo(4.2, 3.6); g.lineTo(5.2, 4.6); g.moveTo(5.6, 2.5); g.lineTo(5.6, 3.6); g.stroke();
  g.fillStyle = '#7CFFB2'; cerchio(g, 4.2, 2.3, .2); cerchio(g, 5.2, 4.6, .2); cerchio(g, 5.6, 2.5, .2);
  g.fillStyle = '#0c3020'; ell(g, 1.9, 3.6, 1.05, 1.15);
  g.save(); g.shadowColor = '#ff3030'; g.shadowBlur = 1.5 * s; g.fillStyle = '#ff4a3a'; cerchio(g, 1.45, 3.1, .3); cerchio(g, 1.45, 4.1, .3); g.restore();
}
function virus(g, s) {
  g.strokeStyle = '#ff7ab0'; g.lineWidth = .32; g.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10; g.beginPath(); g.moveTo(4 + Math.cos(a) * 2.2, 4 + Math.sin(a) * 2.2); g.lineTo(4 + Math.cos(a) * 3.4, 4 + Math.sin(a) * 3.4); g.stroke();
    g.save(); g.shadowColor = '#ff3d7f'; g.shadowBlur = 1.2 * s; g.fillStyle = '#ffb3d1'; cerchio(g, 4 + Math.cos(a) * 3.5, 4 + Math.sin(a) * 3.5, .38); g.restore();
  }
  g.fillStyle = rad(g, 3.2, 3.2, .2, 4, 4, 2.6, [[0, '#ff8ab8'], [.5, '#d4245f'], [1, '#5e0a2c']]); cerchio(g, 4, 4, 2.4);
  g.fillStyle = 'rgba(255,255,255,.25)'; [[3.2, 3], [4.8, 4.6], [3.5, 5], [5, 3.2]].forEach(([x, y]) => cerchio(g, x, y, .35));
  g.fillStyle = '#fff'; cerchio(g, 2.9, 3.7, .38); cerchio(g, 2.9, 4.7, .38);
  g.fillStyle = '#300'; cerchio(g, 2.75, 3.75, .18); cerchio(g, 2.75, 4.75, .18);
}

function tileNeve(g) {
  g.fillStyle = lin(g, 0, 0, 0, 8, [[0, '#d8e6fb'], [.25, '#9fb6d8'], [1, '#4d6388']]); g.fillRect(0, 0, 40, 8);
  const r = rnd(5);
  for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${.3 + r() * .6})`; cerchio(g, r() * 40, r() * 7 + .5, .06 + r() * .12); }
  g.fillStyle = 'rgba(255,255,255,.7)';
  g.beginPath(); g.moveTo(0, .6); for (let x = 0; x <= 40; x += 2) g.lineTo(x, .4 + Math.sin(x * .7) * .25); g.lineTo(40, 0); g.lineTo(0, 0); g.closePath(); g.fill();
}

export const CASE = [
  { w: 26, muro: [[0, '#5b4334'], [1, '#2e2019']], tetto: '#2a3346', timpano: true, finestre: [[4, 10.4], [19, 10.4]], porta: [11.5], luci: true },
  { w: 32, muro: [[0, '#4c5466'], [1, '#262b38']], tetto: '#3a2a2a', timpano: false, finestre: [[4, 10.4], [10, 10.4], [21.5, 10.4], [27, 10.4]], porta: [15.2], luci: false },
  { w: 22, muro: [[0, '#7a6a55'], [1, '#3b3127']], tetto: '#1f2a3d', timpano: true, finestre: [[3.5, 10.6], [15.5, 10.6]], porta: [9.5], luci: true },
  { w: 30, muro: [[0, '#6a3a32'], [1, '#331b18']], tetto: '#283044', timpano: false, finestre: [[4.5, 10.4], [12, 10.4], [22.5, 10.4]], porta: [17.3], luci: true },
];

// Costruisce tutti i disegni alla risoluzione dello schermo
export function costruisciSprite(s, loghi) {
  const sp = {};
  sp.slitta = [0, 1].map(f => creaSprite(28.5, 14, s, g => slitta(g, f)));
  const combo = [
    ['#f09aa6', '#b8566a', '#1a1a1a', loghi.logo],
    ['#f4f1ea', '#b9b1a0', '#e8879a', loghi.logo],
    ['#2a2a2e', '#0a0a0c', '#f09aa6', loghi.logo],
    ['#d81f3a', '#7a0710', '#ffd27a', loghi.logo],
  ];
  sp.regali = combo.map(([a, b, n, l]) => creaSprite(7.2, 8.6, s, g => regalo(g, a, b, n, l, false)));
  sp.oro = creaSprite(7.2, 8.6, s, g => regalo(g, '#ffe7a0', '#c98f1e', '#fff6dc', loghi.logo, true));
  sp.stella = creaSprite(9, 9, s, g => {
    stellaPath(g, 4.5, 4.7, 4, 1.7);
    g.fillStyle = rad(g, 4.5, 4.5, 0, 4.5, 4.5, 4.2, [[0, '#ffffff'], [.35, '#fff1b8'], [.8, '#ffc23a'], [1, '#e8901a']]); g.fill();
    g.strokeStyle = '#fff8dc'; g.lineWidth = .2; g.stroke();
  });
  sp.caminoCorpo = creaSprite(7, 90, s, g => corpoCamino(g, 90));
  sp.caminoCima = creaSprite(9, 5, s, cappelloCamino);
  sp.campCorpo = creaSprite(12, 100, s, g => corpoCampanile(g, 100));
  sp.campCima = creaSprite(14, 28, s, g => cimaCampanile(g));
  sp.case = CASE.map(v => creaSprite(v.w, 19.5, s, g => casa(g, v, s)));
  sp.neve = creaSprite(40, 8, s, tileNeve);
  sp.pupazzo = [false, true].map(l => creaSprite(8, 12, s, g => pupazzo(g, l)));
  sp.palla = creaSprite(4.4, 4.4, s, g => { g.fillStyle = rad(g, 2.8, 1.6, .1, 2.2, 2.2, 2, [[0, '#fff'], [.7, '#e2ebf7'], [1, '#9fb3d1']]); cerchio(g, 2.2, 2.2, 2); });
  sp.nuvola = [false, true].map(l => creaSprite(24, 14, s, g => nuvola(g, l)));
  sp.bug = creaSprite(8, 7.2, s, g => bug(g, s));
  sp.virus = creaSprite(8, 8, s, g => virus(g, s));
  sp.glow = {
    oro: creaGlow(s, '255,205,110', 12), caldo: creaGlow(s, '255,150,70', 12), bianco: creaGlow(s, '220,235,255', 12),
    verde: creaGlow(s, '110,255,170', 12), rosa: creaGlow(s, '255,80,150', 12), rosso: creaGlow(s, '255,70,60', 12), blu: creaGlow(s, '110,180,255', 12),
  };
  return sp;
}
