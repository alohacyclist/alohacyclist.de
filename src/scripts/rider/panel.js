import { $, clamp } from './util.js';

/* ---------- Reglerfenster: mobil ein Blatt am unteren Rand, am Desktop neben dem Fahrer.
   Wer es an der Kopfzeile wegzieht, löst es von der Bühne (.floating) und es bleibt, wo es abgelegt wurde. ---------- */
const panel = $('panel'), openBtn = $('panelOpen'), head = $('panelHead'), wide = matchMedia('(min-width:960px)');
const tabs = [...panel.querySelectorAll('[role=tab]')];
const load = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ohne Speicher bleibt es beim Standard */ } };
let at = null, grab = null;
try { at = JSON.parse(load('alohaPanel')); } catch { at = null; }
function place() {
  const floating = wide.matches && !!at;
  panel.classList.toggle('floating', floating);
  if (!floating) { panel.style.left = panel.style.top = ''; return; }
  const x = clamp(at.x, 8, Math.max(8, innerWidth - panel.offsetWidth - 8)), y = clamp(at.y, 64, Math.max(64, innerHeight - panel.offsetHeight - 8));
  panel.style.left = x + 'px'; panel.style.top = y + 'px';
}
function show(open, focus) {
  panel.hidden = !open; openBtn.setAttribute('aria-expanded', String(open)); save('alohaPanelOpen', open ? '1' : '0');
  if (open) { openBtn.classList.remove('pulse'); save('alohaPanelSeen', '1'); }
  if (open) { place(); if (focus) tabs.find(t => t.getAttribute('aria-selected') === 'true').focus(); } else if (focus) openBtn.focus();
}
function pick(tab, focus) {
  for (const t of tabs) { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; $(t.getAttribute('aria-controls')).hidden = !on; }
  if (focus) tab.focus();
  if (!panel.hidden) place();
}
openBtn.addEventListener('click', () => show(panel.hidden, true));
$('panelClose').addEventListener('click', () => show(false, true));
panel.addEventListener('keydown', e => { if (e.key === 'Escape') show(false, true); });
tabs.forEach((t, i) => {
  t.addEventListener('click', () => pick(t, false));
  t.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); pick(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
  });
});
/* Ziehen an der Kopfzeile, nur am Desktop */
head.addEventListener('pointerdown', e => {
  if (!wide.matches || e.target.closest('button')) return;
  const r = panel.getBoundingClientRect(); grab = { dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moved: false };
  head.setPointerCapture(e.pointerId); head.classList.add('dragging');
});
head.addEventListener('pointermove', e => {
  if (!grab) return;
  /* ein Klick mit etwas Zittern soll das Fenster nicht von der Bühne lösen */
  if (!grab.moved && Math.hypot(e.clientX - grab.x0, e.clientY - grab.y0) < 6) return;
  grab.moved = true; at = { x: e.clientX - grab.dx, y: e.clientY - grab.dy }; place();
});
const drop = () => { if (!grab) return; const moved = grab.moved; grab = null; head.classList.remove('dragging'); if (moved) save('alohaPanel', JSON.stringify(at)); };
head.addEventListener('pointerup', drop); head.addEventListener('pointercancel', drop);
/* Doppelklick auf die Kopfzeile stellt das Fenster zurück an die Bühne */
head.addEventListener('dblclick', e => {
  if (e.target.closest('button')) return;
  at = null; try { sessionStorage.removeItem('alohaPanel'); } catch { /* ohne Speicher gibt es nichts zu löschen */ }
  place();
});
/* Pfeiltasten verschieben das Fenster, wenn die Kopfzeile den Fokus hat */
head.tabIndex = 0;
head.addEventListener('keydown', e => {
  const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
  if (!d || !wide.matches || e.target !== head) return;
  e.preventDefault(); const r = panel.getBoundingClientRect(); at = { x: r.left + d[0], y: r.top + d[1] }; place(); save('alohaPanel', JSON.stringify(at));
});
addEventListener('resize', () => { if (!panel.hidden) place(); });
wide.addEventListener('change', () => { if (!panel.hidden) place(); });
/* Das Symbol pulsiert, bis das Fenster in dieser Sitzung einmal geöffnet wurde */
if (load('alohaPanelSeen') !== '1') openBtn.classList.add('pulse');
if (load('alohaPanelOpen') === '1') show(true, false);
