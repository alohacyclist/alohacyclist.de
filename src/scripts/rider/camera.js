import * as THREE from 'three';
import { DEG, reduce, clamp } from './util.js';
import { view, canvas, renderer, scene, camera, TARGET, lineMats, sim } from './scene.js';

/* ---------- Kamera: jede Etappe kann einen Blickwinkel setzen, Ziehen verändert ihn ---------- */
const HOME = { az: 38 * DEG, el: 24 * DEG };
const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
const off = new THREE.Vector3();
const aim = ({ az, el }) => off.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
aim(HOME);
let home = HOME, goal = null;
let velYaw = 0, velPitch = 0, dragging = false, lastX = 0, lastY = 0, lastT = 0;
let dist = 0, dpr = 1, sinHalf = 0.24;

export function setView(angle = HOME) { home = angle; goal = angle; velYaw = velPitch = 0; }
/* Turns over azimuth and elevation, so the way never leads through the rider */
function approach(dt) {
  const k = reduce ? 1 : 1 - Math.exp(-dt * 4);
  const az = Math.atan2(off.x, off.z), el = Math.asin(clamp(off.y, -1, 1));
  const dAz = Math.atan2(Math.sin(goal.az - az), Math.cos(goal.az - az)), dEl = goal.el - el;
  aim({ az: az + dAz * k, el: el + dEl * k });
  if (Math.abs(dAz) < 0.002 && Math.abs(dEl) < 0.002) goal = null;
}
function orbit(yaw, pitch) {
  goal = null;
  off.applyAxisAngle(UP, yaw);
  const el = Math.asin(clamp(off.y, -1, 1)), d = clamp(el + pitch, -0.42, 1.15) - el;
  if (d) { tmp.crossVectors(UP, off).normalize(); off.applyAxisAngle(tmp, -d); }
  off.normalize();
}
export function updateCamera(dt) {
  if (goal && !dragging) approach(dt);
  /* a stage may walk the camera around the rider; a drag takes over and the walk goes on from there */
  else if (sim.orbit && !dragging && !reduce) { off.applyAxisAngle(UP, sim.orbit * dt); off.normalize(); }
  if (!dragging && (Math.abs(velYaw) > 1e-3 || Math.abs(velPitch) > 1e-3)) {
    orbit(velYaw * dt, velPitch * dt);
    const f = Math.exp(-dt * 5); velYaw *= f; velPitch *= f;
  }
  TARGET.x = sim.zoomX; TARGET.z = sim.zoomZ; dist = sim.zoomR / sinHalf;
  camera.position.copy(TARGET).addScaledVector(off, dist);
  camera.lookAt(TARGET);
}
export const resetView = () => { goal = null; aim(home); velYaw = velPitch = 0; };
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

export function fit() {
  const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  dpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const vf = camera.fov * DEG, hf = 2 * Math.atan(Math.tan(vf / 2) * camera.aspect);
  sinHalf = Math.sin(Math.min(vf, hf) / 2);
  dist = sim.zoomR / sinHalf;
  camera.updateProjectionMatrix();
  for (const m of lineMats) m.resolution.set(w, h);
  /* setSize clears the canvas; without drawing now the resize would show one empty frame */
  renderer.render(scene, camera);
}
new ResizeObserver(fit).observe(view);
