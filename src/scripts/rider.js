import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';

const $ = id => document.getElementById(id);
const root = document.documentElement;
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ---------- Maße (Meter, Tretlager im Ursprung, x nach vorn, y nach oben, z zur Antriebsseite) ---------- */
const CRANK = 0.1725, WHEEL = 0.335, THIGH = 0.457, SHANK = 0.419, /* 25,4 % und 23,3 % von 1,80 m Körpergröße */ TORSO = 0.50, UPPER = 0.30, FORE = 0.31;
const RA = [-0.41, 0.07], FA = [0.585, 0.07], ST = [-0.142, 0.4795], HT = [0.385, 0.565], HB = [0.427, 0.428];
const STEM = [0.375, 0.598], CL = [0.47, 0.615];
const GROUND = RA[1] - WHEEL;

/* ---------- Fahrmodell nach Martin et al. (1998), stationär: P = (P_Luft + P_Roll + P_Lager + P_Hang) / E_c ---------- */
const BIKE_KG = 8, RHO0 = 1.225, CHAIN = 0.97698, GRAV = 9.81;
/* Luftdichte nach Höhe: Normatmosphäre (ISO 2533), Troposphäre */
const rhoAt = h => RHO0 * Math.pow(1 - 2.25577e-5 * h, 4.2559);
/* Bruttowirkungsgrad trainierter Radfahrer: 20,4 % und 21,9 % als Gruppenmittel (Horowitz et al. 1994) */
const GE_LO = 0.204, GE_HI = 0.219;
const ride = { power: 200, mass: 75, grade: 0, cad: 85, pos: 'hoods', wind: 0, windDir: 0, surface: 'glatt', bar: 6, mode: 'solo', place: 2, gap: 10, seg: 0, v: 0 };

/* ---------- Windschatten: Anteil des Luftwiderstands gegenüber der Solofahrt ---------- */
const MODES = ['solo', 'reihe', 'peloton', 'moto', 'auto'];
const MODE_NAMES = ['solo', '4er-Reihe', 'Peloton', 'Motorrad', 'Auto'];
/* Viererreihe, Feldmessung im Velodrom (Mannschaftsverfolgung): 4 %, 42 %, 48 % und 47 % weniger auf Platz 1 bis 4 */
const LINE4 = [0.96, 0.58, 0.52, 0.53];
const PITCH = 1.9;  /* Abstand von Tretlager zu Tretlager in der Reihe, nur für die Darstellung */
/* Peloton mit 121 Fahrern, dichte Formation, 54 km/h (Blocken et al. 2018). Nur die im Text genannten Werte:
   Spitze 84 % (Windkanal), vordere Außenkante 59–67 % (CFD), 3. Reihe Mitte 35 % (Windkanal), hinteres Mittelfeld 5–10 %. */
const PELO = [
  { name: 'Spitze', note: 'an der Spitze 84 %', f: 0.84, row: 1, idx: 0 },
  { name: 'außen', note: 'vordere Außenkante 59–67 %', f: 0.63, row: 6, idx: 0 },
  { name: 'Reihe 3', note: 'Mitte der dritten Reihe 35 %', f: 0.35, row: 3, idx: 1 },
  { name: 'hinten', note: 'hinteres Mittelfeld 5–10 %', f: 0.075, row: 15, idx: 4 },
];
/* 17 Reihen wie in der Studie; Abstände sind dort nicht beziffert und hier nur für die Darstellung gesetzt */
const PEL_ROWS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 9, 10, 9, 10, 9, 10, 9], ROWP = 1.45, LAT = 0.9;
/* Hinter Fahrzeugen: Messpunkte [Abstand in m, Anteil]. Motorrad: Blocken et al. 2020. Auto: Blocken et al. 2023.
   len, w (halbe Breite) und h sind Zeichenmaße. */
const VEH = {
  moto: { pts: [[2.64, 0.52], [10, 0.77], [30, 0.88], [50, 0.93]], len: 2.1, w: 0.42, h: 1.55 },
  auto: { pts: [[10, 0.80], [40, 0.93]], len: 4.7, w: 0.88, h: 1.46 },
};
/* Zwischen den Messpunkten linear, außerhalb der äußeren Punkte der Randwert */
function draftAt(pts, d) {
  if (d <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (d <= pts[i][0]) { const [d0, f0] = pts[i - 1], [d1, f1] = pts[i]; return f0 + (f1 - f0) * (d - d0) / (d1 - d0); }
  return pts[pts.length - 1][1];
}
function draftOf() {
  if (ride.mode === 'reihe') return LINE4[ride.place - 1];
  if (ride.mode === 'peloton') return PELO[ride.place - 1].f;
  const V = VEH[ride.mode];
  return V ? draftAt(V.pts, ride.gap) : 1;
}
/* Abstandsregler: läuft über den gemessenen Bereich und rastet auf den Messpunkten ein */
function gapOf(t) {
  const pts = VEH[ride.mode].pts, lo = pts[0][0], hi = pts[pts.length - 1][0], d = lo + t / 1000 * (hi - lo);
  for (const [m] of pts) if (Math.abs(d - m) < (hi - lo) * 0.018) return m;
  return Math.round(d * 2) / 2;
}
const gapSlider = d => { const pts = VEH[ride.mode].pts, lo = pts[0][0], hi = pts[pts.length - 1][0]; return Math.round(1000 * (clamp(d, lo, hi) - lo) / (hi - lo)); };
const measured = d => VEH[ride.mode].pts.some(([m]) => Math.abs(m - d) < 1e-6);

/* Luftwiderstandsfläche aus dem Windkanal: aufrecht 0,32 m², Unterlenker 0,26 m² (Kyle & Burke, nach Crouch et al. 2017, Tab. 4) */
const CDA = { hoods: 0.32, drops: 0.26 };
const lerp3 = (a, b, c, p) => (p < 0.5 ? a + (b - a) * p * 2 : b + (c - b) * (p - 0.5) * 2);
/* Rollwiderstand. Glatter Boden: Cr = 0,1071 · p^-0,477, p in kPa, gemessen von 150 bis 1200 kPa (Grappe et al. 1999).
   Asphalt und Schotter: feste Messwerte einer Feldmessung (Procedia Engineering 2016); ein Druckeinfluss ist dort nicht belegt.
   Kopfsteinpflaster: reines Rollen wie auf glattem Boden plus Vibrationsverlust (siehe vibOf). */
const SURF = { glatt: null, asphalt: 0.01221, fein: 0.01468, grob: 0.01832, pflaster: null };
const DIRS = ['von vorn', 'vorn rechts', 'von rechts', 'hinten rechts', 'von hinten', 'hinten links', 'von links', 'vorn links'];
const SURF_KEYS = ['glatt', 'asphalt', 'fein', 'grob', 'pflaster'], SURF_NAMES = ['glatt', 'Asphalt', 'Schotter fein', 'Schotter grob', 'Pflaster'];
/* Leistungsregler quadratisch gestuft: feine Schritte im Alltagsbereich, bis 2000 W am Anschlag */
const P_MIN = 50, P_MAX = 2000;
const powerOf = t => Math.round((P_MIN + (P_MAX - P_MIN) * (t / 1000) ** 2) / 5) * 5;
const sliderOf = p => Math.round(1000 * Math.sqrt((clamp(p, P_MIN, P_MAX) - P_MIN) / (P_MAX - P_MIN)));
const SHAKE = { glatt: 0, asphalt: 0.0006, fein: 0.002, grob: 0.0035, pflaster: 0.006 };  /* nur Optik, kein Messwert */
const crrOf = (surface, bar) => SURF[surface] ?? 0.1071 * Math.pow(bar * 100, -0.477);
/* Vibrationsverlust auf simuliertem Kopfsteinpflaster, sitzend: V = 0,298 · 0,250 · p · v² in Watt, p in bar, v in km/h
   (Vázquez Fernández 2025, gemessen bei 10–30 km/h und 3,5–5,5 bar). Rückgabe als Faktor für v² in (m/s)². */
const vibOf = (surface, bar) => (surface === 'pflaster' ? 0.298 * 0.25 * bar * 3.6 * 3.6 : 0);
/* Wind: wx bläst der Fahrt entgegen, wy quer dazu. Bremskraft = ½·ρ·CdA·u·(v + wx) mit Scheinwind u (Isvan 2015, konstantes CdA) */
function powerAt(v, total, gradePct, cda, crr, wx, wy, rho, kv) {
  const th = Math.atan(gradePct / 100), inline = v + wx, u = Math.hypot(inline, wy);
  /* Hangabtrieb und Rollen + Luft + Lagerreibung der Laufräder (0,091 + 0,0087 · v) + Vibration */
  return v * (total * GRAV * (Math.sin(th) + crr * Math.cos(th)) + 0.5 * rho * cda * u * inline + 0.091 + 0.0087 * v + kv * v) / CHAIN;
}
function speedFor(power, total, gradePct, cda, crr, wx, wy, rho, kv) {
  let lo = 0, hi = 70;
  for (let i = 0; i < 50; i++) { const v = (lo + hi) / 2; if (powerAt(v, total, gradePct, cda, crr, wx, wy, rho, kv) < power) lo = v; else hi = v; }
  return (lo + hi) / 2;
}

/* ---------- Strecken: Länge, Höhenmeter und Belag aus den genannten Quellen; KOM mit Datum der Fahrt oder des Abrufs ---------- */
const SEGS = [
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
const clock2 = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = String(t % 60).padStart(2, '0'); return h ? h + ':' + String(m).padStart(2, '0') + ':' + s : m + ':' + s; };
let effGrade = 0, effSurf = 'glatt';

/* Gelenk zwischen a und b bei zwei festen Längen (Zwei-Kreis-Schnitt); sign wählt die Seite. */
function joint(ax, ay, bx, by, la, lb, sign) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6;
  const dm = clamp(d, Math.abs(la - lb) + 1e-4, la + lb - 1e-4);
  const a = (la * la - lb * lb + dm * dm) / (2 * dm);
  const h = Math.sqrt(Math.max(0, la * la - a * a));
  const ux = dx / d, uy = dy / d;
  return [ax + ux * a - uy * h * sign, ay + uy * a + ux * h * sign];
}
const hipOf = h => [-0.284 * h + 0.012, 0.959 * h + 0.062];

