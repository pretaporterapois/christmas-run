// "Salva il biglietto": crea un'immagine 1080x1920 con gli auguri, il nome e il punteggio.
const W = 1080, H = 1920;
const PALLINE = [
  { x: 150, len: 140, c1: '#f09aa6', c2: '#a8475c', r: 112, logo: 'logo', h: 132 },
  { x: 390, len: 300, c1: '#e8b84a', c2: '#8a5f12', r: 96, logo: 'logo', h: 114 },
  { x: 690, len: 250, c1: '#f4f1ea', c2: '#9aa6b8', r: 100, logo: 'logo', h: 120 },
  { x: 930, len: 110, c1: '#2a2a2e', c2: '#050506', r: 106, logo: 'logo', h: 126 },
];

function spaziato(g, testo, x, y, spazio) {
  const larg = [...testo].reduce((s, ch) => s + g.measureText(ch).width + spazio, -spazio);
  let cx = x - larg / 2;
  for (const ch of testo) { g.fillText(ch, cx, y); cx += g.measureText(ch).width + spazio; }
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function stella(g, cx, cy, R, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); }

// Solo grafica natalizia e messaggio di Prêt à Porter a Pois: niente nome, punteggio o pulsanti.
export async function creaBiglietto({ scena, loghi, anno }) {
  await Promise.all(['400 120px "Great Vibes"', 'italic 500 50px "Playfair Display"', '700 60px "Playfair Display"', '600 30px Inter'].map(f => document.fonts.load(f).catch(() => { })));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');

  // sfondo: la stessa scena notturna del gioco
  const bg = scena.canvas, ow = bg.width, oh = bg.height;
  bg.width = 540; bg.height = 960;
  scena.disegna(8, 3.3, [0, .33]);
  g.drawImage(bg, 0, 0, W, H);
  bg.width = ow; bg.height = oh;
  const vig = g.createRadialGradient(W / 2, H * .45, H * .3, W / 2, H * .45, H * .75);
  vig.addColorStop(0, 'rgba(0,0,8,0)'); vig.addColorStop(1, 'rgba(0,0,8,.55)'); g.fillStyle = vig; g.fillRect(0, 0, W, H);

  // slitta sulla luna
  const svg = document.getElementById('sl');
  if (svg) {
    const s = new XMLSerializer().serializeToString(svg).replace('<g', '<g xmlns="http://www.w3.org/2000/svg"');
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -4 120 44" width="360" height="132">${s}</svg>`);
    await img.decode().catch(() => { });
    if (img.naturalWidth) g.drawImage(img, W / 2 - 215, H * .17 - 80, 360, 132);
  }

  // palline con i loghi
  for (const p of PALLINE) {
    g.strokeStyle = '#d9b04f'; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, 0); g.lineTo(p.x, p.len); g.stroke();
    const capY = p.len, cy = capY + 26 + p.r;
    const tg = g.createLinearGradient(p.x - 30, 0, p.x + 30, 0); tg.addColorStop(0, '#8d6b22'); tg.addColorStop(.5, '#f5d98b'); tg.addColorStop(1, '#a57d26');
    g.fillStyle = tg; rr(g, p.x - 30, capY, 60, 32, 6); g.fill();
    g.save(); g.shadowColor = p.c1; g.shadowBlur = 60;
    const bgr = g.createRadialGradient(p.x - p.r * .3, cy - p.r * .35, p.r * .1, p.x, cy, p.r);
    bgr.addColorStop(0, p.c1); bgr.addColorStop(.4, p.c1); bgr.addColorStop(1, p.c2);
    g.fillStyle = bgr; g.beginPath(); g.arc(p.x, cy, p.r, 0, Math.PI * 2); g.fill(); g.restore();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, cy, p.r * .62, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 8; g.stroke();
    const l = loghi[p.logo];
    if (l && l.naturalWidth) { const mw = p.r * 1.2, k = Math.min(mw / l.naturalWidth, p.h / l.naturalHeight); g.drawImage(l, p.x - l.naturalWidth * k / 2, cy - l.naturalHeight * k / 2, l.naturalWidth * k, l.naturalHeight * k); }
    const hl = g.createRadialGradient(p.x - p.r * .45, cy - p.r * .5, 0, p.x - p.r * .45, cy - p.r * .5, p.r * .4);
    hl.addColorStop(0, 'rgba(255,255,255,.8)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.beginPath(); g.arc(p.x - p.r * .45, cy - p.r * .5, p.r * .4, 0, Math.PI * 2); g.fill();
  }

  // titolo
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.save(); g.shadowColor = 'rgba(255,214,140,.7)'; g.shadowBlur = 50; g.fillStyle = '#fff';
  g.font = '400 190px "Great Vibes", cursive'; g.textAlign = 'center'; g.fillText('Buon Natale', W / 2, 980); g.restore();
  g.save(); g.shadowColor = 'rgba(0,4,20,.95)'; g.shadowBlur = 18;
  g.fillStyle = '#ffd27a'; g.font = '600 36px Inter, sans-serif'; g.textAlign = 'left'; spaziato(g, `E FELICE ${anno}`, W / 2, 1058, 16); g.restore();

  // messaggio ai clienti
  const mx = 70, my = 1150, mw = W - 140, mh = 600;
  g.save(); g.shadowColor = 'rgba(255,200,110,.35)'; g.shadowBlur = 70;
  g.fillStyle = 'rgba(5,14,38,.88)'; rr(g, mx, my, mw, mh, 50); g.fill(); g.restore();
  g.strokeStyle = 'rgba(255,210,122,.85)'; g.lineWidth = 4; rr(g, mx, my, mw, mh, 50); g.stroke();
  g.save(); g.shadowColor = 'rgba(255,210,122,.9)'; g.shadowBlur = 30; g.fillStyle = '#ffd27a'; stella(g, W / 2, my, 44, 18); g.fill(); g.restore();
  g.font = 'italic 500 60px "Playfair Display", Georgia, serif'; g.textAlign = 'center';
  // l'ultima riga ("e shopping.") è in oro
  const righe = ['Il team di Prêt à Porter a Pois', 'augura a tutte le clienti', 'un Natale elegante e un ' + anno, 'pieno di stile, sorrisi', 'e shopping.'];
  righe.forEach((r, i) => {
    g.fillStyle = i === righe.length - 1 ? '#ffd27a' : '#fff';
    g.fillText(r, W / 2, my + 120 + i * 82);
  });
  g.fillStyle = '#ffd27a'; g.font = '600 30px Inter, sans-serif'; g.textAlign = 'left'; spaziato(g, 'PRÊT À PORTER A POIS', W / 2, my + mh - 50, 12);
  const mezza = ([...'PRÊT À PORTER A POIS'].reduce((s, ch) => s + g.measureText(ch).width + 12, -12)) / 2;
  g.fillRect(W / 2 - mezza - 90, my + mh - 61, 66, 2); g.fillRect(W / 2 + mezza + 24, my + mh - 61, 66, 2);

  return c;
}

export async function condividiBiglietto(canvas) {
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  const file = new File([blob], 'auguri-pret-a-porter-a-pois.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Auguri da Prêt à Porter a Pois' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'auguri-pret-a-porter-a-pois.png';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
