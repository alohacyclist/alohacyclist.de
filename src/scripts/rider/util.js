export const $ = id => document.getElementById(id);
export const root = document.documentElement;
export const TAU = Math.PI * 2, DEG = Math.PI / 180;
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const lerp3 = (a, b, c, p) => (p < 0.5 ? a + (b - a) * p * 2 : b + (c - b) * (p - 0.5) * 2);

/* Anzeigen: Text nur schreiben, wenn er sich ändert; Zahlen mit Dezimalkomma; Sekunden als m:ss oder h:mm:ss */
export const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
export const de = (v, n) => v.toFixed(n).replace('.', ',');
export const clock2 = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = String(t % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + s : m + ':' + s; };