/* Ein Bein bei Kurbelwinkel a (0 = oben, im Uhrzeigersinn von der Antriebsseite gesehen). */
function legPose(a, h) {
  const px = CRANK * Math.sin(a), py = CRANK * Math.cos(a);
  const s = (15 - 10 * Math.cos(a - 0.52)) * DEG, cs = Math.cos(s), sn = Math.sin(s);
  const rot = (x, y) => [px + x * cs + y * sn, py - x * sn + y * cs];
  const hip = hipOf(h), ankle = rot(-0.12, 0.07);
  const knee = joint(hip[0], hip[1], ankle[0], ankle[1], THIGH, SHANK, 1);
  const v1x = hip[0] - knee[0], v1y = hip[1] - knee[1], v2x = ankle[0] - knee[0], v2y = ankle[1] - knee[1];
  const angle = Math.acos(clamp((v1x * v2x + v1y * v2y) / (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)), -1, 1)) / DEG;
  return { pedal: [px, py], hip, ankle, knee, heel: rot(-0.175, -0.005), toe: rot(0.08, -0.005), p0: rot(-0.045, 0), p1: rot(0.045, 0), angle };
}

/* ---------- Renderer ---------- */
const view = $('view'), canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0);
const scene = new THREE.Scene();
/* Rad, Fahrer und Straße hängen an einer Gruppe, die sich mit der Steigung neigt */
const rig = new THREE.Group(); scene.add(rig);
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 800);
const TARGET = new THREE.Vector3(0.09, 0.52, 0), RADIUS = 1.1;
let dist = 5, dpr = 1;

/* Farben stehen in veränderlichen Feldern, damit Szene und Akzent im laufenden Bild wechseln können. */
const COL = { rider: [0, 0, 0], arc: [0, 0, 0], bike: [0, 0, 0], thin: [0, 0, 0], ground: [0, 0, 0], flash: [1, 1, 1], pack: [0, 0, 0], packBike: [0, 0, 0], packThin: [0, 0, 0] };
const setCol = (arr, c) => { arr[0] = c.r; arr[1] = c.g; arr[2] = c.b; };

/* ---------- Aufbau: erst die Keypoints, dann das Skelett, dann das Rad vom Tretlager aus ---------- */
const GROW = 0.28, INTRO_END = 3.4;
const intro = { active: !reduce, t: 0 };

