import { DEG, clamp } from './util.js';

/* ---------- Fahrmodell nach Martin et al. (1998), stationär: P = (P_Luft + P_Roll + P_Lager + P_Hang) / E_c ---------- */
export const BIKE_KG = 8, RHO0 = 1.225, CHAIN = 0.97698, GRAV = 9.81;
/* Luftdichte nach Höhe: Normatmosphäre (ISO 2533), Troposphäre */
export const rhoAt = h => RHO0 * Math.pow(1 - 2.25577e-5 * h, 4.2559);
/* Bruttowirkungsgrad trainierter Radfahrer: 20,4 % und 21,9 % als Gruppenmittel (Horowitz et al. 1994) */
export const GE_LO = 0.204, GE_HI = 0.219;
export const ride = { power: 200, mass: 75, grade: 0, cad: 85, pos: 'hoods', wind: 0, windDir: 0, surface: 'glatt', bar: 6, mode: 'solo', place: 2, gap: 10, seg: 0, v: 0 };
/* Wirksame Steigung und wirksamer Boden: eine gewählte Strecke überschreibt die Regler */
export const eff = { grade: 0, surf: 'glatt' };

/* ---------- Windschatten: Anteil des Luftwiderstands gegenüber der Solofahrt ---------- */
export const MODES = ['solo', 'reihe', 'peloton', 'moto', 'auto'];
export const MODE_NAMES = ['solo', '4er-Reihe', 'Peloton', 'Motorrad', 'Auto'];
/* Viererreihe, Feldmessung im Velodrom (Mannschaftsverfolgung): 4 %, 42 %, 48 % und 47 % weniger auf Platz 1 bis 4 */
export const LINE4 = [0.96, 0.58, 0.52, 0.53];
export const PITCH = 1.9;  /* Abstand von Tretlager zu Tretlager in der Reihe, nur für die Darstellung */
/* Peloton mit 121 Fahrern, dichte Formation, 54 km/h (Blocken et al. 2018). Nur die im Text genannten Werte:
   Spitze 84 % (Windkanal), vordere Außenkante 59–67 % (CFD), 3. Reihe Mitte 35 % (Windkanal), hinteres Mittelfeld 5–10 %. */
export const PELO = [
  { name: 'Spitze', note: 'an der Spitze 84 %', f: 0.84, row: 1, idx: 0 },
  { name: 'außen', note: 'vordere Außenkante 59–67 %', f: 0.63, row: 6, idx: 0 },
  { name: 'Reihe 3', note: 'Mitte der dritten Reihe 35 %', f: 0.35, row: 3, idx: 1 },
  { name: 'hinten', note: 'hinteres Mittelfeld 5–10 %', f: 0.075, row: 15, idx: 4 },
];
/* 17 Reihen wie in der Studie; Abstände sind dort nicht beziffert und hier nur für die Darstellung gesetzt */
export const PEL_ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 10, 9, 10, 9, 10, 9], ROWP = 1.45, LAT = 0.9;
/* Hinter Fahrzeugen: Messpunkte [Abstand in m, Anteil]. Motorrad: Blocken et al. 2020. Auto: Blocken et al. 2023.
   len, w (halbe Breite) und h sind Zeichenmaße. */
