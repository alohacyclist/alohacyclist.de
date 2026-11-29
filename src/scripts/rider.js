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
const BIKE_KG = 8, RHO = 1.225, CHAIN = 0.97698, GRAV = 9.81;
/* Bruttowirkungsgrad trainierter Radfahrer: 20,4 % und 21,9 % als Gruppenmittel (Horowitz et al. 1994) */
const GE_LO = 0.204, GE_HI = 0.219;
const ride = { power: 200, mass: 75, grade: 0, cad: 85, pos: 'hoods', wind: 0, windDir: 0, surface: 'glatt', bar: 6, group: 1, place: 2, v: 0 };
/* Windschatten: Anteil des Luftwiderstands gegenüber der Solofahrt je Platz in einer Reihe von vier Fahrern.
   Feldmessung im Velodrom (Mannschaftsverfolgung): 4 %, 42 %, 48 % und 47 % weniger auf Platz 1 bis 4. */
const DRAFT = { 4: [0.96, 0.58, 0.52, 0.53] };
const draftOf = () => (ride.group > 1 ? DRAFT[ride.group][ride.place - 1] : 1);
const PITCH = 1.9;  /* Abstand von Tretlager zu Tretlager in der Reihe, nur für die Darstellung */
/* Luftwiderstandsfläche aus dem Windkanal: aufrecht 0,32 m², Unterlenker 0,26 m² (Kyle & Burke, nach Crouch et al. 2017, Tab. 4) */
const CDA = { hoods: 0.32, drops: 0.26 };
const lerp3 = (a, b, c, p) => (p < 0.5 ? a + (b - a) * p * 2 : b + (c - b) * (p - 0.5) * 2);
/* Rollwiderstand. Glatter Boden: Cr = 0,1071 · p^-0,477, p in kPa, gemessen von 150 bis 1200 kPa (Grappe et al. 1999).
   Asphalt und Schotter: feste Messwerte einer Feldmessung (Procedia Engineering 2016); dort ist kein Druckeinfluss belegt. */
