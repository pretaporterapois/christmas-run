// Joystick mobile: compare dove si appoggia il pollice e lo segue se si allontana troppo.
export function creaJoystick(area, el) {
  const base = el.querySelector('.base'), knob = el.querySelector('.knob');
  const st = { id: null, ox: 0, oy: 0, x: 0, y: 0, attivo: false, abilitato: false, usato: false };
  const raggio = () => Math.min(70, Math.max(46, Math.min(innerWidth, innerHeight) * .12));

  function mostra(kx, ky) {
    const r = raggio();
    base.style.cssText = `left:${st.ox}px;top:${st.oy}px;width:${r * 2}px;height:${r * 2}px`;
    knob.style.cssText = `left:${kx}px;top:${ky}px;width:${r * .9}px;height:${r * .9}px`;
  }
  function giu(e) {
    if (!st.abilitato || st.id !== null || e.target.closest('button')) return;
    st.id = e.pointerId; st.ox = e.clientX; st.oy = e.clientY; st.x = st.y = 0; st.attivo = true; st.usato = true;
    try { area.setPointerCapture(e.pointerId); } catch { }
    el.style.display = 'block'; mostra(st.ox, st.oy); e.preventDefault();
  }
  function muovi(e) {
    if (e.pointerId !== st.id) return;
    const r = raggio();
    let dx = e.clientX - st.ox, dy = e.clientY - st.oy, d = Math.hypot(dx, dy);
    if (d > r * 1.35) { const k = (d - r * 1.35) / d; st.ox += dx * k; st.oy += dy * k; dx = e.clientX - st.ox; dy = e.clientY - st.oy; d = Math.hypot(dx, dy); }
    const m = Math.min(d, r), nx = d ? dx / d : 0, ny = d ? dy / d : 0;
    let v = m / r; v = v < .1 ? 0 : (v - .1) / .9;
    st.x = nx * v; st.y = ny * v;
    mostra(st.ox + nx * m, st.oy + ny * m); e.preventDefault();
  }
  function su(e) {
    if (e.pointerId !== st.id) return;
    st.id = null; st.attivo = false; st.x = st.y = 0; el.style.display = 'none';
  }
  area.addEventListener('pointerdown', giu, { passive: false });
  area.addEventListener('pointermove', muovi, { passive: false });
  area.addEventListener('pointerup', su);
  area.addEventListener('pointercancel', su);
  area.addEventListener('lostpointercapture', su);
  area.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

  return {
    get x() { return st.x; }, get y() { return st.y; }, get attivo() { return st.attivo; }, get usato() { return st.usato; },
    abilita(v) { st.abilitato = v; if (!v) { st.id = null; st.attivo = false; st.x = st.y = 0; el.style.display = 'none'; } },
  };
}
