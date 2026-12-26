/* The mouse is the wind: moving it over the picture pushes air past the rider at the mouse's own speed.
   Moving against the direction of travel is headwind, across it side wind; the figures follow through the model.
   Seen exactly from the side the mouse can only move along the road, so there the gust has no side part. */
import * as THREE from 'three';
import { $, reduce, clamp, set, num, T } from './util.js';
import { ride, air, gustEffect } from './physics.js';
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
  const n = Math.max(1, Math.min(6, Math.ceil(from.distanceTo(to) / 0.05)));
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

/* Air keeps passing the rider while a gust is held, so the wind stays visible after the mouse stops */
const box = new THREE.Vector3(), flow = new THREE.Vector3(), from = new THREE.Vector3();
let due = 0;
function blow(dt) {
  flow.set(-air.gust, 0, -air.side);
  const s = flow.length();
  if (reduce || s < 0.3) { due = 0; return; }
  due += dt * 90 * Math.min(1, s / MAX);
  const c = rig.worldToLocal(box.copy(TARGET)), r = sim.zoomR * 0.8;
  for (; due >= 1; due--) {
    from.set(c.x + (Math.random() - 0.5) * 2 * r, c.y + (Math.random() - 0.5) * r, c.z + (Math.random() - 0.5) * 0.8).addScaledVector(flow, -0.25 / s);
    spawn(from, from, flow);
  }
}

/* A gust lasts a fraction of a second. Its strongest value is held while the label shows, so it can be read,
   then wind and label fade together. x runs along the road (positive = headwind), z across it. */
const HOLD = 2000;
const held = { x: 0, z: 0, at: -Infinity, kind: '' };
const kindOf = (x, z) => (Math.abs(x) >= Math.abs(z) ? (x > 0 ? T.headwind : T.tailwind) : T.crosswind);
const signed = v => (v < 0 ? '−' : '+') + num(Math.abs(v), Math.abs(v) < 9.95 ? 1 : 0);

function hold(now) {
  const x = clamp(-mouse.vel.x, -MAX, MAX), z = clamp(-mouse.vel.z, -MAX, MAX), s = Math.hypot(x, z);
  const live = now - held.at < HOLD;
  if (!mouse.at || s * 3.6 < 3) return live;
  const kind = kindOf(x, z);
  if (!live || kind !== held.kind || s >= Math.hypot(held.x, held.z)) {
    Object.assign(held, { x, z, kind });
    set(tag.firstChild, kind + ' ');
    set($('gustTagVal'), Math.round(Math.max(Math.abs(x), Math.abs(z)) * 3.6) + ' km/h');
    set($('gustTagEff'), ' · ' + signed(gustEffect(x, z) * 3.6) + ' km/h');
  }
  held.at = now;
  const px = clamp(mouse.x + 16, 6, view.clientWidth - tag.offsetWidth - 6), py = clamp(mouse.y - 30, 48, view.clientHeight - 30);
  tag.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
  return true;
}

/* Returns true while the gust changes the figures */
export function tickGust(dt) {
  const before = air.gust + 100 * air.side, now = performance.now();
  /* a resting mouse lets its own push die down; the held gust carries on until the label goes */
  if (now - mouse.t > 60) mouse.vel.multiplyScalar(Math.exp(-dt * 6));
  const on = hold(now), k = reduce ? 1 : 1 - Math.exp(-dt * (on ? 5 : 2));
  air.gust += ((on ? held.x : 0) - air.gust) * k;
  air.side += ((on ? held.z : 0) - air.side) * k;
  if (Math.abs(air.gust) < 0.05) air.gust = 0;
  if (Math.abs(air.side) < 0.05) air.side = 0;
  tag.classList.toggle('on', on);
  blow(dt);
  drawParticles(dt);
  return air.gust + 100 * air.side !== before;
}
