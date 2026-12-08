// Logica e disegno della partita.
import * as Audio from './audio.js';
import { costruisciSprite, CASE } from './sprite.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const PENALITA = 50;

export class Gioco {
  constructor({ fg, joy, loghi, durata, auto, hud, onFine }) {
    this.fg = fg; this.ctx = fg.getContext('2d');
    this.joy = joy; this.loghi = loghi; this.durata = durata; this.auto = auto; this.hud = hud; this.onFine = onFine;
    this.tasti = {};
    addEventListener('keydown', e => { this.tasti[e.key] = true; if (e.key.startsWith('Arrow')) e.preventDefault(); });
    addEventListener('keyup', e => { this.tasti[e.key] = false; });
    this.stato = 'fermo';
    this.scroll = 0;
    this.dimensiona();
  }

  dimensiona() {
    const cw = innerWidth, ch = innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.fg.width = Math.round(cw * this.dpr); this.fg.height = Math.round(ch * this.dpr);
    const asp = cw / ch;
    const vecchioH = this.H, vecchioYG = this.yG;
    this.asp = asp;
    this.H = Math.max(100, 72 / asp);
    this.W = this.H * asp;
    this.u = ch / this.H;
    this.yG = this.H - 4;            // linea del terreno innevato
    this.cielo = asp < 1 ? 15 : 11;  // spazio libero sotto l'HUD
    this.scSl = asp < 1 ? .8 : 1;    // grandezza della slitta
    this.vScala = asp < 1 ? .86 : 1; // in verticale il mondo scorre un po' più piano
    this.sp = costruisciSprite(this.u * this.dpr, this.loghi);
    if (this.sl && vecchioH) {
      const k = this.H / vecchioH;
      this.sl.y *= k;
      this.ents.forEach(e => {
        if (e.yTop !== undefined) e.yTop = this.yG - (vecchioYG - e.yTop) * k;
        else { e.y *= k; if (e.y0 !== undefined) e.y0 *= k; }
      });
      this.limitaSlitta();
    }
  }

  // ------------------------------------------------------------ partita
  avvia(saltaA = 0) {
    this.t = -3.2;               // conto alla rovescia 3-2-1
    this.ultimoConto = 4;
    this.punti = 0; this.regali = 0; this.combo = 0; this.molt = 1;
    this.ents = []; this.part = []; this.scritte = []; this.case = [];
    this.fiocchi = Array.from({ length: 70 }, (_, i) => ({ x: rnd(0, this.W), y: rnd(0, this.H), r: i < 9 ? rnd(.9, 1.8) : rnd(.15, .55), f: rnd(.4, 1.3), o: rnd(0, 6), sfocato: i < 9 }));
    this.sl = { x: -20, y: this.H * .42, vx: 0, vy: 0, scudo: 0, inv: 0, lento: 0, frame: 0 };
    this.scuoti = 0; this.velocita = 0;
    // i primi ostacoli di ogni tipo arrivano in proporzione alla durata (tempi pensati per 150 secondi)
    const k = this.durata / 150;
    this.timer = { regalo: 1, camino: 2.2, nuvola: 14 * k, pupazzo: 32 * k, bug: 50 * k, stella: rnd(22, 28) * k };
    this.stelleDate = 0;
    this.finito = false; this.attesaFine = 0;
    let x = -5; while (x < this.W + 40) { const v = Math.floor(Math.random() * CASE.length); this.case.push({ x, v }); x += CASE[v].w + rnd(0, 3); }
    if (saltaA > 0) { this.t = saltaA; this.sl.x = this.xBase(); }
    this.stato = 'gioco';
    this.joy.abilita(true);
    this.hud.suggerimento.classList.remove('via');
    this.aggiornaHud(true);
  }
  pausa() { if (this.stato === 'gioco') { this.stato = 'pausa'; this.joy.abilita(false); Audio.musica(false); } }
  riprendi() { if (this.stato === 'pausa') { this.stato = 'gioco'; this.joy.abilita(true); Audio.musica(true); } }
  ferma() { this.stato = 'fermo'; this.joy.abilita(false); }

  xBase() { return this.asp < 1 ? this.W * .24 : Math.min(this.W * .25, 48); }
  difficolta() { return clamp(this.t / this.durata, 0, 1); }

