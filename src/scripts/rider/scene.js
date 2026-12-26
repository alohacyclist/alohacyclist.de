import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { $, reduce } from './util.js';

/* ---------- Renderer ---------- */
export const view = $('view'), canvas = $('gl');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setClearColor(0x000000, 0);
export const scene = new THREE.Scene();
/* Rad, Fahrer und Straße hängen an einer Gruppe, die sich mit der Steigung neigt */
export const rig = new THREE.Group(); scene.add(rig);
export const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 800);
export const TARGET = new THREE.Vector3(0.09, 0.52, 0), RADIUS = 1.1;

/* Farben stehen in veränderlichen Feldern, damit Szene und Akzent im laufenden Bild wechseln können. */
export const COL = { rider: [0, 0, 0], arc: [0, 0, 0], bike: [0, 0, 0], thin: [0, 0, 0], ground: [0, 0, 0], flash: [1, 1, 1], pack: [0, 0, 0], packBike: [0, 0, 0], packThin: [0, 0, 0] };
export const setCol = (arr, c) => { arr[0] = c.r; arr[1] = c.g; arr[2] = c.b; };

/* ---------- Aufbau: erst die Keypoints, dann das Skelett, dann das Rad vom Tretlager aus ---------- */
export const GROW = 0.28, INTRO_END = 3.4;
export const intro = { active: !reduce, t: 0 };

/* Liniengruppe mit festem Puffer; jedes Bild werden alle Segmente neu hineingeschrieben. */
export class Layer {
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

export const ground = new Layer(60, 1, 0.9, null, 0);
export const thin = new Layer(260, 1, 0.95, 'radial', 1.6);
export const bike = new Layer(200, 1.8, 1, 'radial', 1.45);
export const rider = new Layer(90, 2.6, 1, 'seq', 0.75, 0.02);
/* the head: a fine cage, so that the limbs, which are what is measured, stay the boldest lines; drawn right after the body */
export const skull = new Layer(30, 1.3, 1, 'seq', 1.15, 0.02);
/* Mitfahrer in der Gruppe: eigene Liniengruppen ohne Aufbau-Animation */
export const packThin = new Layer(560, 1, 0, null, 0), packBike = new Layer(440, 1.5, 0, null, 0), packBody = new Layer(170, 2.2, 0, null, 0);
/* Peloton (vereinfachte Fahrer), Fahrzeug und Luftströmung */
export const crowdL = new Layer(4300, 1.1, 0, null, 0), vehL = new Layer(560, 1.4, 0, null, 0), airL = new Layer(340, 1, 0, null, 0), airHot = new Layer(340, 2, 0, null, 0);
airHot.mat.blending = THREE.AdditiveBlending;
export const glowMat = new LineMaterial({ linewidth: 9, vertexColors: true, transparent: true, opacity: 0.14, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending });
export const glow = new LineSegments2(rider.geo, glowMat); glow.frustumCulled = false;
[ground.mesh, airL.mesh, airHot.mesh, crowdL.mesh, vehL.mesh, packThin.mesh, packBike.mesh, packBody.mesh, thin.mesh, bike.mesh, skull.mesh, glow, rider.mesh].forEach((m, i) => { m.renderOrder = i + 1; rig.add(m); });
export const lineMats = [ground.mat, airL.mat, airHot.mat, crowdL.mat, vehL.mat, packThin.mat, packBike.mat, packBody.mat, thin.mat, bike.mat, skull.mat, rider.mat, glowMat];

/* Keypoints wie bei MoveNet: 17 Punkte */
export const kpGeo = new THREE.SphereGeometry(0.017, 12, 8);
export const kpMat = new THREE.MeshBasicMaterial({ color: '#ECEAE4', depthTest: false, transparent: true });
export const kps = Array.from({ length: 17 }, () => { const m = new THREE.Mesh(kpGeo, kpMat); m.renderOrder = 10; rig.add(m); return m; });
export const KP_ORDER = [0, 1, 2, 3, 4, 5, 11, 6, 12, 7, 13, 8, 14, 9, 15, 10, 16];
export const KP_RANK = new Array(17); KP_ORDER.forEach((k, r) => { KP_RANK[k] = r; });
export const kpAt = i => 0.1 + KP_RANK[i] * 0.04;
export const pop = u => { if (u <= 0) return 0; if (u >= 1) return 1; const v = u - 1; return 1 + 2.70158 * v * v * v + 1.70158 * v * v; };

/* Kopf als grobes Polyeder */
export const headEdges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.1, 0)).attributes.position.array;

/* ---------- Zustand der Szene je Bild ---------- */
export const sim = { saddleH: 0.735, crank: 1.15, wheel: 0, road: 0, spin: 0, playing: !reduce, posNow: 0.5,
  zoomX: 0.09, zoomZ: 0, zoomR: 1.1, roadHalf: 0.55, packIn: 0, crowdIn: 0, vehIn: 0, gapNow: 10, airStep: 0, clockNow: 0, kneeAngle: 0,
  /* set by the stages: share of pedalling and rolling, picture margin, size of the keypoints */
  pedal: 1, roll: 1, fit: 1, points: 1,
  /* travel: share of the road that moves under the bike (0 on the trainer and on the plinth), front: angle of the front wheel,
     orbit: turn of the camera in rad/s, signAt: station whose sign is in the picture */
  travel: 1, front: 0, orbit: 0, signAt: -1,
  /* ground: how much of the road is drawn (0 out in space) */
  ground: 1,
  /* how much of the spokes the turning blurs away, 0..1, rear and front wheel */
  blur: 0, blurFront: 0,
  /* the visit's ride so far: metres, seconds in motion, joules */
  dist: 0, time: 0, work: 0 };
export const knee3 = new THREE.Vector3(), wind3 = new THREE.Vector3(), gap3 = new THREE.Vector3(), sign3 = new THREE.Vector3();