/* Liniengruppe mit festem Puffer; jedes Bild werden alle Segmente neu hineingeschrieben. */
class Layer {
  constructor(cap, width, opacity, mode, lag, gap = 0) {
    this.cap = cap; this.mode = mode; this.lag = lag; this.gap = gap; this.n = 0; this.ox = 0; this.oz = 0; this.width = width;
    this.geo = new LineSegmentsGeometry();
    this.geo.setPositions(new Float32Array(cap * 6));
    this.geo.setColors(new Float32Array(cap * 6));
    this.pos = this.geo.attributes.instanceStart.data;
    this.col = this.geo.attributes.instanceColorStart.data;
    this.pos.setUsage(THREE.DynamicDrawUsage); this.col.setUsage(THREE.DynamicDrawUsage);
    this.mat = new LineMaterial({ linewidth: width, vertexColors: true, transparent: true, opacity, depthTest: false, depthWrite: false });
    this.mesh = new LineSegments2(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.r1 = Float32Array.from({ length: cap }, Math.random);
  }
  begin() { this.n = 0; }
  seg(ax, ay, az, bx, by, bz, c, bright = 1) {
    const i = this.n++; if (i >= this.cap) return;
    const p = this.pos.array, q = this.col.array, o = i * 6;
    let flash = 0;
    if (this.mode && intro.active) {
      let delay;
      if (this.mode === 'seq') delay = this.lag + i * this.gap;
      else {
        /* Abstand zum Tretlager bestimmt den Zeitpunkt; die Linie wächst vom näheren Ende aus */
        const da = Math.hypot(ax, ay, az), db = Math.hypot(bx, by, bz);
        if (db < da) { let t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; t = az; az = bz; bz = t; }
        delay = this.lag + Math.min(da, db) * 0.95 + this.r1[i] * 0.08;
      }
      const u = (intro.t - delay) / GROW;
      if (u <= 0) { p[o] = p[o + 3] = 0; p[o + 1] = p[o + 4] = 500; p[o + 2] = p[o + 5] = 0; return; }
      if (u < 1) { const e = 1 - (1 - u) * (1 - u); bx = ax + (bx - ax) * e; by = ay + (by - ay) * e; bz = az + (bz - az) * e; flash = 1; }
      else flash = Math.max(0, 1 - (intro.t - delay - GROW) / 0.5);
    }
    p[o] = ax + this.ox; p[o + 1] = ay; p[o + 2] = az + this.oz; p[o + 3] = bx + this.ox; p[o + 4] = by; p[o + 5] = bz + this.oz;
    const w = flash * 0.8, f = COL.flash;
    const r = c[0] * bright, g = c[1] * bright, b = c[2] * bright;
    q[o] = q[o + 3] = r + (f[0] - r) * w; q[o + 1] = q[o + 4] = g + (f[1] - g) * w; q[o + 2] = q[o + 5] = b + (f[2] - b) * w;
  }
  end() { this.geo.instanceCount = Math.min(this.n, this.cap); this.pos.needsUpdate = true; this.col.needsUpdate = true; }
}

const ground = new Layer(60, 1, 0.9, null, 0);
const thin = new Layer(260, 1, 0.95, 'radial', 1.6);
const bike = new Layer(200, 1.8, 1, 'radial', 1.45);
const rider = new Layer(90, 2.6, 1, 'seq', 0.75, 0.02);
/* Mitfahrer in der Gruppe: eigene Liniengruppen ohne Aufbau-Animation */
const packThin = new Layer(420, 1, 0, null, 0), packBike = new Layer(400, 1.5, 0, null, 0), packBody = new Layer(170, 2.2, 0, null, 0);
/* Peloton (vereinfachte Fahrer), Fahrzeug und Luftströmung */
const crowdL = new Layer(4300, 1.1, 0, null, 0), vehL = new Layer(560, 1.4, 0, null, 0), airL = new Layer(340, 1, 0, null, 0), airHot = new Layer(340, 2, 0, null, 0);
airHot.mat.blending = THREE.AdditiveBlending;
const glowMat = new LineMaterial({ linewidth: 9, vertexColors: true, transparent: true, opacity: 0.14, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
const glow = new LineSegments2(rider.geo, glowMat); glow.frustumCulled = false;
[ground.mesh, airL.mesh, airHot.mesh, crowdL.mesh, vehL.mesh, packThin.mesh, packBike.mesh, packBody.mesh, thin.mesh, bike.mesh, glow, rider.mesh].forEach((m, i) => { m.renderOrder = i + 1; rig.add(m); });
const lineMats = [ground.mat, airL.mat, airHot.mat, crowdL.mat, vehL.mat, packThin.mat, packBike.mat, packBody.mat, thin.mat, bike.mat, rider.mat, glowMat];

/* Keypoints wie bei MoveNet: 17 Punkte */
const kpGeo = new THREE.SphereGeometry(0.017, 12, 8);
const kpMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', depthTest: false, transparent: true });
const kps = Array.from({ length: 17 }, () => { const m = new THREE.Mesh(kpGeo, kpMat); m.renderOrder = 10; rig.add(m); return m; });
const KP_ORDER = [0, 1, 2, 3, 4, 5, 11, 6, 12, 7, 13, 8, 14, 9, 15, 10, 16];
const KP_RANK = new Array(17); KP_ORDER.forEach((k, r) => { KP_RANK[k] = r; });
const kpAt = i => 0.1 + KP_RANK[i] * 0.04;
const pop = u => { if (u <= 0) return 0; if (u >= 1) return 1; const v = u - 1; return 1 + 2.70158 * v * v * v + 1.70158 * v * v; };

/* Kopf als grobes Polyeder */
const headEdges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.1, 0)).attributes.position.array;

/* ---------- Akzentfarbe: zufällig je Besuch, im Prototyp auch wählbar ---------- */
const PAL = window.alohaAccent.palette;
let accentIdx = window.alohaAccent.index;
setCol(COL.bike, new THREE.Color('#A6ABB5')); setCol(COL.thin, new THREE.Color('#5A606B')); setCol(COL.ground, new THREE.Color('#30343C'));
setCol(COL.packBike, new THREE.Color('#7C818B')); setCol(COL.packThin, new THREE.Color('#474C55'));
const WHITE = new THREE.Color('#FFFFFF');
function applyAccent(i) {
  accentIdx = i;
  const [name, hex] = PAL[i], a = new THREE.Color(hex);
  root.style.setProperty('--accent', hex);
  setCol(COL.rider, a); setCol(COL.arc, a.clone().lerp(WHITE, 0.55)); setCol(COL.pack, a.clone().lerp(new THREE.Color('#8A8F99'), 0.6));
  $('btnDice').setAttribute('aria-label', 'Akzentfarbe würfeln, aktuell ' + name);
  window.alohaAccent.index = i;
  try { localStorage.setItem('aloha-accent', name); sessionStorage.setItem('aloha-accent-now', String(i)); } catch (e) {}
}
$('btnDice').addEventListener('click', () => { let i; do { i = Math.floor(Math.random() * PAL.length); } while (i === accentIdx); applyAccent(i); });

/* ---------- Szene je Bild ---------- */
let saddleH = 0.735, crank = 1.15, wheel = 0, road = 0, spin = 0, playing = !reduce, posNow = 0.5;
let zoomX = 0.09, zoomZ = 0, zoomR = 1.1, roadHalf = 0.55, packIn = 0, crowdIn = 0, vehIn = 0, gapNow = 10, airStep = 0, clockNow = 0, sinHalf = 0.24;
const knee3 = new THREE.Vector3(), wind3 = new THREE.Vector3(), gap3 = new THREE.Vector3();
let kneeAngle = 0;

function circle(L, cx, cy, z, r, n, c, rot = 0) {
  let px = cx + r * Math.cos(rot), py = cy + r * Math.sin(rot);
  for (let i = 1; i <= n; i++) { const a = rot + i / n * TAU, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); L.seg(px, py, z, x, y, z, c); px = x; py = y; }
}