  // ------------------------------------------------------------ aggiornamento
  aggiorna(dt) {
    if (this.stato !== 'gioco') return;
    this.t += dt;
    const d = this.difficolta();
    const inCorsa = this.t >= 0 && !this.finito;

    // conto alla rovescia
    if (this.t < 0) {
      const n = Math.ceil(-this.t);
      if (n !== this.ultimoConto && n <= 3) { this.ultimoConto = n; this.hud.conto.textContent = n; this.hud.conto.className = ''; Audio.conto(false); }
      this.sl.x += (this.xBase() - this.sl.x) * Math.min(1, dt * 2.2);
    } else if (this.ultimoConto > 0) {
      this.ultimoConto = 0; this.hud.conto.textContent = 'Via!'; this.hud.conto.className = 'via'; Audio.conto(true);
      setTimeout(() => { if (this.hud.conto.textContent === 'Via!') this.hud.conto.textContent = ''; }, 800);
    }
    if (this.joy.usato || this.t > 4 || this.auto) this.hud.suggerimento.classList.add('via');

    // velocità del mondo
    let v = (this.t < 0 ? 14 : 24 + 22 * d) * this.vScala;
    if (this.sl.lento > 0) v *= .55;
    if (this.finito) v *= .6;
    this.velocita += (v - this.velocita) * Math.min(1, dt * 4);
    const dx = this.velocita * dt;
    this.scroll += dx;

    // comandi
    let ix = 0, iy = 0;
    if (this.auto && this.t >= 0) ({ x: ix, y: iy } = this.pilotaAutomatico());
    else {
      ix = this.joy.x; iy = this.joy.y;
      const k = this.tasti;
      if (k.ArrowLeft || k.a || k.A) ix = -1; if (k.ArrowRight || k.d || k.D) ix = 1;
      if (k.ArrowUp || k.w || k.W) iy = -1; if (k.ArrowDown || k.s || k.S) iy = 1;
    }
    const s = this.sl;
    if (this.t >= 0) {
      const vmx = 60, vmy = 60 * Math.max(1, this.H / 100) * .9;
      s.vx += (ix * vmx - s.vx) * Math.min(1, dt * 11);
      s.vy += (iy * vmy - s.vy) * Math.min(1, dt * 11);
      s.x += s.vx * dt; s.y += s.vy * dt;
    }
    this.limitaSlitta();
    s.scudo = Math.max(0, s.scudo - dt); s.inv = Math.max(0, s.inv - dt); s.lento = Math.max(0, s.lento - dt);
    s.frame += dt * (6 + this.velocita * .12);

    // case in primo piano
    this.case.forEach(c => c.x -= dx);
    while (this.case.length && this.case[0].x + CASE[this.case[0].v].w < -10) this.case.shift();
    let ultima = this.case[this.case.length - 1];
    while (ultima.x + CASE[ultima.v].w < this.W + 40) {
      const v2 = Math.floor(Math.random() * CASE.length);
      ultima = { x: ultima.x + CASE[ultima.v].w + rnd(0, 3), v: v2 }; this.case.push(ultima);
    }

    // comparsa di regali e ostacoli
    if (inCorsa) this.genera(dt, d);

    // movimento degli oggetti
    for (const e of this.ents) {
      e.x -= dx;
      switch (e.tipo) {
        case 'regalo': case 'oro': case 'stella': e.fase += dt * 3; break;
        case 'nuvola':
          e.x += e.vx * dt; e.fase += dt; e.y = e.y0 + Math.sin(e.fase * .9) * 3;
          e.lampo -= dt;
          if (e.lampo < -0.25) { e.lampo = rnd(2.2, 3.6); e.saetta = null; }
          if (e.lampo <= 0 && e.lampo > -0.25 && !e.saetta) e.saetta = this.creaSaetta(e);
          break;
        case 'pupazzo':
          if (!e.lanciato && e.x < s.x + 46 && e.x > s.x + 14 && inCorsa) { e.lanciato = true; e.posa = .5; this.lanciaPalla(e); }
          e.posa = Math.max(0, (e.posa || 0) - dt); break;
        case 'palla': e.x += e.vx * dt; e.vy += 38 * dt; e.y += e.vy * dt; e.rot += dt * 6; break;
        case 'bug': {
          e.x += e.vx * dt; e.fase += dt * 5;
          const dy = clamp(s.y - e.y, -1, 1) * 9;
          e.vy += (dy - e.vy) * Math.min(1, dt * 1.5); e.y += e.vy * dt + Math.sin(e.fase) * .08;
          break;
        }
        case 'camino':
          if (Math.random() < dt * 5) this.part.push({ tipo: 'fumo', x: e.x + rnd(-1, 1), y: e.yTop - 1, vx: rnd(-3, 1), vy: rnd(-5, -3), vita: 0, max: rnd(1.4, 2.2), r: rnd(1.5, 2.5) });
          break;
      }
    }
    this.ents = this.ents.filter(e => e.x > -40 && !e.via && !(e.tipo === 'palla' && e.y > this.H + 10));

    // collisioni
    if (inCorsa) this.collisioni();

    // particelle e scritte
    for (const p of this.part) {
      p.vita += dt; p.x += (p.vx - (p.fisso ? 0 : this.velocita)) * dt; p.y += p.vy * dt;
      if (p.tipo === 'fumo') { p.r += dt * 1.4; p.vy *= .99; }
      if (p.g) p.vy += p.g * dt;
    }
    this.part = this.part.filter(p => p.vita < p.max);
    for (const q of this.scritte) { q.vita += dt; q.y -= dt * 9; }
    this.scritte = this.scritte.filter(q => q.vita < 1);

    // scia della slitta
    if (this.t > -2) {
      const k = this.scSl;
      for (let i = 0; i < 2; i++) this.part.push({ tipo: 'scia', x: s.x - 12 * k + rnd(-1, 1), y: s.y + 4.5 * k + rnd(-1, 1), vx: rnd(-6, 0), vy: rnd(-2, 4), vita: 0, max: rnd(.5, .9), r: rnd(.6, 1.3), col: Math.random() < .7 ? 'oro' : 'bianco' });
    }

    // fiocchi vicini
    for (const f of this.fiocchi) {
      f.x -= (this.velocita * (f.sfocato ? 1.3 : .35 * f.f) + 4) * dt; f.y += (6 + 8 * f.f) * dt; f.o += dt;
      if (f.x < -2) { f.x = this.W + 2; f.y = rnd(-5, this.H); }
      if (f.y > this.H + 2) { f.y = -2; f.x = rnd(0, this.W + 20); }
    }
    this.scuoti = Math.max(0, this.scuoti - dt);

    // fine partita
    if (inCorsa) {
      const resto = this.durata - this.t;
      if (resto <= 10 && Math.ceil(resto) !== this.ultimoTic) { this.ultimoTic = Math.ceil(resto); Audio.tic(); }
      if (resto <= 0) { this.finito = true; this.attesaFine = 1.6; Audio.fine(); Audio.musica(false); this.joy.abilita(false); }
    }
    if (this.finito) {
      this.attesaFine -= dt;
      if (this.attesaFine <= 0 && this.stato === 'gioco') { this.stato = 'fermo'; this.onFine({ punti: this.punti, regali: this.regali }); }
    }
    this.aggiornaHud();
  }