export const VEH = {
  moto: { pts: [[2.64, 0.52], [10, 0.77], [30, 0.88], [50, 0.93]], len: 2.1, w: 0.42, h: 1.55 },
  auto: { pts: [[10, 0.80], [40, 0.93]], len: 4.7, w: 0.88, h: 1.46 },
};
/* Zwischen den Messpunkten linear, außerhalb der äußeren Punkte der Randwert */
export function draftAt(pts, d) {
  if (d <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (d <= pts[i][0]) { const [d0, f0] = pts[i - 1], [d1, f1] = pts[i]; return f0 + (f1 - f0) * (d - d0) / (d1 - d0); }
  return pts[pts.length - 1][1];
}
export function draftOf() {
  if (ride.mode === 'reihe') return LINE4[ride.place - 1];
  if (ride.mode === 'peloton') return PELO[ride.place - 1].f;
  const V = VEH[ride.mode];
  return V ? draftAt(V.pts, ride.gap) : 1;
}
/* Abstandsregler: läuft über den gemessenen Bereich und rastet auf den Messpunkten ein */
export function gapOf(t) {
  const pts = VEH[ride.mode].pts, lo = pts[0][0], hi = pts[pts.length - 1][0], d = lo + t / 1000 * (hi - lo);
  for (const [m] of pts) if (Math.abs(d - m) < (hi - lo) * 0.018) return m;
  return Math.round(d * 2) / 2;
}
export const gapSlider = d => { const pts = VEH[ride.mode].pts, lo = pts[0][0], hi = pts[pts.length - 1][0]; return Math.round(1000 * (clamp(d, lo, hi) - lo) / (hi - lo)); };
export const measured = d => VEH[ride.mode].pts.some(([m]) => Math.abs(m - d) < 1e-6);

/* Luftwiderstandsfläche aus dem Windkanal: aufrecht 0,32 m², Unterlenker 0,26 m² (Kyle & Burke, nach Crouch et al. 2017, Tab. 4) */
export const CDA = { hoods: 0.32, drops: 0.26 };
/* Rollwiderstand. Glatter Boden: Cr = 0,1071 · p^-0,477, p in kPa, gemessen von 150 bis 1200 kPa (Grappe et al. 1999).
   Asphalt und Schotter: feste Messwerte einer Feldmessung (Procedia Engineering 2016); ein Druckeinfluss ist dort nicht belegt.
   Kopfsteinpflaster: reines Rollen wie auf glattem Boden plus Vibrationsverlust (siehe vibOf). */
export const SURF = { glatt: null, asphalt: 0.01221, fein: 0.01468, grob: 0.01832, pflaster: null };
export const DIRS = ['von vorn', 'vorn rechts', 'von rechts', 'hinten rechts', 'von hinten', 'hinten links', 'von links', 'vorn links'];
export const SURF_KEYS = ['glatt', 'asphalt', 'fein', 'grob', 'pflaster'], SURF_NAMES = ['glatt', 'Asphalt', 'Schotter fein', 'Schotter grob', 'Pflaster'];
/* Leistungsregler quadratisch gestuft: feine Schritte im Alltagsbereich, bis 2000 W am Anschlag */
export const P_MIN = 50, P_MAX = 2000;
export const powerOf = t => Math.round((P_MIN + (P_MAX - P_MIN) * (t / 1000) ** 2) / 5) * 5;
export const sliderOf = p => Math.round(1000 * Math.sqrt((clamp(p, P_MIN, P_MAX) - P_MIN) / (P_MAX - P_MIN)));
export const SHAKE = { glatt: 0, asphalt: 0.0006, fein: 0.002, grob: 0.0035, pflaster: 0.006 };  /* nur Optik, kein Messwert */
export const crrOf = (surface, bar) => SURF[surface] ?? 0.1071 * Math.pow(bar * 100, -0.477);
/* Vibrationsverlust auf simuliertem Kopfsteinpflaster, sitzend: V = 0,298 · 0,250 · p · v² in Watt, p in bar, v in km/h
   (Vázquez Fernández 2025, gemessen bei 10–30 km/h und 3,5–5,5 bar). Rückgabe als Faktor für v² in (m/s)². */
export const vibOf = (surface, bar) => (surface === 'pflaster' ? 0.298 * 0.25 * bar * 3.6 * 3.6 : 0);
/* Wind: wx bläst der Fahrt entgegen, wy quer dazu. Bremskraft = ½·ρ·CdA·u·(v + wx) mit Scheinwind u (Isvan 2015, konstantes CdA) */
export function powerAt(v, total, gradePct, cda, crr, wx, wy, rho, kv) {
  const th = Math.atan(gradePct / 100), inline = v + wx, u = Math.hypot(inline, wy);
  /* Hangabtrieb und Rollen + Luft + Lagerreibung der Laufräder (0,091 + 0,0087 · v) + Vibration */
  return v * (total * GRAV * (Math.sin(th) + crr * Math.cos(th)) + 0.5 * rho * cda * u * inline + 0.091 + 0.0087 * v + kv * v) / CHAIN;
}
export function speedFor(power, total, gradePct, cda, crr, wx, wy, rho, kv) {
  let lo = 0, hi = 70;
  for (let i = 0; i < 50; i++) { const v = (lo + hi) / 2; if (powerAt(v, total, gradePct, cda, crr, wx, wy, rho, kv) < power) lo = v; else hi = v; }
  return (lo + hi) / 2;
}

/* ---------- Strecken: Länge, Höhenmeter und Belag aus den genannten Quellen; KOM mit Datum der Fahrt oder des Abrufs ---------- */
export const SEGS = [
  null,
  { name: 'Alpe d’Huez', km: 12.02, gain: 1047, alt: 1250, surf: 'asphalt', kom: [1946, 'T. Pogačar', '24.07.2026'] },
  { name: 'Mont Ventoux', km: 20.74, gain: 1569, alt: 1100, surf: 'asphalt', kom: [3227, 'T. Pogačar', '22.07.2025'] },
  { name: 'Galibier (Lautaret)', km: 22.86, gain: 1182, alt: 2050, surf: 'asphalt', kom: [3039, 'T. Pogačar', '02.07.2024'] },
  { name: 'Stilfser Joch (Prad)', km: 23.6, gain: 1823, alt: 1845, surf: 'asphalt', kom: [4107, 'J. Burke', 'Herbst 2024'] },
  { name: 'Sa Calobra', km: 9.4, gain: 656, surf: 'asphalt', kom: [1366, 'T. Pidcock', '18.12.2022'] },
  { name: 'Col de la Madone', km: 9.86, gain: 683, alt: 580, surf: 'asphalt', kom: [1432, 'T. Pogačar', '17.09.2023'] },
  { name: 'Coll de Rates', km: 6.43, gain: 347, surf: 'asphalt', kom: [717, 'T. Pogačar', '19.12.2025'] },
  { name: 'Mur de Huy', km: 1.3, gain: 124, surf: 'asphalt', kom: [163, 'P. Seixas', '22.04.2026'] },
  { name: 'Koppenberg', km: 0.583, gain: 63, surf: 'pflaster', kom: [98, 'T. Pogačar', '06.04.2025'] },
  { name: 'Paterberg', km: 0.37, gain: 45, surf: 'pflaster', kom: [44, 'Jens V.', 'Abruf 29.11.2026'] },
  { name: 'Oude Kwaremont', km: 1.48, gain: 64, surf: 'pflaster', kom: [169, 'T. Pogačar', '06.04.2025'] },
  /* gain ist die Nettohöhe für die mittlere Steigung (hier leicht bergab), up die angezeigten Höhenmeter */
  { name: 'Wald von Arenberg', km: 2.2, gain: -22, up: 12, surf: 'pflaster', kom: [166, 'T. Mazzone', 'Abruf 29.11.2026'] },
  { name: 'Carrefour de l’Arbre', km: 1.97, gain: 2, surf: 'pflaster', kom: [168, '', 'Abruf 29.11.2026'] },
  { name: 'Montmartre', km: 1.1, gain: 65, surf: 'pflaster', kom: null },
];
for (const g of SEGS) if (g) g.grade = 100 * Math.tan(Math.asin(g.gain / (g.km * 1000)));

/* Short-lived inputs from the visitor: a gust from the mouse in m/s (gust along the road, positive = headwind;
   side across it, positive = from the right) and the sprint share 0..1 */
export const air = { gust: 0, side: 0 };
export const kick = { k: 0 };
const SPRINT_CAD = 115;
export const powerNow = () => Math.round(ride.power + (clamp(Math.max(2 * ride.power, 800), ride.power, 1500) - ride.power) * kick.k);
export const cadNow = () => ride.cad + Math.max(0, SPRINT_CAD - ride.cad) * kick.k;

function setup(calm, gusty = !calm) {
  const seg = SEGS[ride.seg], paved = seg && seg.surf === 'pflaster';
  eff.grade = seg ? seg.grade : ride.grade; eff.surf = paved ? 'pflaster' : ride.surface;
  const cda = CDA[ride.pos], crr = crrOf(eff.surf, ride.bar), kv = vibOf(eff.surf, ride.bar), rho = seg && seg.alt ? rhoAt(seg.alt) : RHO0;
  const W = ride.wind / 3.6, wa = ride.windDir * DEG;
  const draft = draftOf(), wx = W * Math.cos(wa) + (gusty ? air.gust : 0), wy = W * Math.sin(wa) + (gusty ? air.side : 0), total = ride.mass + BIKE_KG;
  const power = calm ? ride.power : powerNow();
  return { seg, paved, cda, crr, kv, rho, draft, wx, wy, total, power };
}
const speedOf = m => speedFor(m.power, m.total, eff.grade, m.cda * m.draft, m.crr, m.wx, m.wy, m.rho, m.kv);

/* Löst das Fahrmodell für die aktuelle Einstellung: setzt eff und ride.v, gibt die Zwischenwerte für die Anzeigen zurück */
export function solve() {
  const m = setup(false);
  ride.v = speedOf(m);
  return m;
}
/* Speed of the set values alone, without gust and sprint */
export const calmSpeed = () => speedOf(setup(true));
/* Speed change in m/s that a gust of gx along and gy across the road causes against the same ride without it */
export function gustEffect(gx, gy) {
  const m = setup(false, false);
  return speedOf({ ...m, wx: m.wx + gx, wy: m.wy + gy }) - speedOf(m);
}