/* Ein Fahrer samt Rad; self = der eigene Fahrer mit Keypoints, Winkelbogen und Messpunkt am Knie */
function drawRider(Lb, Lt, Lr, cb, ct, cr, ca, self) {
  const h = saddleH, sx = -0.284 * h, sy = 0.959 * h;
  /* Rahmen */
  const B = (a, za, b, zb) => Lb.seg(a[0], a[1], za, b[0], b[1], zb, cb);
  const O = [0, 0];
  B(O, 0, ST, 0); B(ST, 0, HT, 0); B(HB, 0, O, 0); B(HT, 0, HB, 0);
  for (const s of [-1, 1]) { B(O, s * 0.035, RA, s * 0.065); B(ST, s * 0.012, RA, s * 0.065); B(HB, s * 0.05, FA, s * 0.05); }
  B(RA, -0.065, RA, 0.065); B(FA, -0.05, FA, 0.05); B(HB, -0.05, HB, 0.05);
  B(HT, 0, STEM, 0); B(STEM, 0, CL, 0); B(CL, -0.2, CL, 0.2);
  const hood = [0.545, 0.622], tip = [0.58, 0.665], d1 = [0.585, 0.565], d2 = [0.57, 0.495], d3 = [0.5, 0.475];
  for (const s of [-0.2, 0.2]) { B(CL, s, hood, s); B(hood, s, tip, s); B(hood, s, d1, s); B(d1, s, d2, s); B(d2, s, d3, s); }
  const post = [sx, sy - 0.035], sr = [sx - 0.13, sy + 0.005], nose = [sx + 0.14, sy - 0.012];
  B(ST, 0, post, 0); B(sr, -0.065, sr, 0.065); B(sr, -0.065, nose, 0); B(sr, 0.065, nose, 0); B(post, 0, [sx, sy - 0.004], 0);

  /* Laufräder, Antrieb */
  for (const ax of [RA, FA]) {
    circle(Lb, ax[0], ax[1], 0, WHEEL, 36, cb);
    circle(Lt, ax[0], ax[1], 0, WHEEL - 0.03, 30, ct);
    circle(Lt, ax[0], ax[1], 0, 0.022, 8, ct);
    for (let i = 0; i < 6; i++) { const a = -wheel + i / 6 * TAU; Lt.seg(ax[0], ax[1], 0, ax[0] + (WHEEL - 0.03) * Math.cos(a), ax[1] + (WHEEL - 0.03) * Math.sin(a), 0, ct); }
  }
  const ZC = 0.055;
  circle(Lt, 0, 0, ZC, 0.092, 22, cb, -ca);
  circle(Lt, RA[0], RA[1], ZC, 0.034, 10, cb, -wheel);
  for (let i = 0; i < 5; i++) { const a = Math.PI / 2 - ca + i / 5 * TAU; Lt.seg(0, 0, ZC, 0.092 * Math.cos(a), 0.092 * Math.sin(a), ZC, ct); }
  Lt.seg(0, 0.092, ZC, RA[0], RA[1] + 0.034, ZC, ct); Lt.seg(0, -0.092, ZC, RA[0], RA[1] - 0.034, ZC, ct);
  Lb.seg(0, 0, -0.075, 0, 0, 0.075, cb);

  /* Fahrer */
  const R = legPose(ca, h), Lg = legPose(ca + Math.PI, h), hip = R.hip;
  /* Hände wandern zwischen Bremsgriffen (0,5) und Unterlenker (1); der Oberkörper folgt */
  const HAND = [lerp3(0.475, 0.56, 0.56, posNow), lerp3(0.632, 0.648, 0.505, posNow)], hz = lerp3(0.12, 0.2, 0.2, posNow);
  const sh = joint(hip[0], hip[1], HAND[0], HAND[1], TORSO, lerp3(0.60, 0.585, 0.54, posNow), 1);
  const el = joint(sh[0], sh[1], HAND[0], HAND[1], UPPER, FORE, -1);
  const head = [sh[0] + 0.105, sh[1] + 0.135];
  const S = (a, za, b, zb) => Lr.seg(a[0], a[1], za, b[0], b[1], zb, cr);
  S(sh, -0.185, sh, 0.185); S(hip, -0.085, hip, 0.085); S(sh, 0, [head[0] - 0.035, head[1] - 0.08], 0);
  let k = 5;
  for (const [s, P] of [[1, R], [-1, Lg]]) {
    const cz = s * 0.075;
    Lb.seg(0, 0, cz, P.pedal[0], P.pedal[1], cz, cb);
    Lb.seg(P.pedal[0], P.pedal[1], cz, P.pedal[0], P.pedal[1], s * 0.165, cb);
    B(P.p0, s * 0.09, P.p1, s * 0.09); B(P.p0, s * 0.165, P.p1, s * 0.165); B(P.p0, s * 0.09, P.p0, s * 0.165); B(P.p1, s * 0.09, P.p1, s * 0.165);
    S(sh, s * 0.185, hip, s * 0.085);
    S(sh, s * 0.185, el, s * 0.215); S(el, s * 0.215, HAND, s * hz);
    S(hip, s * 0.085, P.knee, s * 0.1); S(P.knee, s * 0.1, P.ankle, s * 0.115);
    S(P.ankle, s * 0.115, P.toe, s * 0.125); S(P.ankle, s * 0.115, P.heel, s * 0.125); S(P.heel, s * 0.125, P.toe, s * 0.125);
    if (self) {
      kps[k++].position.set(sh[0], sh[1], s * 0.185); kps[k++].position.set(el[0], el[1], s * 0.215); kps[k++].position.set(HAND[0], HAND[1], s * hz);
      kps[k++].position.set(hip[0], hip[1], s * 0.085); kps[k++].position.set(P.knee[0], P.knee[1], s * 0.1); kps[k++].position.set(P.ankle[0], P.ankle[1], s * 0.115);
    }
  }
  for (let i = 0; i < headEdges.length; i += 6) Lr.seg(head[0] + headEdges[i], head[1] + headEdges[i + 1], headEdges[i + 2], head[0] + headEdges[i + 3], head[1] + headEdges[i + 4], headEdges[i + 5], cr, 0.8);
  if (!self) return;
  kps[0].position.set(head[0] + 0.095, head[1] - 0.02, 0);
  kps[1].position.set(head[0] + 0.075, head[1] + 0.025, 0.035); kps[2].position.set(head[0] + 0.075, head[1] + 0.025, -0.035);
  kps[3].position.set(head[0], head[1], 0.095); kps[4].position.set(head[0], head[1], -0.095);

  /* Winkelbogen am rechten Knie */
  const kn = R.knee, a0 = Math.atan2(R.hip[1] - kn[1], R.hip[0] - kn[0]);
  let a1 = Math.atan2(R.ankle[1] - kn[1], R.ankle[0] - kn[0]) - a0;
  while (a1 > Math.PI) a1 -= TAU; while (a1 < -Math.PI) a1 += TAU;
  for (let i = 0; i < 10; i++) {
    const u0 = a0 + a1 * i / 10, u1 = a0 + a1 * (i + 1) / 10;
    Lr.seg(kn[0] + 0.085 * Math.cos(u0), kn[1] + 0.085 * Math.sin(u0), 0.1, kn[0] + 0.085 * Math.cos(u1), kn[1] + 0.085 * Math.sin(u1), 0.1, COL.arc, 0.95);
  }
  knee3.set(kn[0], kn[1], 0.1); kneeAngle = R.angle;

}

/* Vereinfachter Fahrer für das Peloton: Achtecke als Räder, Rahmen, Rumpf, Arm und beide Beine */
function drawLite(L, a) {
  const cb = COL.packBike, cr = COL.pack, h = saddleH;
  circle(L, RA[0], RA[1], 0, WHEEL, 8, cb); circle(L, FA[0], FA[1], 0, WHEEL, 8, cb);
  const B = (p, q) => L.seg(p[0], p[1], 0, q[0], q[1], 0, cb), S = (p, q) => L.seg(p[0], p[1], 0, q[0], q[1], 0, cr);
  const O = [0, 0];
  B(O, ST); B(ST, HT); B(HB, O); B(O, RA); B(ST, RA); B(HB, FA);
  const R = legPose(a, h), Lg = legPose(a + Math.PI, h), hip = R.hip;
  const HAND = [lerp3(0.475, 0.56, 0.56, posNow), lerp3(0.632, 0.648, 0.505, posNow)];
  const sh = joint(hip[0], hip[1], HAND[0], HAND[1], TORSO, lerp3(0.60, 0.585, 0.54, posNow), 1);
  S(hip, sh); S(sh, HAND); S(sh, [sh[0] + 0.1, sh[1] + 0.16]);
  S(hip, R.knee); S(R.knee, R.ankle); S(hip, Lg.knee); S(Lg.knee, Lg.ankle);
}
function drawCrowd() {
  const me = PELO[ride.place - 1], z0 = me.idx - (PEL_ROWS[me.row - 1] - 1) / 2;
  for (let r = 1; r <= PEL_ROWS.length; r++) {
    const n = PEL_ROWS[r - 1];
    for (let i = 0; i < n; i++) {
      if (r === me.row && i === me.idx) continue;
      crowdL.ox = (me.row - r) * ROWP; crowdL.oz = (i - (n - 1) / 2 - z0) * LAT;
      drawLite(crowdL, crank + r * 1.7 + i * 0.9);
    }
  }
  crowdL.ox = crowdL.oz = 0;
}

/* Fahrzeuge als Drahtmodell; x0 ist das Heck, Maße über dem Boden */
const CAR = [[0, 0.28], [0, 0.78], [0.22, 1.44], [2.55, 1.46], [3.35, 0.98], [4.5, 0.86], [4.7, 0.62], [4.7, 0.28]];
const MOTO_BODY = [[0.05, 0.8], [0.62, 0.84], [1.12, 0.98], [1.5, 1.02], [1.76, 0.31]];
const MOTO_ENG = [[0.55, 0.36], [1.28, 0.36], [1.32, 0.78], [0.6, 0.78]];
const MOTO_MAN = [[0.9, 0.4], [1.08, 0.82], [0.66, 0.9], [0.95, 1.46], [1.42, 1.12]];
function poly(L, pts, x0, z, c, close) {
  const n = pts.length, m = close ? n : n - 1;
  for (let i = 0; i < m; i++) { const p = pts[i], q = pts[(i + 1) % n]; L.seg(x0 + p[0], GROUND + p[1], z, x0 + q[0], GROUND + q[1], z, c); }
}
const cross = (L, p, x0, z, c) => L.seg(x0 + p[0], GROUND + p[1], -z, x0 + p[0], GROUND + p[1], z, c);
function drawCar(L, x0) {
  const c = COL.bike, ct = COL.packBike, hw = VEH.auto.w;
  for (const z of [-hw, hw]) {
    poly(L, CAR, x0, z, c, true);
    circle(L, x0 + 0.85, GROUND + 0.32, z, 0.32, 12, ct); circle(L, x0 + 3.72, GROUND + 0.32, z, 0.32, 12, ct);
    L.seg(x0 + 0.14, GROUND + 1.02, z, x0 + 3.28, GROUND + 1.02, z, ct);
    L.seg(x0 + 1.5, GROUND + 1.02, z, x0 + 1.5, GROUND + 1.45, z, ct);
  }
  for (const p of CAR) cross(L, p, x0, hw, ct);
}
function drawMoto(L, x0) {
  const c = COL.bike, ct = COL.packBike, cr = COL.pack, hz = 0.17;
  circle(L, x0 + 0.31, GROUND + 0.31, 0, 0.31, 14, c); circle(L, x0 + 1.76, GROUND + 0.31, 0, 0.31, 14, c);
  for (const z of [-hz, hz]) {
    poly(L, MOTO_BODY, x0, z, c, false); poly(L, MOTO_ENG, x0, z, ct, true); poly(L, MOTO_MAN, x0, z, cr, false);
    L.seg(x0 + 0.31, GROUND + 0.31, z, x0 + 0.75, GROUND + 0.5, z, c);
    L.seg(x0 + 1.5, GROUND + 1.02, z, x0 + 1.44, GROUND + 1.34, z, ct);
    poly(L, [[0, 0.84], [0, 1.14], [0.36, 1.14], [0.36, 0.84]], x0, z * 1.25, ct, true);
  }
  for (const p of [MOTO_BODY[0], MOTO_BODY[2], MOTO_BODY[3], [1.44, 1.34], MOTO_MAN[2], MOTO_MAN[3], MOTO_MAN[4]]) cross(L, p, x0, hz, ct);
  circle(L, x0 + 1.0, GROUND + 1.64, 0, 0.13, 8, cr);
}

