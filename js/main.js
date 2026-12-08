// Collega schermate, gioco, classifica e audio.
import { AMBIENTE, DURATA, DEBUG } from './config.js';
import * as Audio from './audio.js';
import * as Classifica from './classifica.js';
import { creaScena } from './scena.js';
import { creaJoystick } from './joystick.js';
import { Gioco } from './gioco.js';
import { creaBiglietto, condividiBiglietto } from './biglietto.js';

const $ = id => document.getElementById(id);
const SCHERMI = ['s-start', 's-game', 's-end', 's-board'];
let schermo = 's-start', precedente = 's-start';
let giocatore = { nome: '', cognome: '' };
let ultimo = null; // ultima partita: { punti, regali, posto }
const anno = (() => { const d = new Date(); return d.getMonth() >= 9 ? d.getFullYear() + 1 : d.getFullYear(); })();

// ---------- caricamento loghi ----------
const caricaImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(i); i.src = src; });
const loghi = Object.fromEntries(await Promise.all(Object.entries({
  logo: 'assets/loghi/logo-512.png',
}).map(async ([k, v]) => [k, await caricaImg(v)])));

// ---------- scena e gioco ----------
let scena = null;
try { scena = creaScena($('bg')); } catch (e) { console.error(e); }
if (!scena) document.body.style.background = 'linear-gradient(#020818,#0d2a4a)';
if (scena) { scena.scala = innerWidth * innerHeight * (devicePixelRatio || 1) ** 2 > 2.5e6 ? .6 : .8; scena.dimensiona(); }

const joy = creaJoystick($('s-game'), $('joy'));
const gioco = new Gioco({
  fg: $('fg'), joy, loghi, durata: DURATA, auto: DEBUG.auto,
  hud: { punti: $('h-punti'), molt: $('h-molt'), tempo: $('h-tempo'), barra: $('h-barra'), scudo: $('h-scudo'), scudoBarra: $('h-scudo-b'), conto: $('conto'), suggerimento: $('suggerimento') },
  onFine: fineParita,
});

if (AMBIENTE === 'test') $('badge-test').hidden = false;
$('e-anno').textContent = anno;
document.querySelectorAll('.anno-msg').forEach(e => e.textContent = anno);

// ---------- schermate ----------
function mostra(id) {
  if (id !== schermo) precedente = schermo;
  schermo = id;
  SCHERMI.forEach(s => $(s).hidden = s !== id);
  document.body.classList.toggle('in-gioco', id === 's-game');
  $('luna-slitta').style.display = id === 's-game' ? 'none' : 'block';
  posizionaSlittaLuna();
}
function luna() {
  const asp = innerWidth / innerHeight;
  if (schermo === 's-game') return asp < 1 ? [asp * .5 * .45, .37] : [asp * .5 * .6, .3];
  if (asp > 1 && innerHeight <= 560) return [-asp * .25, .3]; // telefono in orizzontale: sopra il titolo
  return [0, asp < 1 ? .33 : .3];
}
function posizionaSlittaLuna() {
  const [mx, my] = luna(), el = $('luna-slitta');
  el.style.left = (innerWidth / 2 + mx * innerHeight) + 'px';
  el.style.top = (innerHeight / 2 - my * innerHeight) + 'px';
}

// ---------- audio ----------
const ICONA_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
const ICONA_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
function iconeAudio() { document.querySelectorAll('.b-audio').forEach(b => { b.innerHTML = Audio.eMuto() ? ICONA_OFF : ICONA_ON; b.setAttribute('aria-label', Audio.eMuto() ? 'Attiva audio' : 'Disattiva audio'); }); }
document.querySelectorAll('.b-audio').forEach(b => b.addEventListener('click', () => { Audio.init(); Audio.setMuto(!Audio.eMuto()); iconeAudio(); }));
iconeAudio();

// ---------- schermata iniziale ----------
const bello = s => s.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
try { const g = JSON.parse(localStorage.getItem('pap-giocatore')); if (g) { $('in-nome').value = g.nome || ''; $('in-cognome').value = g.cognome || ''; } } catch { }
$('in-nome').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('in-cognome').focus(); } });
['in-nome', 'in-cognome'].forEach(id => $(id).addEventListener('input', () => { $('err-start').textContent = ''; }));
$('f-start').addEventListener('submit', e => {
  e.preventDefault();
  const nome = bello($('in-nome').value), cognome = bello($('in-cognome').value);
  if (nome.length < 2 || cognome.length < 2) { $('err-start').textContent = 'Scrivi nome e cognome per entrare in classifica.'; (nome.length < 2 ? $('in-nome') : $('in-cognome')).focus(); return; }
  giocatore = { nome, cognome };
  try { localStorage.setItem('pap-giocatore', JSON.stringify(giocatore)); } catch { }
  document.activeElement && document.activeElement.blur();
  iniziaPartita();
});

