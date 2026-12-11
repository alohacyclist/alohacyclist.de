/* Lines that only some stages need: the finish line and the guide line at the knee */
import { reduce } from './util.js';
import { GROUND, legPose } from './pose.js';
import { COL, Layer, rig, lineMats, sim } from './scene.js';

const layer = new Layer(40, 1.5, 1, null, 0);
layer.mesh.renderOrder = 9;
rig.add(layer.mesh);
lineMats.push(layer.mat);

const AHEAD = 1.7, BEHIND = -0.95;
let finishX = AHEAD;

/* Chequered strip across the road */
function drawFinishLine(x) {
  const half = sim.roadHalf, depth = 0.11, fields = 10, width = 2 * half / fields;
  for (const dx of [0, depth]) layer.seg(x + dx, GROUND, -half, x + dx, GROUND, half, COL.bike);
  for (let i = 0; i <= fields; i++) {
    const z = -half + i * width;
    layer.seg(x, GROUND, z, x + depth, GROUND, z, COL.bike);
    if (i < fields && i % 2 === 0) layer.seg(x, GROUND, z, x + depth, GROUND, z + width, COL.bike);
  }
}

/* Extension of the thigh past the knee: the angle between it and the shank is the flexion */
function drawKneeGuide() {
  const { hip, knee } = legPose(sim.crank, sim.saddleH);
  const dx = knee[0] - hip[0], dy = knee[1] - hip[1], k = 0.26 / Math.hypot(dx, dy);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * k, b = (i + 0.55) / 6 * k;
    layer.seg(knee[0] + dx * a, knee[1] + dy * a, 0.1, knee[0] + dx * b, knee[1] + dy * b, 0.1, COL.arc);
  }
}

export function drawExtras({ finish, guide }, dt) {
  finishX = finish ? finishX + (BEHIND - finishX) * (reduce ? 1 : 1 - Math.exp(-dt * 0.8)) : AHEAD;
  layer.begin();
  if (finish) drawFinishLine(finishX);
  if (guide) drawKneeGuide();
  layer.end();
}
