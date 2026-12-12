/* Two ways to take hold of the rider: a click or tap on him is a sprint, dragging the power figure sideways sets the watts. */
import * as THREE from 'three';
import { $, clamp } from './util.js';
import { GROUND } from './pose.js';
import { ride, kick, P_MIN, P_MAX, sliderOf } from './physics.js';
import { canvas, camera, rig, glowMat, intro, sim } from './scene.js';

/* ---------- Sprint: rises quickly, holds, then fades back to the set power ---------- */
const RISE = 0.25, HOLD = 2.5, FALL = 1.5;
let since = Infinity;

/* Corners of the box around bike and rider, in rig space */
const BOX = [-0.75, 0.92].flatMap(x => [GROUND, 1.3].flatMap(y => [-0.2, 0.2].map(z => new THREE.Vector3(x, y, z))));
const tmp = new THREE.Vector3();
function onRider(e) {
  const r = canvas.getBoundingClientRect();
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const c of BOX) {
    tmp.copy(c).applyMatrix4(rig.matrixWorld).project(camera);
    const x = (tmp.x * 0.5 + 0.5) * r.width, y = (-tmp.y * 0.5 + 0.5) * r.height;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  const px = e.clientX - r.left, py = e.clientY - r.top;
  return px >= x0 && px <= x1 && py >= y0 && py <= y1;
}

/* a standing rider does not sprint */
const canSprint = () => !intro.active && sim.pedal > 0.5;

let down = null;
canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
canvas.addEventListener('pointerup', e => {
  const tap = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6 && performance.now() - down.t < 400;
  down = null;
  if (tap && canSprint() && onRider(e)) since = 0;
});
canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !e.buttons) canvas.classList.toggle('sprint', canSprint() && onRider(e)); });
canvas.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && canSprint()) { since = 0; e.preventDefault(); } });

const envelope = t => (t < RISE ? t / RISE : t < RISE + HOLD ? 1 : clamp(1 - (t - RISE - HOLD) / FALL, 0, 1));

/* Returns true while the sprint changes the figures */
export function tickKick(dt) {
  const before = kick.k;
  if (since < RISE + HOLD + FALL) since += dt;
  kick.k = canSprint() ? envelope(since) : 0;
  glowMat.opacity = 0.14 + 0.2 * kick.k;
  return kick.k !== before;
}

/* ---------- Power figure: drag sideways or use the arrow keys; goes through the power slider, so the stage hands over ---------- */
const cell = $('powerCell'), slider = $('pw');
const W_PER_PX = 2;
function setPower(watts) {
  slider.value = sliderOf(clamp(Math.round(watts / 5) * 5, P_MIN, P_MAX));
  slider.dispatchEvent(new Event('input', { bubbles: true }));
}
let drag = null;
cell.addEventListener('pointerdown', e => {
  drag = { x: e.clientX, power: ride.power };
  cell.setPointerCapture(e.pointerId); cell.classList.add('dragging');
});
cell.addEventListener('pointermove', e => { if (drag) setPower(drag.power + (e.clientX - drag.x) * W_PER_PX); });
const endDrag = () => { drag = null; cell.classList.remove('dragging'); };
cell.addEventListener('pointerup', endDrag); cell.addEventListener('pointercancel', endDrag);
cell.addEventListener('keydown', e => {
  const step = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, PageUp: 50, PageDown: -50 }[e.key];
  if (!step) return;
  setPower(ride.power + step * (e.shiftKey ? 5 : 1));
  e.preventDefault();
});

/* keeps the slider semantics of the figure in step with the power */
let described = 0;
export function describePower() {
  if (ride.power === described) return;
  described = ride.power;
  cell.setAttribute('aria-valuenow', String(ride.power));
  cell.setAttribute('aria-valuetext', ride.power + ' W');
}