let wakeLock = null;
async function iniziaPartita() {
  Audio.init(); Audio.musica(true);
  const de = document.documentElement, ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
  // schermo intero e schermo sempre acceso: richiesti senza aspettare, così l'avvio non si blocca mai
  if (!ios && matchMedia('(pointer:coarse)').matches && de.requestFullscreen && !document.fullscreenElement) { try { de.requestFullscreen({ navigationUI: 'hide' }).catch(() => { }); } catch { } }
  try { navigator.wakeLock?.request('screen').then(w => { wakeLock = w; }).catch(() => { }); } catch { }
  $('pausa').hidden = true;
  mostra('s-game');
  setTimeout(() => { ridimensiona(); gioco.avvia(DEBUG.inizio); }, 60);
}

// ---------- pausa ----------
$('b-pausa').addEventListener('click', () => { gioco.pausa(); $('pausa').hidden = false; });
$('b-riprendi').addEventListener('click', () => { $('pausa').hidden = true; gioco.riprendi(); });
$('b-esci').addEventListener('click', () => { $('pausa').hidden = true; gioco.ferma(); Audio.musica(false); rilascia(); mostra('s-start'); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && gioco.stato === 'gioco') { gioco.pausa(); $('pausa').hidden = false; }
  if (document.hidden) Audio.musica(false);
});
function rilascia() { try { wakeLock && wakeLock.release(); } catch { } wakeLock = null; }

// ---------- fine partita ----------
async function fineParita({ punti, regali }) {
  rilascia();
  const k = Classifica.chiaveGiocatore(giocatore.nome, giocatore.cognome);
  let posto = '', record = false;
  try {
    const prima = await Classifica.elenco();
    const prec = prima.find(r => Classifica.chiaveGiocatore(r.nome, r.cognome) === k);
    record = !!prec && punti > prec.punti;
    await Classifica.salva({ ...giocatore, punti, regali });
    const dopo = await Classifica.elenco();
    const i = dopo.findIndex(r => Classifica.chiaveGiocatore(r.nome, r.cognome) === k);
    posto = `${i + 1}° su ${dopo.length}`;
  } catch (e) { console.error(e); posto = 'classifica non raggiungibile'; }
  mostraFine({ punti, regali, posto, record });
}
function mostraFine({ punti, regali, posto, record }) {
  ultimo = { punti, regali, posto };
  $('e-nome').textContent = `${giocatore.nome} ${giocatore.cognome}`;
  $('e-punti').textContent = `${punti.toLocaleString('it-IT')} punti`;
  $('e-regali').textContent = `${regali} regali`;
  $('e-posto').textContent = posto;
  $('e-record').hidden = !record;
  mostra('s-end');
  $('s-end').scrollTop = 0;
  setTimeout(() => { if (schermo === 's-end' && !Audio.eMuto()) Audio.musica(true); }, 2500);
}
const PALLINE = [
  { x: 4, len: 54, c1: '#f09aa6', c2: '#a8475c', sz: 84, logo: 'logo', h: 46 },
  { x: 26, len: 124, c1: '#e8b84a', c2: '#8a5f12', sz: 70, logo: 'logo', h: 38 },
  { x: 54, len: 104, c1: '#f4f1ea', c2: '#9aa6b8', sz: 74, logo: 'logo', h: 40 },
  { x: 74, len: 40, c1: '#2a2a2e', c2: '#050506', sz: 80, logo: 'logo', h: 44 },
];
$('palline').innerHTML = PALLINE.map((p, i) => `<div class="pallina oscilla" style="left:${p.x}%;width:${p.sz}px;height:${p.len + p.sz + 14}px;animation-delay:${-i * 1.3}s">
  <div class="filo" style="height:${p.len}px"></div><div class="tappo" style="top:${p.len}px"></div>
  <div class="sfera" style="top:${p.len + 10}px;width:${p.sz}px;height:${p.sz}px;background:radial-gradient(circle at 38% 35%,${p.c1} 0,${p.c1} 35%,${p.c2} 100%);box-shadow:0 0 26px ${p.c1}66">
  <div class="etichetta" style="width:${Math.round(p.sz * .62)}px;height:${Math.round(p.sz * .62)}px"><img src="${loghi[p.logo].src}" alt="" style="height:${p.h}px;max-width:${Math.round(p.sz * .5)}px"></div></div></div>`).join('');

