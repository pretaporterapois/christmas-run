// Classifica: test e ufficiale sono SEMPRE separate (tabelle o archivi diversi).
import { AMBIENTE, SUPABASE } from './config.js';

const CHIAVE_LOCALE = 'pap-classifica-' + AMBIENTE;
const tabella = () => SUPABASE.tabelle[AMBIENTE];
export const online = () => !!(SUPABASE.url && SUPABASE.chiave);

export const chiaveGiocatore = (nome, cognome) => `${nome} ${cognome}`.trim().toLowerCase().replace(/\s+/g, ' ');

function leggiLocale() { try { return JSON.parse(localStorage.getItem(CHIAVE_LOCALE)) || []; } catch { return []; } }
function scriviLocale(a) { try { localStorage.setItem(CHIAVE_LOCALE, JSON.stringify(a)); } catch { } }

async function sb(percorso, opz = {}) {
  const r = await fetch(`${SUPABASE.url}/rest/v1/${percorso}`, {
    ...opz,
    headers: { apikey: SUPABASE.chiave, Authorization: `Bearer ${SUPABASE.chiave}`, 'Content-Type': 'application/json', ...(opz.headers || {}) },
  });
  if (!r.ok) throw new Error('Classifica non raggiungibile (' + r.status + ')');
  return r.status === 204 || r.headers.get('content-length') === '0' ? null : r.json().catch(() => null);
}

// Tiene solo il punteggio migliore di ogni giocatore
function migliori(righe) {
  const m = new Map();
  for (const r of righe) {
    const k = chiaveGiocatore(r.nome, r.cognome), p = m.get(k);
    if (!p || r.punti > p.punti) m.set(k, r);
  }
  return [...m.values()].sort((a, b) => b.punti - a.punti || String(a.data).localeCompare(String(b.data)));
}

export async function salva({ nome, cognome, punti, regali }) {
  const rec = { nome, cognome, punti, regali, data: new Date().toISOString() };
  if (online()) await sb(tabella(), { method: 'POST', body: JSON.stringify([rec]), headers: { Prefer: 'return=minimal' } });
  else { const a = leggiLocale(); a.push(rec); scriviLocale(a); }
}

export async function elenco() {
  const righe = online()
    ? await sb(`${tabella()}?select=nome,cognome,punti,regali,data&order=punti.desc&limit=5000`)
    : leggiLocale();
  return migliori(righe || []);
}

export async function svuota() {
  if (AMBIENTE !== 'test') return; // la classifica ufficiale non si svuota da qui
  if (online()) await sb(`${tabella()}?punti=gte.0`, { method: 'DELETE' });
  else scriviLocale([]);
}