/* Luftströmung hinter dem Fahrzeug, schematisch. Belegt ist nur das Tempo auf der Achse:
   u / v = Wurzel aus dem gemessenen Widerstandsanteil im jeweiligen Abstand. Form, Breite und Unruhe sind Darstellung. */
const AIR_N = 320, airX = new Float32Array(AIR_N), airR = Float32Array.from({ length: AIR_N * 3 }, Math.random), airC = [0, 0, 0];
let airKey = '';
function drawAir(V, x0) {
  const xa = -2.6, xb = x0 + V.len + 3.2, span = xb - xa;
  if (airKey !== ride.mode) { airKey = ride.mode; for (let i = 0; i < AIR_N; i++) airX[i] = xa + airR[i * 3 + 2] * span; }
  const vAir = Math.max(ride.v, 0.5), Ls = 0.2 * Math.pow(zoomR, 0.8), slow = COL.rider, fast = COL.thin;
  for (let i = 0; i < AIR_N; i++) {
    /* jede zweite Bahn liegt im Querschnitt des Fahrzeugs, damit die Lufttasche dicht genug gezeichnet ist */
    const core = i % 2 === 0, yl = 0.06 + Math.pow(airR[i * 3], 1.3) * V.h * (core ? 1.0 : 1.9), zl = (airR[i * 3 + 1] - 0.5) * (core ? 2.1 : 5.2) * V.w;
    let x = airX[i];
    if (x < xa || x > xb) x = xa + ((x - xa) % span + span) % span;
    const s = x - x0, d = -s, q = Math.hypot(zl / V.w, yl / V.h);
    /* Umströmung: Bahnen im Querschnitt des Fahrzeugs weichen nach außen aus und schließen sich dahinter wieder */
    const b = s > V.len ? smooth(V.len + 2.2, V.len, s) : s >= 0 ? 1 : Math.exp(s / (2.2 * V.h));
    const k = 1 + (Math.max(1.12 + 0.3 * q, q) / Math.max(q, 0.08) - 1) * b;
    let y = yl * k, z = zl * k, ratio = 1;
    if (d > 0) {
      const rc = Math.sqrt(draftAt(V.pts, d)), g = Math.exp(-Math.pow(q / (1 + 0.012 * d), 2));
      ratio = 1 - (1 - rc) * g;
      const wob = (1 - ratio) * 1.6;
      y += 0.05 * wob * Math.sin(clockNow * 6.1 + i * 2.3); z += 0.07 * wob * Math.sin(clockNow * 4.7 + i * 1.3);
    }
    x -= vAir * ratio * airStep; if (x < xa) x += span;
    airX[i] = x;
    const edge = clamp(Math.min((x - xa) / (0.1 * span), (xb - x) / (0.1 * span)), 0, 1), w = clamp((1 - ratio) * 3.2, 0, 1);
    for (let j = 0; j < 3; j++) airC[j] = fast[j] + (slow[j] - fast[j]) * w;
    (w > 0.22 ? airHot : airL).seg(x, GROUND + y, z, x + Ls * (0.3 + 0.7 * ratio), GROUND + y, z, airC, (0.55 + 0.45 * w) * edge);
  }
}

function build() {
  ground.begin(); thin.begin(); bike.begin(); rider.begin(); packThin.begin(); packBike.begin(); packBody.begin(); crowdL.begin(); vehL.begin(); airL.begin(); airHot.begin();

  /* Boden: Randlinien und Marken, die mit der Fahrgeschwindigkeit nach hinten laufen */
  const gIn = intro.active ? smooth(1.2, 3.0, intro.t) : 1;
  const gx = zoomX - 0.09, gh = 2.4 + (zoomR - RADIUS), gs = gh / 6, span = 2 * gh + 0.6;
  const rw = roadHalf, tick = 0.17 * rw / 0.55;
  for (const z of [zoomZ - rw, zoomZ + rw]) for (let i = 0; i < 12; i++) {
    const x0 = gx - gh + i * gs, m = (x0 + gs / 2 - gx) / gh;
    ground.seg(x0, GROUND, z, x0 + gs, GROUND, z, COL.ground, (1 - m * m) * gIn);
  }
  for (let k = 0; k < 9; k++) {
    const x = ((((k * span / 9 - road) % span) + span) % span) - span / 2, f = (1 - (x / (span / 2)) ** 2) * gIn;
    ground.seg(gx + x, GROUND, zoomZ - rw, gx + x, GROUND, zoomZ - rw + tick, COL.ground, f * 1.5);
    ground.seg(gx + x, GROUND, zoomZ + rw - tick, gx + x, GROUND, zoomZ + rw, COL.ground, f * 1.5);
  }

  drawRider(bike, thin, rider, COL.bike, COL.thin, COL.rider, crank, true);

  /* Mitfahrer in der Reihe: Platz 1 fährt vorn, der eigene Fahrer steht im Ursprung */
  if (ride.mode === 'reihe' && packIn > 0.01) {
    for (let k = 1; k <= 4; k++) {
      if (k === ride.place) continue;
      packThin.ox = packBike.ox = packBody.ox = (ride.place - k) * PITCH;
      drawRider(packBike, packThin, packBody, COL.packBike, COL.packThin, COL.pack, crank + k * 1.7, false);
    }
  }
  if (ride.mode === 'peloton' && crowdIn > 0.01) drawCrowd();
  const V = VEH[ride.mode];
  if (V && vehIn > 0.01) {
    const x0 = FA[0] + WHEEL + gapNow, zl = -(V.w + 0.45), xf = FA[0] + WHEEL;
    if (ride.mode === 'auto') drawCar(vehL, x0); else drawMoto(vehL, x0);
    /* Maßlinie für den Abstand */
    vehL.seg(xf, GROUND, zl, x0, GROUND, zl, COL.arc);
    vehL.seg(xf, GROUND, zl - 0.14, xf, GROUND, zl + 0.14, COL.arc); vehL.seg(x0, GROUND, zl - 0.14, x0, GROUND, zl + 0.14, COL.arc);
    gap3.set((xf + x0) / 2, GROUND, zl);
    drawAir(V, x0);
  }

  /* Windpfeil auf Oberkörperhöhe: zeigt aus der Windrichtung auf den Fahrer, Länge nach Windstärke */
  if (ride.wind > 0) {
    const a = ride.windDir * DEG, cx = Math.cos(a), cz = Math.sin(a), y = 0.62, r0 = 0.8, r1 = r0 + 0.2 + 0.35 * ride.wind / 40;
    const W3 = (ra, oa, rb, ob) => rider.seg(0.05 + ra * cx - oa * cz, y, ra * cz + oa * cx, 0.05 + rb * cx - ob * cz, y, rb * cz + ob * cx, COL.arc);
    W3(r1, 0, r0, 0); W3(r0, 0, r0 + 0.15, 0.085); W3(r0, 0, r0 + 0.15, -0.085);
    W3(r1 - 0.05, 0.15, r0 + 0.22, 0.15); W3(r1 - 0.05, -0.15, r0 + 0.22, -0.15);
    wind3.set(0.05 + r1 * cx, y, r1 * cz);
  }
  ground.end(); thin.end(); bike.end(); rider.end(); packThin.end(); packBike.end(); packBody.end(); crowdL.end(); vehL.end(); airL.end(); airHot.end();
  packThin.mat.opacity = 0.9 * packIn; packBike.mat.opacity = packIn; packBody.mat.opacity = packIn;
  crowdL.mat.opacity = crowdIn; vehL.mat.opacity = vehIn; airL.mat.opacity = 0.8 * vehIn; airHot.mat.opacity = 0.9 * vehIn;
  /* weit herausgezoomt werden die Linien des eigenen Fahrers dünner */
  const ws = clamp(2.4 * RADIUS / zoomR, 0.45, 1);
  rider.mat.linewidth = rider.width * ws; bike.mat.linewidth = bike.width * ws; glowMat.linewidth = 9 * ws;
  for (let i = 0; i < 17; i++) {
    const s = intro.active ? pop((intro.t - kpAt(i)) / 0.35) : 1;
    kps[i].visible = s > 0.001; kps[i].scale.setScalar(Math.max(s, 0.001));
  }
}

