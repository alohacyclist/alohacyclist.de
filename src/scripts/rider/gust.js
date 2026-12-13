/* The mouse is the wind: moving it over the picture pushes air past the rider at the mouse's own speed.
   Moving against the direction of travel is headwind and slows the rider; the figures follow through the model. */
import * as THREE from 'three';
import { $, reduce, clamp, set } from './util.js';
import { ride, air } from './physics.js';
import { view, canvas, camera, rig, COL, Layer, lineMats, intro, sim, TARGET } from './scene.js';

const MAX = 12, COUNT = 160, LIFE = 0.7;
const layer = new Layer(COUNT, 1.4, 0.95, null, 0);
layer.mesh.renderOrder = 7;
rig.add(layer.mesh);
lineMats.push(layer.mat);

/* particles in rig space: position, velocity, age */
const P = Array.from({ length: COUNT }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), age: LIFE }));
let next = 0;
const mouse = { at: null, t: 0, vel: new THREE.Vector3(), x: 0, y: 0 };
const ray = new THREE.Raycaster(), plane = new THREE.Plane(), ndc = new THREE.Vector2(), hit = new THREE.Vector3(), dir = new THREE.Vector3();
const tag = $('gustTag');

/* Point under the mouse on the plane through the rider that faces the camera, in rig space */
function pointAt(e) {
  const r = canvas.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, camera);
  plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(dir), TARGET);
  if (!ray.ray.intersectPlane(plane, hit)) return null;
  return rig.worldToLocal(hit);
}

function spawn(from, to, vel) {
  const n = Math.min(6, Math.ceil(from.distanceTo(to) / 0.05));
  for (let i = 0; i < n; i++) {
    const q = P[next]; next = (next + 1) % COUNT;
    q.p.lerpVectors(from, to, Math.random()).add({ x: 0, y: (Math.random() - 0.5) * 0.06, z: (Math.random() - 0.5) * 0.06 });
    q.v.copy(vel).multiplyScalar(0.8 + Math.random() * 0.3);
    q.age = Math.random() * 0.15;
  }
}

canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || e.buttons || intro.active) { mouse.at = null; return; }
  const local = pointAt(e), now = performance.now();
  if (!local) return;
  if (mouse.at) {
    const dt = Math.max(8, now - mouse.t) / 1000;
    mouse.vel.subVectors(local, mouse.at).divideScalar(dt).clampLength(0, MAX);
    if (!reduce) spawn(mouse.at, local, mouse.vel);
    mouse.at.copy(local);
  } else mouse.at = local.clone();
  mouse.t = now; mouse.x = e.offsetX; mouse.y = e.offsetY;
});
canvas.addEventListener('pointerleave', () => { mouse.at = null; });

function drawParticles(dt) {
  layer.begin();
  /* the air stands still, so seen from the bike it passes backwards at riding speed */
  const drift = ride.v * sim.spin * sim.roll;
  for (const q of P) {
    if (q.age >= LIFE) continue;
    q.age += dt;
    q.p.addScaledVector(q.v, dt); q.p.x -= drift * dt;
    const rel = Math.hypot(q.v.x - drift, q.v.y, q.v.z), len = clamp(rel * 0.035, 0.015, 0.3) / Math.max(rel, 1e-3);
    layer.seg(q.p.x, q.p.y, q.p.z, q.p.x - (q.v.x - drift) * len, q.p.y - q.v.y * len, q.p.z - q.v.z * len, COL.rider, 1 - q.age / LIFE);
  }
  layer.end();
}

/* a gust lasts a fraction of a second: the label keeps its strongest value long enough to be read */
const HOLD = 2000;
let seen = -Infinity, peak = 0, side = 0;
function showTag() {
  const kmh = Math.round(Math.abs(air.gust) * 3.6), d = Math.sign(air.gust), now = performance.now();
  if (kmh >= 3 && mouse.at) {
    if (now - seen >= HOLD || d !== side || kmh >= peak) {
      peak = kmh; side = d;
      set(tag.firstChild, d > 0 ? 'Gegenwind ' : 'Rückenwind ');
      set($('gustTagVal'), kmh + ' km/h');
    }
    seen = now;
    const x = clamp(mouse.x + 16, 6, view.clientWidth - tag.offsetWidth - 6), y = clamp(mouse.y - 30, 48, view.clientHeight - 30);
    tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  tag.classList.toggle('on', now - seen < HOLD);
}

/* Returns true while the gust changes the figures */
export function tickGust(dt) {
  const before = air.gust;
  /* a resting mouse lets the wind die down */
  if (performance.now() - mouse.t > 60) mouse.vel.multiplyScalar(Math.exp(-dt * 6));
  const goal = clamp(-mouse.vel.x, -MAX, MAX);
  air.gust += (goal - air.gust) * (reduce ? 1 : 1 - Math.exp(-dt * 5));
  if (Math.abs(air.gust) < 0.05) air.gust = 0;
  drawParticles(dt);
  showTag();
  return air.gust !== before;
}