  limitaSlitta() {
    const s = this.sl; if (!s) return; const k = this.scSl;
    if (this.t >= 0) s.x = clamp(s.x, 12 * k, this.asp < 1 ? this.W - 15 * k : this.W * .62);
    s.y = clamp(s.y, this.cielo + 5 * k, this.yG - 22);
  }

  // ------------------------------------------------------------ generazione
  genera(dt, d) {
    const T = this.timer, W = this.W, top = this.cielo + 6, bas = this.yG - 25;
    for (const k in T) T[k] -= dt;

    if (T.regalo <= 0) {
      T.regalo = rnd(.75, 1.05) - d * .25;
      const tipo = Math.random(), y0 = rnd(top + 4, bas - 2);
      if (tipo < .5) this.aggiungiRegalo(W + 6, y0, Math.random() < .07);
      else if (tipo < .78) { for (let i = 0; i < 3; i++) this.aggiungiRegalo(W + 6 + i * 10, y0, false); T.regalo += .8; }
      else { const yc = clamp(y0, top + 12, bas - 2); for (let i = 0; i < 5; i++) this.aggiungiRegalo(W + 6 + i * 9, yc - Math.sin(i / 4 * Math.PI) * 12, false); T.regalo += 1.3; }
    }
    if (T.camino <= 0) {
      T.camino = rnd(2.4, 3.1) - d * 1.35;
      const altezzaCielo = this.yG - this.cielo;
      if (d > .15 && Math.random() < .28) {
        const h = altezzaCielo * rnd(.46, .6 + d * .06);
        this.ents.push({ tipo: 'campanile', x: W + 10, yTop: this.yG - h, ostacolo: true });
      } else {
        const h = altezzaCielo * clamp(rnd(.24, .44) + d * .14, .2, .62);
        this.ents.push({ tipo: 'camino', x: W + 8, yTop: this.yG - h, ostacolo: true });
      }
      this.liberaRegali(this.ents[this.ents.length - 1]);
    }
    if (this.t > 12 && T.nuvola <= 0) {
      T.nuvola = rnd(6.5, 8) - d * 3.5;
      const y0 = rnd(this.cielo + 9, this.cielo + (this.yG - this.cielo) * .5);
      this.ents.push({ tipo: 'nuvola', x: W + 14, y: y0, y0, vx: -rnd(6, 10), fase: rnd(0, 6), lampo: rnd(1, 2.5), saetta: null, ostacolo: true });
    }
    if (this.t > 30 && T.pupazzo <= 0) {
      T.pupazzo = rnd(8, 10) - d * 4.5;
      this.ents.push({ tipo: 'pupazzo', x: W + 8, y: this.yG, lanciato: false });
    }
    if (this.t > 50 && T.bug <= 0) {
      T.bug = rnd(7, 8.5) - d * 4;
      this.ents.push({ tipo: 'bug', virus: Math.random() < .45, x: W + 6, y: rnd(top, bas), vx: -this.velocita * .18 - 4, vy: 0, fase: rnd(0, 6), ostacolo: true });
    }
    if (T.stella <= 0 && this.stelleDate < 5) {
      T.stella = rnd(26, 34); this.stelleDate++;
      this.ents.push({ tipo: 'stella', x: W + 6, y: rnd(top + 4, bas - 6), fase: 0 });
    }
  }
  aggiungiRegalo(x, y, oro) {
    this.ents.push({ tipo: oro ? 'oro' : 'regalo', x, y, v: Math.floor(Math.random() * 4), fase: Math.random() * 6 });
  }
  // sposta o toglie i regali che finirebbero dentro un ostacolo
  liberaRegali(o) {
    const larg = o.tipo === 'campanile' ? 9 : 7;
    for (const e of this.ents) {
      if ((e.tipo === 'regalo' || e.tipo === 'oro') && Math.abs(e.x - o.x) < larg + 2 && e.y > o.yTop - 8) {
        const ny = o.yTop - 10; if (ny > this.cielo + 8) e.y = ny; else e.via = true;
      }
    }
  }
  lanciaPalla(p) {
    const s = this.sl, T = clamp((p.x - s.x) / 34, .8, 1.35);
    const sx = p.x - 2.5, sy = this.yG - 10;
    const tx = s.x + s.vx * T * .4, ty = clamp(s.y + s.vy * T * .3, this.cielo + 5, this.yG - 12);
    // la palla scorre già col mondo verso sinistra: alla sua velocità si somma quella del mondo
    const vx = (tx - sx) / T + this.velocita, vy = (ty - sy - .5 * 38 * T * T) / T;
    this.ents.push({ tipo: 'palla', x: sx, y: sy, vx, vy, rot: 0, ostacolo: true });
  }
  creaSaetta(n) {
    const pts = []; let x = n.x + rnd(-3, 3), y = n.y + 4;
    const fine = Math.min(this.yG - 2, y + rnd(18, 28));
    pts.push([x, y]); while (y < fine) { y += rnd(2.5, 4); x += rnd(-2.2, 2.2); pts.push([x - n.x, y]); }
    pts[0][0] -= n.x;
    Audio.tic();
    return pts;
  }