/* ---------- Kamera: Scrollen dreht um eine geneigte Achse, Ziehen verändert den Blickwinkel ---------- */
const AZ0 = 38 * DEG, EL0 = 24 * DEG, TILT = 18 * DEG, TURN = TAU;
const AXIS = new THREE.Vector3(-Math.sin(TILT) * Math.sin(AZ0), Math.cos(TILT), -Math.sin(TILT) * Math.cos(AZ0)).normalize();
const OFF0 = new THREE.Vector3(Math.cos(EL0) * Math.sin(AZ0), Math.sin(EL0), Math.cos(EL0) * Math.cos(AZ0));
const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
const off = OFF0.clone();
let applied = 0, velYaw = 0, velPitch = 0, dragging = false, lastX = 0, lastY = 0, lastT = 0;

const progress = () => { const max = root.scrollHeight - innerHeight; return max > 0 ? clamp(scrollY / max, 0, 1) : 0; };
function orbit(yaw, pitch) {
  off.applyAxisAngle(UP, yaw);
  const el = Math.asin(clamp(off.y, -1, 1)), d = clamp(el + pitch, -0.42, 1.15) - el;
  if (d) { tmp.crossVectors(UP, off).normalize(); off.applyAxisAngle(tmp, -d); }
  off.normalize();
}
function updateCamera(dt) {
  /* Der Scroll-Anteil wird als Differenz auf den aktuellen Blickwinkel gedreht.
     Deshalb läuft die Bewegung nach einem Drag vom gewählten Winkel aus weiter. */
  const step = (progress() - applied) * (reduce ? 1 : 1 - Math.exp(-dt * 7));
  if (Math.abs(step) > 1e-7) { off.applyAxisAngle(AXIS, step * TURN); applied += step; }
  if (!dragging && (Math.abs(velYaw) > 1e-3 || Math.abs(velPitch) > 1e-3)) {
    orbit(velYaw * dt, velPitch * dt);
    const f = Math.exp(-dt * 5); velYaw *= f; velPitch *= f;
  }
  TARGET.x = zoomX; TARGET.z = zoomZ; dist = zoomR / sinHalf;
  camera.position.copy(TARGET).addScaledVector(off, dist);
  camera.lookAt(TARGET);
}
canvas.addEventListener('pointerdown', e => {
  dragging = true; lastX = e.clientX; lastY = e.clientY; lastT = performance.now(); velYaw = velPitch = 0;
  canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY, now = performance.now(), dt = Math.max(8, now - lastT) / 1000;
  const yaw = -dx * 0.0065, pitch = dy * 0.005;
  orbit(yaw, pitch);
  velYaw = reduce ? 0 : yaw / dt * 0.6; velPitch = reduce ? 0 : pitch / dt * 0.6;
  lastX = e.clientX; lastY = e.clientY; lastT = now;
});
const endDrag = () => { dragging = false; canvas.classList.remove('dragging'); };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') { orbit(0.14, 0); e.preventDefault(); }
  if (e.key === 'ArrowRight') { orbit(-0.14, 0); e.preventDefault(); }
});

function fit() {
  const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const vf = camera.fov * DEG, hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  sinHalf = Math.sin(Math.min(vf, hf) / 2);
  dist = zoomR / sinHalf;
  camera.updateProjectionMatrix();
  for (const m of lineMats) m.resolution.set(w, h);
}
new ResizeObserver(fit).observe(view);

/* ---------- Anzeigen ---------- */
const set = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const de = (v, n) => v.toFixed(n).replace('.', ',');
const E = { now: $('kneeNow'), kneeSub: $('kneeSub'), spd: $('spd'), spdSub: $('spdSub'), wkg: $('wkg'), wkgSub: $('wkgSub'), kcal: $('kcal'), kj: $('kj'),
  tag: $('tag'), tagVal: $('tagVal'), lead: $('lead'), line: $('leadLine'), dot: $('leadDot'), cap: $('cap'), out: $('saddleOut') };
