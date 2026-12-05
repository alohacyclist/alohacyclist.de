import * as THREE from 'three';
import { root, DEG, TAU, reduce, clamp } from './util.js';
import { view, canvas, renderer, camera, TARGET, lineMats, sim } from './scene.js';

/* ---------- Kamera: Scrollen dreht um eine geneigte Achse, Ziehen verändert den Blickwinkel ---------- */
const AZ0 = 38 * DEG, EL0 = 24 * DEG, TILT = 18 * DEG, TURN = TAU;
const AXIS = new THREE.Vector3(-Math.sin(TILT) * Math.sin(AZ0), Math.cos(TILT), -Math.sin(TILT) * Math.cos(AZ0)).normalize();
const OFF0 = new THREE.Vector3(Math.cos(EL0) * Math.sin(AZ0), Math.sin(EL0), Math.cos(EL0) * Math.cos(AZ0));
const UP = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
const off = OFF0.clone();
let applied = 0, velYaw = 0, velPitch = 0, dragging = false, lastX = 0, lastY = 0, lastT = 0;
let dist = 0, dpr = 1, sinHalf = 0.24;

const progress = () => { const max = root.scrollHeight - innerHeight; return max > 0 ? clamp(scrollY / max, 0, 1) : 0; };
function orbit(yaw, pitch) {
  off.applyAxisAngle(UP, yaw);
  const el = Math.asin(clamp(off.y, -1, 1)), d = clamp(el + pitch, -0.42, 1.15) - el;
  if (d) { tmp.crossVectors(UP, off).normalize(); off.applyAxisAngle(tmp, -d); }
  off.normalize();
}
export function updateCamera(dt) {
  /* Der Scroll-Anteil wird als Differenz auf den aktuellen Blickwinkel gedreht.
     Deshalb läuft die Bewegung nach einem Drag vom gewählten Winkel aus weiter. */
  const step = (progress() - applied) * (reduce ? 1 : 1 - Math.exp(-dt * 7));
  if (Math.abs(step) > 1e-7) { off.applyAxisAngle(AXIS, step * TURN); applied += step; }
  if (!dragging && (Math.abs(velYaw) > 1e-3 || Math.abs(velPitch) > 1e-3)) {
    orbit(velYaw * dt, velPitch * dt);
    const f = Math.exp(-dt * 5); velYaw *= f; velPitch *= f;
  }
  TARGET.x = sim.zoomX; TARGET.z = sim.zoomZ; dist = sim.zoomR / sinHalf;
  camera.position.copy(TARGET).addScaledVector(off, dist);
  camera.lookAt(TARGET);
}
export const resetView = () => { off.copy(OFF0).applyAxisAngle(AXIS, applied * TURN); velYaw = velPitch = 0; };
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
}
new ResizeObserver(fit).observe(view);