$('b-ancora').addEventListener('click', () => iniziaPartita());
$('b-salva').addEventListener('click', async () => {
  if (!ultimo || !scena) return;
  const b = $('b-salva'), testo = b.innerHTML; b.disabled = true; b.lastChild.textContent = 'Preparo il biglietto…';
  try {
    const c = await creaBiglietto({ scena, loghi, anno });
    await condividiBiglietto(c);
  } catch (e) { console.error(e); }
  b.innerHTML = testo; b.disabled = false;
});

// ---------- classifica ----------
document.querySelectorAll('[data-vai="classifica"]').forEach(b => b.addEventListener('click', apriClassifica));
async function apriClassifica() {
  mostra('s-board');
  const lista = $('board-lista');
  $('board-sub').textContent = AMBIENTE === 'test' ? 'CLASSIFICA DI PROVA' : 'LE CLIENTI DI PRÊT À PORTER A POIS';
  $('b-svuota').hidden = AMBIENTE !== 'test';
  lista.innerHTML = '<li class="vuota">Carico la classifica…</li>';
  try {
    const righe = await Classifica.elenco();
    const io = Classifica.chiaveGiocatore(giocatore.nome, giocatore.cognome);
    lista.innerHTML = righe.length ? righe.slice(0, 200).map((r, i) => {
      const mio = Classifica.chiaveGiocatore(r.nome, r.cognome) === io;
      const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      return `<li class="${mio ? 'io' : ''}"><span class="pos">${i + 1}</span><span class="nm">${esc(r.nome)} ${esc(r.cognome)}</span><span class="pt">${Number(r.punti).toLocaleString('it-IT')}</span></li>`;
    }).join('') : '<li class="vuota">Nessuno ha ancora giocato: sii il primo!</li>';
    lista.querySelector('.io')?.scrollIntoView({ block: 'center' });
  } catch (e) { lista.innerHTML = '<li class="vuota">Classifica non raggiungibile. Riprova tra poco.</li>'; }
}
$('b-indietro').addEventListener('click', () => mostra(precedente === 's-board' ? 's-start' : precedente));
$('b-svuota').addEventListener('click', async () => {
  if (!confirm('Svuotare la classifica di prova? I punteggi di prova verranno cancellati.')) return;
  await Classifica.svuota(); apriClassifica();
});

// ---------- ciclo principale ----------
let ultimoT = performance.now(), sMenu = 0, campioni = [], ultimoControllo = 0;
function ridimensiona() { if (scena) scena.dimensiona(); gioco.dimensiona(); posizionaSlittaLuna(); }
let timerResize = 0;
addEventListener('resize', () => { clearTimeout(timerResize); timerResize = setTimeout(ridimensiona, 120); });

function ciclo(now) {
  const dt = Math.min(.05, (now - ultimoT) / 1000); ultimoT = now;
  const inGioco = schermo === 's-game';
  if (inGioco) { if (DEBUG.passi) for (let i = 0; i < DEBUG.passi; i++) gioco.aggiorna(1 / 60); else gioco.aggiorna(dt); }
  else sMenu += dt * .03;
  if (scena) scena.disegna(now / 1000, inGioco ? gioco.scroll / gioco.H : sMenu, luna());
  gioco.disegna(now / 1000);
  // qualità automatica: se il telefono fatica, abbassa la risoluzione dello sfondo
  if (inGioco && scena && gioco.stato === 'gioco') {
    campioni.push(dt);
    if (now - ultimoControllo > 1500 && campioni.length > 30) {
      const media = campioni.reduce((a, b) => a + b, 0) / campioni.length;
      if (media > .024 && scena.scala > .34) { scena.scala = Math.max(.34, scena.scala - .1); scena.dimensiona(); }
      else if (media < .0155 && scena.scala < .7) { scena.scala = Math.min(.7, scena.scala + .05); scena.dimensiona(); }
      campioni = []; ultimoControllo = now;
    }
  }
  requestAnimationFrame(ciclo);
}
requestAnimationFrame(ciclo);

// ---------- strumenti di prova ----------
if (DEBUG.fine) { giocatore = { nome: 'Mario', cognome: 'Rossi' }; mostraFine({ punti: 1240, regali: 42, posto: '4° su 58', record: true }); }
else if (DEBUG.auto) {
  giocatore = { nome: 'Pilota', cognome: 'Automatico' }; mostra('s-game');
  setTimeout(() => { ridimensiona(); gioco.avvia(DEBUG.inizio); for (let i = 0; i < DEBUG.pre * 60; i++) gioco.aggiorna(1 / 60); }, 60);
}
else mostra('s-start');
window.__gioco = gioco;