function range() {
  /* Kniebeugung am unteren Totpunkt; Richtbereich dynamisch 30–40° */
  const flex = 180 - legPose(Math.PI, saddleH).angle, ok = flex >= 30 && flex <= 40;
  set(E.kneeSub, 'Beugung ' + flex.toFixed(0) + '° · ' + (ok ? 'passt' : flex > 40 ? 'zu tief' : 'zu hoch'));
  E.kneeSub.classList.toggle('off', !ok);
  set(E.out, de(saddleH * 100, 1) + ' cm');
}
let srcSig = '';
function perf() {
  const seg = SEGS[ride.seg];
  const paved = seg && seg.surf === 'pflaster';
  effGrade = seg ? seg.grade : ride.grade; effSurf = paved ? 'pflaster' : ride.surface;
  const cda = CDA[ride.pos], crr = crrOf(effSurf, ride.bar), kv = vibOf(effSurf, ride.bar), rho = seg && seg.alt ? rhoAt(seg.alt) : RHO0;
  const W = ride.wind / 3.6, wa = ride.windDir * DEG;
  const draft = draftOf(), wx = W * Math.cos(wa), wy = W * Math.sin(wa), total = ride.mass + BIKE_KG;
  ride.v = speedFor(ride.power, total, effGrade, cda * draft, crr, wx, wy, rho, kv);
  const kj = ride.power * 3.6, r10 = x => Math.round(x / 10) * 10, kmh = ride.v * 3.6;
  set(E.spd, de(kmh, 1));
  const vam = ride.v * Math.sin(Math.atan(effGrade / 100)) * 3600, time = seg ? seg.km * 1000 / Math.max(ride.v, 0.05) : 0;
  set(E.spdSub, effGrade > 0 ? 'VAM ' + r10(vam) + ' m/h' : 'Entfaltung ' + de(ride.v / (ride.cad / 60), 1) + ' m');
  set(E.wkg, de(ride.power / ride.mass, 2));
  const saved = Math.round(powerAt(ride.v, total, effGrade, cda, crr, wx, wy, rho, kv) - ride.power);
  set(E.wkgSub, draft !== 1 ? (saved >= 0 ? 'spart ' + saved : 'kostet ' + (-saved)) + ' W ggü. solo' : ride.power + ' W bei ' + ride.mass + ' kg');
  set(E.kcal, r10(kj / GE_HI / 4.184) + '–' + r10(kj / GE_LO / 4.184)); set(E.kj, String(Math.round(kj)));
  set($('pwVal'), ride.power + ' W'); set($('massVal'), ride.mass + ' kg'); set($('cadVal'), ride.cad + ' rpm');
  set($('wkgVal'), de(ride.power / ride.mass, 1) + ' W/kg'); set($('posVal'), ride.pos === 'drops' ? 'Unterlenker' : 'aufrecht');
  set($('surfVal'), SURF_NAMES[SURF_KEYS.indexOf(effSurf)]);
  set($('gradeVal'), (effGrade > 0 ? '+' : '') + de(effGrade, 1) + ' %');
  $('grade').disabled = !!seg; $('surf').disabled = !!paved;
  $('grade').value = seg ? clamp(effGrade, -5, 25) : ride.grade; $('surf').value = SURF_KEYS.indexOf(effSurf);
  set($('windVal'), ride.wind ? ride.wind + ' km/h' : 'still');
  set($('dirVal'), DIRS[Math.round(ride.windDir / 45) % 8]); set($('windTagVal'), ride.wind + ' km/h');
  /* Reifendruck wirkt, wo es Messungen dazu gibt: glatter Boden und Kopfsteinpflaster */
  const press = effSurf === 'glatt' || effSurf === 'pflaster';
  $('bar').disabled = !press;
  set($('barVal'), press ? de(ride.bar, 1) + ' bar' : 'nicht belegt');

  const V = VEH[ride.mode], lined = ride.mode === 'reihe', pel = ride.mode === 'peloton';
  set($('grpVal'), MODE_NAMES[MODES.indexOf(ride.mode)]);
  $('place').disabled = !(lined || pel);
  set($('placeVal'), lined ? ride.place + ' von 4' : pel ? PELO[ride.place - 1].name : '–');
  $('gap').disabled = !V;
  set($('gapVal'), V ? (measured(ride.gap) ? '' : '~') + de(ride.gap, ride.gap === 2.64 ? 2 : 1) + ' m' : '–');
  set($('gapTagVal'), V ? de(ride.gap, ride.gap === 2.64 ? 2 : 1) + ' m · ' + Math.round(draft * 100) + ' % Luftwiderstand' : '–');
  set($('segVal'), seg ? seg.name : 'freie Fahrt');

  /* Strecke: Zeit bei gleichmäßiger Fahrt über die mittlere Steigung, daneben die Strava-Bestzeit als eigene Kacheln */
  $('segCell').hidden = $('komCell').hidden = !seg;
  if (seg) {
    set($('segT'), clock2(time));
    set($('segTSub'), de(seg.km, seg.km < 3 ? 2 : 1) + ' km · ' + (seg.up ?? seg.gain) + ' Hm · ' + de(seg.grade, 1) + ' %');
    if (seg.kom) {
      const diff = time - seg.kom[0];
      set($('komT'), clock2(seg.kom[0])); set($('komDiff'), (diff >= 0 ? '+' : '−') + clock2(Math.abs(diff)));
      set($('komSub'), (seg.kom[1] ? seg.kom[1] + ' · ' : '') + seg.kom[2]);
    } else { set($('komT'), '–'); set($('komDiff'), ''); set($('komSub'), 'nicht verifiziert'); }
  }

  /* Quellen, die für die aktuelle Einstellung gelten: Text kommt aus dem Quellenabschnitt am Seitenende */
  const keys = ['martin', 'cda', effSurf === 'glatt' ? 'glatt' : effSurf === 'pflaster' ? 'pflaster' : 'rau'];
  if (effSurf === 'pflaster') keys.push('glatt'); else if (effSurf !== 'glatt') keys.push('druck');
  if (ride.wind > 0) keys.push('wind');
  if (ride.mode !== 'solo') keys.push(ride.mode);
  if (V) keys.push('air');
  if (seg && seg.alt) keys.push('rho');
  keys.push('ge', 'knie');
  const sig = keys.join() + '|' + ride.seg;
  if (sig !== srcSig) {
    srcSig = sig;
    let html = '';
    if (seg) { const dt = document.querySelectorAll('#segSrc > dt')[ride.seg - 1], dd = dt && dt.nextElementSibling; if (dd) html += '<dt>' + dt.innerHTML + '</dt><dd>' + dd.innerHTML + '</dd>'; }
    for (const k of keys) { const dt = document.querySelector('#modell dt[data-k="' + k + '"]'), dd = dt && dt.nextElementSibling; if (dd) html += '<dt>' + dt.innerHTML + '</dt><dd>' + dd.innerHTML + '</dd>'; }
    $('srcNow').innerHTML = html;
  }

  const warn = [];
  if (draft !== 1 && ride.wind > 0 && ride.windDir % 180 !== 0) warn.push('Windschatten ist nur für Wind von vorn oder hinten belegt');
  if (effSurf === 'pflaster' && (kmh > 30 || kmh < 10 || ride.bar < 3.5 || ride.bar > 5.5)) warn.push('Pflaster nur für 10–30 km/h und 3,5–5,5 bar gemessen, außerhalb hochgerechnet');
  const note = pel ? ' · ' + PELO[ride.place - 1].note + ' · Tempo, das du mit dieser Leistung im Feld halten könntest' : '';
  set($('assume'), 'CdA ' + de(cda, 2) + ' m²' + (draft !== 1 ? ' × ' + de(draft, draft < 0.1 ? 3 : 2) + ' im Windschatten' : '') + ' · Crr ' + de(crr, 4)
    + (kv ? ' + ' + Math.round(kv * ride.v * ride.v) + ' W Vibration' : '') + ' · Rad 8 kg · Luft ' + de(rho, 3) + ' kg/m³ · Kette 97,7 %' + note + (warn.length ? ' · ' + warn.join(' · ') : ''));
  $('assume').classList.toggle('off', warn.length > 0);
}
$('saddle').addEventListener('input', e => { saddleH = +e.target.value / 100; range(); });
for (const [id, key] of [['grade', 'grade'], ['cad', 'cad'], ['wind', 'wind'], ['windDir', 'windDir'], ['bar', 'bar']]) $(id).addEventListener('input', e => { ride[key] = +e.target.value; perf(); });
/* Watt, W/kg und Gewicht hängen zusammen: Watt und Gewicht bestimmen W/kg, der W/kg-Regler stellt die Watt nach */
const syncWkg = () => { $('wkgIn').value = clamp(ride.power / ride.mass, 0.5, 8); };
$('pw').addEventListener('input', e => { ride.power = powerOf(+e.target.value); syncWkg(); perf(); });
$('wkgIn').addEventListener('input', e => { ride.power = clamp(Math.round(+e.target.value * ride.mass / 5) * 5, P_MIN, P_MAX); $('pw').value = sliderOf(ride.power); perf(); });
$('mass').addEventListener('input', e => { ride.mass = +e.target.value; syncWkg(); perf(); });
$('grp').addEventListener('input', e => {
  ride.mode = MODES[+e.target.value];
  if (VEH[ride.mode]) { ride.gap = gapOf(gapSlider(ride.gap)); $('gap').value = gapSlider(ride.gap); }
  perf();
});
$('gap').addEventListener('input', e => { if (VEH[ride.mode]) { ride.gap = gapOf(+e.target.value); perf(); } });
$('seg').addEventListener('input', e => {
  ride.seg = +e.target.value;
  /* Asphaltanstiege: Boden bleibt wählbar zwischen glatt und Asphalt; Pflasterstrecken legen den Boden fest */
  const g = SEGS[ride.seg];
  if (g && g.surf === 'asphalt' && ride.surface !== 'glatt') ride.surface = 'asphalt';
  perf();
});
$('place').addEventListener('input', e => { ride.place = +e.target.value; perf(); });
$('pos').addEventListener('input', e => { ride.pos = +e.target.value ? 'drops' : 'hoods'; perf(); });
$('surf').addEventListener('input', e => { ride.surface = SURF_KEYS[+e.target.value]; perf(); });
$('pw').value = sliderOf(ride.power); syncWkg();