  // ------------------------------------------------------------ collisioni
  cerchiSlitta() {
    const s = this.sl, k = this.scSl;
    return [[s.x - 7.7 * k, s.y + .8 * k, 3.3 * k], [s.x - 7.2 * k, s.y - 3.4 * k, 1.3 * k], [s.x + 2.4 * k, s.y + 1.6 * k, 2.1 * k], [s.x + 8.4 * k, s.y + .6 * k, 2.1 * k]];
  }
  collisioni() {
    const cs = this.cerchiSlitta(), s = this.sl;
    const tocca = (x, y, r) => cs.some(([cx, cy, cr]) => (cx - x) ** 2 + (cy - y) ** 2 < (cr + r) ** 2);
    const toccaRett = (x0, y0, x1, y1) => cs.some(([cx, cy, cr]) => { const nx = clamp(cx, x0, x1), ny = clamp(cy, y0, y1); return (cx - nx) ** 2 + (cy - ny) ** 2 < cr * cr; });
    for (const e of this.ents) {
      if (e.via) continue;
      switch (e.tipo) {
        case 'regalo': case 'oro': if (tocca(e.x, e.y, 3.7)) this.prendi(e); break;
        case 'stella': if (tocca(e.x, e.y, 3.2)) this.prendi(e); break;
        case 'camino': if (toccaRett(e.x - 3.1, e.yTop + 1, e.x + 3.1, this.yG)) this.urta(e, false); break;
        case 'campanile': if (toccaRett(e.x - 5.4, e.yTop + 10, e.x + 5.4, this.yG) || toccaRett(e.x - 2.6, e.yTop + 3, e.x + 2.6, e.yTop + 10)) this.urta(e, false); break;
        case 'nuvola':
          if (tocca(e.x - 4, e.y + 1, 3.6) || tocca(e.x + 3, e.y, 4) || tocca(e.x + 7.5, e.y + 1.5, 2.6)) this.urta(e, false);
          else if (e.saetta && e.lampo <= 0) for (const [px, py] of e.saetta) if (tocca(e.x + px, py, 1)) { this.urta(e, false); break; }
          break;
        case 'palla': if (tocca(e.x, e.y, 1.8)) this.urta(e, true); break;
        case 'bug': if (tocca(e.x, e.y, 2.6)) this.urta(e, true); break;
      }
    }
  }
  prendi(e) {
    e.via = true;
    if (e.tipo === 'stella') {
      this.sl.scudo = 5; Audio.stella();
      this.scritta(e.x, e.y - 4, 'SCUDO!', '#ffe08a', 5);
      this.esplosione(e.x, e.y, 26, ['oro', 'bianco']);
      return;
    }
    this.combo++; const prima = this.molt;
    this.molt = 1 + Math.min(4, Math.floor(this.combo / 5));
    const val = (e.tipo === 'oro' ? 50 : 10) * this.molt;
    this.punti += val; this.regali++;
    if (e.tipo === 'oro') { Audio.oro(); this.esplosione(e.x, e.y, 24, ['oro', 'bianco']); }
    else { Audio.regalo(this.molt); this.esplosione(e.x, e.y, 10, ['oro']); }
    this.scritta(e.x, e.y - 4, '+' + val, e.tipo === 'oro' ? '#ffe08a' : '#ffffff', e.tipo === 'oro' ? 5 : 4);
    if (this.molt > prima) { this.scritta(this.sl.x, this.sl.y - 9, 'x' + this.molt + '!', '#ffd27a', 5.5); this.hud.molt.classList.remove('pop'); void this.hud.molt.offsetWidth; this.hud.molt.classList.add('pop'); }
  }
  urta(e, distruggi) {
    const s = this.sl;
    if (s.scudo > 0) {
      if (distruggi || e.tipo === 'nuvola') { e.via = true; this.esplosione(e.x, e.y ?? s.y, 16, ['oro', 'bianco']); Audio.scudoColpo(); }
      return;
    }
    if (s.inv > 0) return;
    if (distruggi) e.via = true;
    this.punti = Math.max(0, this.punti - PENALITA);
    this.combo = 0; this.molt = 1;
    s.inv = 1.4; s.lento = .9; this.scuoti = .35;
    s.vx = -25;
    Audio.urto();
    this.esplosione(s.x - 4, s.y, 18, ['bianco', 'rosso']);
    this.scritta(s.x, s.y - 8, '-' + PENALITA, '#ff8a7a', 5);
    if (navigator.vibrate) try { navigator.vibrate(60); } catch { }
  }
  esplosione(x, y, n, colori) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(8, 26);
      this.part.push({ tipo: 'scintilla', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 14, vita: 0, max: rnd(.4, .8), r: rnd(.5, 1.2), col: colori[i % colori.length], fisso: true });
    }
  }
  scritta(x, y, testo, col, dim) { this.scritte.push({ x, y, testo, col, dim, vita: 0 }); }

  // ------------------------------------------------------------ pilota automatico (solo per le prove)
  pilotaAutomatico() {
    const s = this.sl; let meta = null, best = 1e9;
    for (const e of this.ents) {
      if ((e.tipo === 'regalo' || e.tipo === 'oro' || e.tipo === 'stella') && e.x > s.x - 4 && e.x < s.x + 55) {
        const d = e.x - s.x + Math.abs(e.y - s.y) * .6; if (d < best) { best = d; meta = e; }
      }
    }
    let ty = meta ? meta.y : (this.cielo + this.yG) * .4, tx = this.xBase();
    for (const e of this.ents) {
      if (!e.ostacolo || e.x < s.x - 14 || e.x > s.x + 34) continue;
      if (e.tipo === 'camino' || e.tipo === 'campanile') { if (ty > e.yTop - 10) ty = e.yTop - 11; }
      else if (Math.abs(e.y - ty) < 11) ty = e.y > (this.cielo + this.yG) / 2 ? e.y - 13 : e.y + 13;
    }
    return { x: clamp((tx - s.x) / 8, -1, 1), y: clamp((ty - s.y) / 5, -1, 1) };
  }

  // ------------------------------------------------------------ HUD
  aggiornaHud(forza) {
    const h = this.hud, resto = Math.max(0, Math.ceil(this.durata - Math.max(0, this.t)));
    const testoT = Math.floor(resto / 60) + ':' + String(resto % 60).padStart(2, '0');
    if (forza || testoT !== this._t) { h.tempo.textContent = testoT; this._t = testoT; h.tempo.classList.toggle('ultimi', resto <= 10 && this.t > 0); }
    h.barra.style.transform = `scaleX(${clamp(1 - Math.max(0, this.t) / this.durata, 0, 1)})`;
    if (forza || this.punti !== this._p) { h.punti.textContent = this.punti.toLocaleString('it-IT'); this._p = this.punti; }
    if (forza || this.molt !== this._m) { h.molt.hidden = this.molt < 2; h.molt.textContent = 'x' + this.molt; this._m = this.molt; }
    const sc = this.sl.scudo;
    h.scudo.hidden = !(sc > 0); if (sc > 0) h.scudoBarra.style.width = (sc / 5 * 100) + '%';
  }

  // ------------------------------------------------------------ disegno
  disegna(tempo) {
    const g = this.ctx, k = this.u * this.dpr;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.fg.width, this.fg.height);
    if (this.stato === 'fermo') return;
    const sh = this.scuoti > 0 ? this.scuoti * 2.2 : 0;
    g.setTransform(k, 0, 0, k, rnd(-sh, sh) * k, rnd(-sh, sh) * k);
    const sp = this.sp, img = (o, x, y, ax = .5, ay = .5, sc = 1) => g.drawImage(o.c, x - o.w * sc * ax, y - o.h * sc * ay, o.w * sc, o.h * sc);
    const glow = (col, x, y, size, a = 1) => { g.globalAlpha = a; img(sp.glow[col], x, y, .5, .5, size / 12); g.globalAlpha = 1; };
    const glowE = (col, x, y, w, h, a = 1) => { g.globalAlpha = a; g.drawImage(sp.glow[col].c, x - w / 2, y - h / 2, w, h); g.globalAlpha = 1; };

    // camini e campanili (dietro le case)
    for (const e of this.ents) {
      if (e.tipo === 'camino') {
        const h = this.yG - e.yTop - 3.5;
        g.drawImage(sp.caminoCorpo.c, 0, 0, sp.caminoCorpo.c.width, sp.caminoCorpo.c.height * Math.min(1, h / 90), e.x - 3.5, e.yTop + 3.5, 7, Math.min(h, 90));
        img(sp.caminoCima, e.x, e.yTop, .5, 0);
      } else if (e.tipo === 'campanile') {
        const h = this.yG - e.yTop - 27;
        g.drawImage(sp.campCorpo.c, 0, 0, sp.campCorpo.c.width, sp.campCorpo.c.height * Math.min(1, h / 100), e.x - 6, e.yTop + 27, 12, Math.min(h, 100));
        img(sp.campCima, e.x, e.yTop - .4, .5, 0);
        g.globalCompositeOperation = 'lighter';
        glow('caldo', e.x, e.yTop + 18, 9, .5 + .15 * Math.sin(tempo * 3));
        glow('oro', e.x, e.yTop + .5, 6, .8);
        g.globalCompositeOperation = 'source-over';
      }
    }
    // fumo
    for (const p of this.part) if (p.tipo === 'fumo') { glow('bianco', p.x, p.y, p.r * 3.2, .22 * (1 - p.vita / p.max)); }
    // case
    for (const c of this.case) { const o = sp.case[c.v]; g.drawImage(o.c, c.x, this.yG - 18.6, o.w, o.h); }
    // luci delle finestre e delle lucine, con il riflesso caldo sulla neve
    g.globalCompositeOperation = 'lighter';
    const COL = ['rosso', 'oro', 'verde', 'blu'];
    for (const c of this.case) {
      const v = CASE[c.v], y0 = this.yG - 18.6;
      if (c.x > this.W + 2 || c.x + v.w < -2) continue;
      for (const [fx, fy] of v.finestre) {
        const cx = c.x + fx + 1.5;
        glow('caldo', cx, y0 + fy + 1.65, 9, .32 + .05 * Math.sin(tempo * 2 + fx));
        glowE('caldo', cx, this.yG + 1.4, 11, 3.2, .35);
      }
      if (v.porta) glowE('caldo', c.x + v.porta[0] + 1.5, this.yG + 1.2, 7, 2.2, .25);
      if (v.luci) { let i = 0; for (let x = .5; x < v.w; x += 1.6, i++) glow(COL[i % 4], c.x + x, y0 + 9.65 + Math.sin(x * 1.9) * .25, 3.4, .45 + .3 * Math.sin(tempo * 3 + i * 1.7 + c.x)); }
    }
    g.globalCompositeOperation = 'source-over';
    // neve a terra
    const off = -(this.scroll % 40);
    for (let x = off - 40; x < this.W + 40; x += 40) g.drawImage(sp.neve.c, x, this.yG - .6, 40.2, this.H - this.yG + 1);
    // pupazzi
    for (const e of this.ents) if (e.tipo === 'pupazzo') img(sp.pupazzo[e.posa > 0 ? 1 : 0], e.x, this.yG + .4, .5, 1);
    // regali e stelle
    g.globalCompositeOperation = 'lighter';
    for (const e of this.ents) {
      if (e.tipo === 'oro') glow('oro', e.x, e.y, 20 + Math.sin(e.fase * 2) * 2.5, .9);
      else if (e.tipo === 'regalo') glow('caldo', e.x, e.y, 14, .35);
      else if (e.tipo === 'stella') { glow('oro', e.x, e.y, 20 + Math.sin(e.fase * 3) * 3, 1); glow('bianco', e.x, e.y, 9, .8); }
    }
    g.globalCompositeOperation = 'source-over';
    for (const e of this.ents) {
      if (e.tipo === 'regalo' || e.tipo === 'oro') {
        const b = Math.sin(e.fase) * .7;
        g.save(); g.translate(e.x, e.y + b); g.rotate(Math.sin(e.fase * .8) * .08);
        img(e.tipo === 'oro' ? sp.oro : sp.regali[e.v], 0, 0, .5, .55, e.tipo === 'oro' ? 1.5 : 1.35); g.restore();
      } else if (e.tipo === 'stella') {
        g.save(); g.translate(e.x, e.y); g.rotate(Math.sin(e.fase) * .25);
        g.strokeStyle = 'rgba(255,220,140,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(1, 0); g.quadraticCurveTo(8, 2, 16, -1); g.stroke();
        img(sp.stella, 0, 0); g.restore();
      }
    }
    // nuvole e fulmini
    for (const e of this.ents) {
      if (e.tipo !== 'nuvola') continue;
      const carica = e.lampo < .6 && e.lampo > 0 && Math.sin(tempo * 40) > 0;
      img(sp.nuvola[(e.lampo <= 0 && e.lampo > -.25) || carica ? 1 : 0], e.x, e.y, .5, .55);
      if (e.saetta && e.lampo <= 0) {
        g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = 'rgba(160,190,255,.45)'; g.lineWidth = 2.2; g.beginPath(); e.saetta.forEach(([px, py], i) => i ? g.lineTo(e.x + px, py) : g.moveTo(e.x + px, py)); g.stroke();
        g.strokeStyle = '#ffffff'; g.lineWidth = .6; g.stroke();
        glow('blu', e.x, e.y + 3, 30, .7);
        g.restore();
      }
    }
    // palle di neve e bug
    for (const e of this.ents) {
      if (e.tipo === 'palla') { g.save(); g.translate(e.x, e.y); g.rotate(e.rot); img(sp.palla, 0, 0); g.restore(); }
      else if (e.tipo === 'bug') {
        g.globalCompositeOperation = 'lighter'; glow(e.virus ? 'rosa' : 'verde', e.x, e.y, 13, .55 + .2 * Math.sin(e.fase)); g.globalCompositeOperation = 'source-over';
        g.save(); g.translate(e.x, e.y); g.rotate(Math.sin(e.fase) * .15); img(e.virus ? sp.virus : sp.bug, 0, 0); g.restore();
      }
    }
    // scia
    g.globalCompositeOperation = 'lighter';
    for (const p of this.part) if (p.tipo === 'scia') glow(p.col, p.x, p.y, p.r * 4, (1 - p.vita / p.max) * .8);
    g.globalCompositeOperation = 'source-over';
    // slitta
    const s = this.sl, kk = this.scSl;
    const visibile = !(s.inv > 0 && Math.floor(tempo * 14) % 2 === 0);
    if (s.scudo > 0) {
      const lamp = s.scudo < 1.5 && Math.floor(tempo * 8) % 2 === 0;
      if (!lamp) {
        g.globalCompositeOperation = 'lighter'; glow('oro', s.x, s.y, 40 * kk, .55 + .15 * Math.sin(tempo * 6)); g.globalCompositeOperation = 'source-over';
        g.strokeStyle = `rgba(255,220,140,${.55 + .25 * Math.sin(tempo * 6)})`; g.lineWidth = .5;
        g.beginPath(); g.ellipse(s.x, s.y + .5, 17 * kk, 9.5 * kk, 0, 0, Math.PI * 2); g.stroke();
      }
    }
    if (visibile) {
      g.globalCompositeOperation = 'lighter'; glow('caldo', s.x - 6 * kk, s.y + 3 * kk, 16 * kk, .35); glow('bianco', s.x - 4 * kk, s.y - 3 * kk, 22 * kk, .12); g.globalCompositeOperation = 'source-over';
      g.save(); g.translate(s.x, s.y); g.rotate(clamp(s.vy / 60, -1, 1) * .12);
      img(sp.slitta[Math.floor(s.frame) % 2], 0, 0, .5, .5, kk); g.restore();
      g.globalCompositeOperation = 'lighter'; glow('oro', s.x - 1.2 * kk, s.y + 1.2 * kk, 7 * kk, .75 + .2 * Math.sin(tempo * 9)); g.globalCompositeOperation = 'source-over';
    }
    // scintille
    g.globalCompositeOperation = 'lighter';
    for (const p of this.part) if (p.tipo === 'scintilla') glow(p.col, p.x, p.y, p.r * 3.5, 1 - p.vita / p.max);
    g.globalCompositeOperation = 'source-over';
    // fiocchi vicini
    g.fillStyle = 'rgba(235,242,255,.85)';
    for (const f of this.fiocchi) {
      if (f.sfocato) { g.globalAlpha = .16; g.drawImage(sp.glow.bianco.c, f.x - f.r * 5, f.y - f.r * 5, f.r * 10, f.r * 10); continue; }
      g.globalAlpha = .35 + .5 * f.f / 1.3; g.beginPath(); g.arc(f.x + Math.sin(f.o) * .8, f.y, f.r, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    // scritte dei punti
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const q of this.scritte) {
      g.globalAlpha = 1 - q.vita; g.font = `800 ${q.dim}px Inter, sans-serif`;
      g.lineWidth = .7; g.strokeStyle = 'rgba(5,14,38,.85)'; g.strokeText(q.testo, q.x, q.y); g.fillStyle = q.col; g.fillText(q.testo, q.x, q.y);
    }
    g.globalAlpha = 1;
  }
}