const SURF = { glatt: null, asphalt: 0.01221, fein: 0.01468, grob: 0.01832 };
const DIRS = ['von vorn', 'vorn rechts', 'von rechts', 'hinten rechts', 'von hinten', 'hinten links', 'von links', 'vorn links'];
const SURF_KEYS = ['glatt', 'asphalt', 'fein', 'grob'], SURF_NAMES = ['glatt', 'Asphalt', 'Schotter fein', 'Schotter grob'];
/* Leistungsregler quadratisch gestuft: feine Schritte im Alltagsbereich, bis 2000 W am Anschlag */
const P_MIN = 50, P_MAX = 2000;
const powerOf = t => Math.round((P_MIN + (P_MAX - P_MIN) * (t / 1000) ** 2) / 5) * 5;
const sliderOf = p => Math.round(1000 * Math.sqrt((clamp(p, P_MIN, P_MAX) - P_MIN) / (P_MAX - P_MIN)));
const SHAKE = { glatt: 0, asphalt: 0.0006, fein: 0.002, grob: 0.0035 };  /* nur Optik, kein Messwert */
const crrOf = (surface, bar) => SURF[surface] ?? 0.1071 * Math.pow(bar * 100, -0.477);
/* Wind: wx bläst der Fahrt entgegen, wy quer dazu. Bremskraft = ½·ρ·CdA·u·(v + wx) mit Scheinwind u (Isvan 2015, konstantes CdA) */
function powerAt(v, total, gradePct, cda, crr, wx, wy) {
  const th = Math.atan(gradePct / 100), inline = v + wx, u = Math.hypot(inline, wy);
  /* Hangabtrieb und Rollen + Luft + Lagerreibung der Laufräder (0,091 + 0,0087 · v) */
  return v * (total * GRAV * (Math.sin(th) + crr * Math.cos(th)) + 0.5 * RHO * cda * u * inline + 0.091 + 0.0087 * v) / CHAIN;
}
function speedFor(power, total, gradePct, cda, crr, wx, wy) {
  let lo = 0, hi = 70;
  for (let i = 0; i < 50; i++) { const v = (lo + hi) / 2; if (powerAt(v, total, gradePct, cda, crr, wx, wy) < power) lo = v; else hi = v; }
  return (lo + hi) / 2;
}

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
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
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
    this.cap = cap; this.mode = mode; this.lag = lag; this.gap = gap; this.n = 0; this.ox = 0;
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
    p[o] = ax + this.ox; p[o + 1] = ay; p[o + 2] = az; p[o + 3] = bx + this.ox; p[o + 4] = by; p[o + 5] = bz;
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
const glowMat = new LineMaterial({ linewidth: 9, vertexColors: true, transparent: true, opacity: 0.14, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
const glow = new LineSegments2(rider.geo, glowMat); glow.frustumCulled = false;
[ground.mesh, packThin.mesh, packBike.mesh, packBody.mesh, thin.mesh, bike.mesh, glow, rider.mesh].forEach((m, i) => { m.renderOrder = i + 1; rig.add(m); });
const lineMats = [ground.mat, packThin.mat, packBike.mat, packBody.mat, thin.mat, bike.mat, rider.mat, glowMat];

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
let zoomX = 0.09, zoomR = 1.1, packIn = 0, sinHalf = 0.24;
const knee3 = new THREE.Vector3(), wind3 = new THREE.Vector3();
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

function build() {
  ground.begin(); thin.begin(); bike.begin(); rider.begin(); packThin.begin(); packBike.begin(); packBody.begin();

  /* Boden: Randlinien und Marken, die mit der Fahrgeschwindigkeit nach hinten laufen */
  const gIn = intro.active ? smooth(1.2, 3.0, intro.t) : 1;
  const gx = zoomX - 0.09, gh = 2.4 + (zoomR - RADIUS), gs = gh / 6, span = 2 * gh + 0.6;
  for (const z of [-0.55, 0.55]) for (let i = 0; i < 12; i++) {
    const x0 = gx - gh + i * gs, m = (x0 + gs / 2 - gx) / gh;
    ground.seg(x0, GROUND, z, x0 + gs, GROUND, z, COL.ground, (1 - m * m) * gIn);
  }
  for (let k = 0; k < 9; k++) {
    const x = ((((k * span / 9 - road) % span) + span) % span) - span / 2, f = (1 - (x / (span / 2)) ** 2) * gIn;
    ground.seg(gx + x, GROUND, -0.55, gx + x, GROUND, -0.38, COL.ground, f * 1.5);
    ground.seg(gx + x, GROUND, 0.38, gx + x, GROUND, 0.55, COL.ground, f * 1.5);
  }

  drawRider(bike, thin, rider, COL.bike, COL.thin, COL.rider, crank, true);

  /* Mitfahrer: Platz 1 fährt vorn, der eigene Fahrer steht im Ursprung */
  if (ride.group > 1 && packIn > 0.01) {
    for (let k = 1; k <= ride.group; k++) {
      if (k === ride.place) continue;
      packThin.ox = packBike.ox = packBody.ox = (ride.place - k) * PITCH;
      drawRider(packBike, packThin, packBody, COL.packBike, COL.packThin, COL.pack, crank + k * 1.7, false);
    }
  }

  /* Windpfeil auf Oberkörperhöhe: zeigt aus der Windrichtung auf den Fahrer, Länge nach Windstärke */
  if (ride.wind > 0) {
    const a = ride.windDir * DEG, cx = Math.cos(a), cz = Math.sin(a), y = 0.62, r0 = 0.8, r1 = r0 + 0.2 + 0.35 * ride.wind / 40;
    const W3 = (ra, oa, rb, ob) => rider.seg(0.05 + ra * cx - oa * cz, y, ra * cz + oa * cx, 0.05 + rb * cx - ob * cz, y, rb * cz + ob * cx, COL.arc);
    W3(r1, 0, r0, 0); W3(r0, 0, r0 + 0.15, 0.085); W3(r0, 0, r0 + 0.15, -0.085);
    W3(r1 - 0.05, 0.15, r0 + 0.22, 0.15); W3(r1 - 0.05, -0.15, r0 + 0.22, -0.15);
    wind3.set(0.05 + r1 * cx, y, r1 * cz);
  }
  ground.end(); thin.end(); bike.end(); rider.end(); packThin.end(); packBike.end(); packBody.end();
  packThin.mat.opacity = 0.9 * packIn; packBike.mat.opacity = packIn; packBody.mat.opacity = packIn;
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
  TARGET.x = zoomX; dist = zoomR / sinHalf;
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
function perf() {
  const cda = CDA[ride.pos], crr = crrOf(ride.surface, ride.bar), smooth0 = ride.surface === 'glatt';
  const W = ride.wind / 3.6, wa = ride.windDir * DEG;
  const draft = draftOf(), wx = W * Math.cos(wa), wy = W * Math.sin(wa), total = ride.mass + BIKE_KG;
  ride.v = speedFor(ride.power, total, ride.grade, cda * draft, crr, wx, wy);
  const kj = ride.power * 3.6, r10 = x => Math.round(x / 10) * 10;
  set(E.spd, de(ride.v * 3.6, 1));
  const vam = ride.v * Math.sin(Math.atan(ride.grade / 100)) * 3600;
  set(E.spdSub, ride.grade > 0 ? 'VAM ' + r10(vam) + ' m/h' : 'Entfaltung ' + de(ride.v / (ride.cad / 60), 1) + ' m');
  set(E.wkg, de(ride.power / ride.mass, 2)); 
  const saved = Math.round(powerAt(ride.v, total, ride.grade, cda, crr, wx, wy) - ride.power);
  set(E.wkgSub, ride.group > 1 ? (saved >= 0 ? 'spart ' + saved : 'kostet ' + (-saved)) + ' W ggü. solo' : ride.power + ' W bei ' + ride.mass + ' kg');
  set(E.kcal, r10(kj / GE_HI / 4.184) + '–' + r10(kj / GE_LO / 4.184)); set(E.kj, String(Math.round(kj)));
  set($('pwVal'), ride.power + ' W'); set($('massVal'), ride.mass + ' kg'); set($('cadVal'), ride.cad + ' rpm');
  set($('wkgVal'), de(ride.power / ride.mass, 1) + ' W/kg'); set($('posVal'), ride.pos === 'drops' ? 'Unterlenker' : 'aufrecht');
  set($('surfVal'), SURF_NAMES[SURF_KEYS.indexOf(ride.surface)]);
  set($('gradeVal'), (ride.grade > 0 ? '+' : '') + de(ride.grade, 1) + ' %');
  set($('windVal'), ride.wind ? ride.wind + ' km/h' : 'still');
  set($('dirVal'), DIRS[Math.round(ride.windDir / 45) % 8]); set($('windTagVal'), ride.wind + ' km/h');
  $('bar').disabled = !smooth0;
  set($('barVal'), smooth0 ? de(ride.bar, 1) + ' bar' : 'nicht belegt');
  const side = ride.group > 1 && ride.wind > 0 && ride.windDir % 180 !== 0;
  set($('grpVal'), ride.group > 1 ? ride.group + 'er-Reihe' : 'solo'); $('place').disabled = ride.group === 1;
  set($('placeVal'), ride.group > 1 ? ride.place + ' von ' + ride.group : '–');
  set($('assume'), 'CdA ' + de(cda, 2) + ' m²' + (ride.group > 1 ? ' × ' + de(draft, 2) + ' im Windschatten' : '') + ' · Crr ' + de(crr, 4) + ' · Rad 8 kg · Luft 1,225 kg/m³ · Kette 97,7 %' + (side ? ' · Windschatten ist nur für Wind von vorn oder hinten belegt' : ''));
  $('assume').classList.toggle('off', side);
}
$('saddle').addEventListener('input', e => { saddleH = +e.target.value / 100; range(); });
for (const [id, key] of [['grade', 'grade'], ['cad', 'cad'], ['wind', 'wind'], ['windDir', 'windDir'], ['bar', 'bar']]) $(id).addEventListener('input', e => { ride[key] = +e.target.value; perf(); });
/* Watt, W/kg und Gewicht hängen zusammen: Watt und Gewicht bestimmen W/kg, der W/kg-Regler stellt die Watt nach */
const syncWkg = () => { $('wkgIn').value = clamp(ride.power / ride.mass, 0.5, 8); };
$('pw').addEventListener('input', e => { ride.power = powerOf(+e.target.value); syncWkg(); perf(); });
$('wkgIn').addEventListener('input', e => { ride.power = clamp(Math.round(+e.target.value * ride.mass / 5) * 5, P_MIN, P_MAX); $('pw').value = sliderOf(ride.power); perf(); });
$('mass').addEventListener('input', e => { ride.mass = +e.target.value; syncWkg(); perf(); });
$('grp').addEventListener('input', e => { ride.group = +e.target.value ? 4 : 1; perf(); });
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
  if (show) {
    tmp.copy(knee3).applyMatrix4(rig.matrixWorld).project(camera);
    const w = view.clientWidth, h = view.clientHeight, x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
    const tw = E.tag.offsetWidth, tx = clamp(x + 34, 6, w - tw - 6), ty = clamp(y - 58, 48, h - 30);
    E.tag.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
    E.dot.setAttribute('cx', x); E.dot.setAttribute('cy', y);
    E.line.setAttribute('x1', x + 4); E.line.setAttribute('y1', y - 4); E.line.setAttribute('x2', tx); E.line.setAttribute('y2', ty + 22);
  }
}

$('btnPlay').addEventListener('click', e => { playing = !playing; e.target.textContent = playing ? 'Pause' : 'Weiter'; });
$('btnBuild').addEventListener('click', () => { intro.active = true; intro.t = 0; spin = 0; });
$('btnReset').addEventListener('click', () => { off.copy(OFF0).applyAxisAngle(AXIS, applied * TURN); velYaw = velPitch = 0; });
if (reduce) $('btnPlay').textContent = 'Weiter';

/* ---------- Schleife ---------- */
let last = performance.now(), clock = 0, tilt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!reduce) clock += dt;
  if (intro.active) { intro.t += dt; if (intro.t > INTRO_END) intro.active = false; }
  const want = playing && (!intro.active || intro.t > 2.7) ? 1 : 0;
  spin += (want - spin) * (1 - Math.exp(-dt * 2.5));
  crank += ride.cad / 60 * TAU * spin * dt; wheel += ride.v / WHEEL * spin * dt; road += ride.v * spin * dt;
  /* Steigung: die Gruppe dreht sich um den Punkt auf der Straße unter dem Tretlager */
  tilt += (Math.atan(ride.grade / 100) - tilt) * (reduce ? 1 : 1 - Math.exp(-dt * 5));
  rig.rotation.z = tilt;
  rig.position.set(-GROUND * Math.sin(tilt), GROUND - GROUND * Math.cos(tilt), 0);
  posNow += ((ride.pos === 'drops' ? 1 : 0.5) - posNow) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
  if (!reduce) {
    /* leichtes Rütteln auf grobem Untergrund, rein optisch */
    const amp = SHAKE[ride.surface] * spin * Math.min(1, ride.v / 5);
    rig.position.y += amp * (Math.sin(clock * 61) + 0.6 * Math.sin(clock * 97.3 + 1.3)) / 1.6;
  }
  /* Gruppe: Bild weitet sich auf die ganze Reihe, Mitfahrer blenden ein */
  const n = ride.group, grp = n > 1 && !intro.active, ez = reduce ? 1 : 1 - Math.exp(-dt * 3);
  zoomX += ((grp ? (2 * ride.place - n - 1) / 2 * PITCH : 0) + 0.09 - zoomX) * ez;
  zoomR += ((grp ? RADIUS + (n - 1) * PITCH * 0.45 : RADIUS) - zoomR) * ez;
  packIn += ((grp ? 1 : 0) - packIn) * ez;
  rig.updateMatrixWorld();
  updateCamera(dt); build();
  renderer.render(scene, camera);
  hud();
  requestAnimationFrame(frame);
}
applyAccent(accentIdx); fit(); range(); perf();
root.classList.add('live');
requestAnimationFrame(frame);