function hud() {
  set(E.now, kneeAngle.toFixed(0)); set(E.tagVal, de(kneeAngle, 1) + '°');
  let cap = '';
  if (intro.active) {
    const t = intro.t;
    if (t < 0.95) cap = 'Keypoints ' + clamp(Math.floor((t - 0.1) / 0.04) + 1, 0, 17) + '/17';
    else if (t < 1.9) cap = 'Skelett verbinden';
    else if (t < 3.0) cap = 'Rad zeichnen';
  }
  set(E.cap, cap);
  const show = !intro.active || intro.t > 2.5;
  E.tag.classList.toggle('on', show); E.lead.classList.toggle('on', show);
  const showWind = show && ride.wind > 0;
  $('windTag').classList.toggle('on', showWind);
  if (showWind) {
    tmp.copy(wind3).applyMatrix4(rig.matrixWorld).project(camera);
    const w = view.clientWidth, h = view.clientHeight, wt = $('windTag');
    const x = clamp((tmp.x * 0.5 + 0.5) * w - wt.offsetWidth / 2, 6, w - wt.offsetWidth - 6), y = clamp((-tmp.y * 0.5 + 0.5) * h - 34, 48, h - 56);
    wt.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  const showGap = show && !!VEH[ride.mode] && vehIn > 0.5, gt = $('gapTag');
  gt.classList.toggle('on', showGap);
  if (showGap) {
    tmp.copy(gap3).applyMatrix4(rig.matrixWorld).project(camera);
    const w = view.clientWidth, h = view.clientHeight;
    const x = clamp((tmp.x * 0.5 + 0.5) * w - gt.offsetWidth / 2, 6, w - gt.offsetWidth - 6), y = clamp((-tmp.y * 0.5 + 0.5) * h + 10, 48, h - 30);
    gt.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  if (show) {
    tmp.copy(knee3).applyMatrix4(rig.matrixWorld).project(camera);
    const w = view.clientWidth, h = view.clientHeight, x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
    const tw = E.tag.offsetWidth, tx = clamp(x + 34, 6, w - tw - 6), ty = clamp(y - 58, 48, h - 30);
    E.tag.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
    E.dot.setAttribute('cx', x); E.dot.setAttribute('cy', y);
    E.line.setAttribute('x1', x + 4); E.line.setAttribute('y1', y - 4); E.line.setAttribute('x2', tx); E.line.setAttribute('y2', ty + 22);
  }
}

const playBtn = $('btnPlay');
const showPlay = () => { const t = playing ? 'Pause' : 'Weiter'; playBtn.classList.toggle('paused', !playing); playBtn.setAttribute('aria-label', t); playBtn.title = t; };
playBtn.addEventListener('click', () => { playing = !playing; showPlay(); });
$('btnBuild').addEventListener('click', () => { intro.active = true; intro.t = 0; spin = 0; });
$('btnReset').addEventListener('click', () => { off.copy(OFF0).applyAxisAngle(AXIS, applied * TURN); velYaw = velPitch = 0; });
showPlay();

/* ---------- Schleife ---------- */
let last = performance.now(), clock = 0, tilt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!reduce) clock += dt;
  if (intro.active) { intro.t += dt; if (intro.t > INTRO_END) intro.active = false; }
  const want = playing && (!intro.active || intro.t > 2.7) ? 1 : 0;
  spin += (want - spin) * (1 - Math.exp(-dt * 2.5));
  crank += ride.cad / 60 * TAU * spin * dt; wheel += ride.v / WHEEL * spin * dt; road += ride.v * spin * dt;
  /* Steigung: die Gruppe dreht sich um den Punkt auf der Straße unter dem Tretlager */
  tilt += (Math.atan(effGrade / 100) - tilt) * (reduce ? 1 : 1 - Math.exp(-dt * 5));
  rig.rotation.z = tilt;
  rig.position.set(-GROUND * Math.sin(tilt), GROUND - GROUND * Math.cos(tilt), 0);
  posNow += ((ride.pos === 'drops' ? 1 : 0.5) - posNow) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
  if (!reduce) {
    /* leichtes Rütteln auf grobem Untergrund, rein optisch */
    const amp = SHAKE[effSurf] * spin * Math.min(1, ride.v / 5);
    rig.position.y += amp * (Math.sin(clock * 61) + 0.6 * Math.sin(clock * 97.3 + 1.3)) / 1.6;
  }
  /* Gruppe, Peloton, Fahrzeug: das Bild weitet sich auf die ganze Formation, die anderen blenden ein */
  const ez = reduce ? 1 : 1 - Math.exp(-dt * 3), on = !intro.active, V = VEH[ride.mode];
  let tx = 0.09, tz = 0, tr = RADIUS, rw = 0.55;
  if (on && ride.mode === 'reihe') { tx += (2 * ride.place - 5) / 2 * PITCH; tr = RADIUS + 3 * PITCH * 0.45; }
  else if (on && ride.mode === 'peloton') {
    const m = PELO[ride.place - 1];
    tx = (m.row - 9) * ROWP; tz = -(m.idx - (PEL_ROWS[m.row - 1] - 1) / 2) * LAT; tr = 13.4; rw = 5.6;
  } else if (on && V) { const x1 = FA[0] + WHEEL + ride.gap + V.len; tx = (x1 - 0.75) / 2; tr = (x1 + 0.75) / 2 + 0.8; rw = 1.75; }
  zoomX += (tx - zoomX) * ez; zoomZ += (tz - zoomZ) * ez; zoomR += (tr - zoomR) * ez; roadHalf += (rw - roadHalf) * ez;
  gapNow += (ride.gap - gapNow) * (reduce ? 1 : 1 - Math.exp(-dt * 5));
  packIn += ((on && ride.mode === 'reihe' ? 1 : 0) - packIn) * ez;
  crowdIn += ((on && ride.mode === 'peloton' ? 1 : 0) - crowdIn) * ez;
  vehIn += ((on && V ? 1 : 0) - vehIn) * ez;
  airStep = dt * spin; clockNow = clock;
  rig.updateMatrixWorld();
  updateCamera(dt); build();
  renderer.render(scene, camera);
  hud();
  requestAnimationFrame(frame);
}
applyAccent(accentIdx); fit(); range(); perf();
root.classList.add('live');
requestAnimationFrame(frame);

/* Sprung zu den Quellen klappt die erste Liste am Seitenende auf */
for (const a of document.querySelectorAll('a[href="#modell"]')) a.addEventListener('click', () => { const d = document.querySelector('#modell details'); if (d) d.open = true; });

/* ---------- Reglerfenster: am Desktop frei verschiebbar, mobil als Blatt am unteren Rand ---------- */
{
  const panel = $('panel'), openBtn = $('panelOpen'), head = $('panelHead'), wide = matchMedia('(min-width:960px)');
  const tabs = [...panel.querySelectorAll('[role=tab]')];
  const load = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
  const save = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ohne Speicher bleibt es beim Standard */ } };
  let at = null, grab = null;
  try { at = JSON.parse(load('alohaPanel')); } catch { at = null; }
  function place() {
    if (!wide.matches || !at) { panel.style.left = panel.style.top = panel.style.bottom = ''; return; }
    const x = clamp(at.x, 8, Math.max(8, innerWidth - panel.offsetWidth - 8)), y = clamp(at.y, 64, Math.max(64, innerHeight - panel.offsetHeight - 8));
    panel.style.left = x + 'px'; panel.style.top = y + 'px'; panel.style.bottom = 'auto';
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
    const r = panel.getBoundingClientRect(); grab = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    head.setPointerCapture(e.pointerId); head.classList.add('dragging');
  });
  head.addEventListener('pointermove', e => { if (grab) { at = { x: e.clientX - grab.dx, y: e.clientY - grab.dy }; place(); } });
  const drop = () => { if (!grab) return; grab = null; head.classList.remove('dragging'); save('alohaPanel', JSON.stringify(at)); };
  head.addEventListener('pointerup', drop); head.addEventListener('pointercancel', drop);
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
}
