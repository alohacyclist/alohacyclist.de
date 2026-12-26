/* Things only some stages show: the station signs, the trainer, the plinth, the swell, the stars, the finish and the guide line at the knee */
import { reduce, TAU } from './util.js';
import { GROUND, RA, FA, WHEEL, legPose } from './pose.js';
import { COL, Layer, rig, lineMats, sim, sign3 } from './scene.js';

/* front lies over the bike (finish strip, knee guide), back behind it like the road */
const front = new Layer(40, 1.5, 1, null, 0), back = new Layer(460, 1.2, 1, null, 0);
front.mesh.renderOrder = 9; back.mesh.renderOrder = 1.5;
for (const layer of [front, back]) { rig.add(layer.mesh); lineMats.push(layer.mat); }

const AHEAD = 1.7, BEHIND = -0.95;
let finishX = AHEAD, shownU = 0;
/* how far each prop has faded in, 0..1 */
const shown = { signs: 0, trainer: 0, plinth: 0, swell: 0, stars: 0 };

function ring(cx, cy, z, r, n, c, f, turn = 0) {
  for (let i = 0; i < n; i++) {
    const a = turn + i / n * TAU, b = turn + (i + 1) / n * TAU;
    back.seg(cx + r * Math.cos(a), cy + r * Math.sin(a), z, cx + r * Math.cos(b), cy + r * Math.sin(b), z, c, f);
  }
}
/* Rectangle lying flat at height y */
function flat(x0, x1, y, z0, z1, c, f) {
  back.seg(x0, y, z0, x1, y, z0, c, f); back.seg(x0, y, z1, x1, y, z1, c, f);
  back.seg(x0, y, z0, x0, y, z1, c, f); back.seg(x1, y, z0, x1, y, z1, c, f);
}

/* Über mich: one sign per station, set back from the far side of the road so it passes behind the rider, not through him;
   station u (0..n) decides which one is level with the rider */
const SIGN_GAP = 2.4, REACH = 2.5;
function drawSigns(u, n, f) {
  const z = -(sim.roadHalf + 1.2), low = GROUND + 1.02, top = GROUND + 1.34, now = Math.min(n - 1, Math.max(0, Math.floor(u)));
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - u) * SIGN_GAP;
    if (Math.abs(x) >= REACH) continue;
    const c = i === now ? COL.bike : COL.thin, b = f * (1 - (x / REACH) ** 2);
    back.seg(x, GROUND, z, x, low, z, c, b);
    back.seg(x - 0.3, low, z, x + 0.3, low, z, c, b); back.seg(x - 0.3, top, z, x + 0.3, top, z, c, b);
    back.seg(x - 0.3, low, z, x - 0.3, top, z, c, b); back.seg(x + 0.3, low, z, x + 0.3, top, z, c, b);
    if (i === now) { sign3.set(x, top, z); sim.signAt = i; }
  }
}

/* Rampio: the bike stands in a wheel-on trainer on a mat, the rear tyre runs on a roller */
function drawTrainer(f) {
  const c = COL.bike, t = COL.thin, ax = RA[0], ay = RA[1], back0 = ax - 0.36, back1 = ax + 0.24, half = 0.36;
  flat(-1.0, 1.12, GROUND, -0.52, 0.52, COL.ground, f * 1.6);
  for (const s of [-1, 1]) {
    back.seg(ax, ay, s * 0.09, back0, GROUND, s * half, c, f); back.seg(ax, ay, s * 0.09, back1, GROUND, s * half, c, f);
    back.seg(back0, GROUND, s * half, back1, GROUND, s * half, t, f);
  }
  back.seg(back0, GROUND, -half, back0, GROUND, half, c, f); back.seg(back1, GROUND, -half, back1, GROUND, half, c, f);
  back.seg(ax, ay, -0.09, ax, ay, 0.09, c, f);
  /* roller and flywheel turn with the tyre */
  const rx = ax - (WHEEL + 0.04) * 0.82, ry = ay - (WHEEL + 0.04) * 0.573, spin = -sim.wheel * WHEEL / 0.04;
  for (const z of [-0.07, 0.07]) ring(rx, ry, z, 0.04, 8, c, f, spin);
  back.seg(rx, ry, -0.2, rx, ry, 0.07, t, f);
  ring(rx, ry, -0.2, 0.11, 14, c, f);
  for (let i = 0; i < 3; i++) { const a = spin + i / 3 * TAU; back.seg(rx, ry, -0.2, rx + 0.11 * Math.cos(a), ry + 0.11 * Math.sin(a), -0.2, t, f); }
  back.seg(rx, ry, -0.2, back0, GROUND, -half, t, f); back.seg(rx, ry, 0.07, back0, GROUND, half, t, f);
  /* riser block under the front wheel */
  flat(FA[0] - 0.13, FA[0] + 0.13, GROUND, -0.09, 0.09, c, f);
}

/* Alltagsinstallation: the rider stands on a plinth like an exhibit */
function drawPlinth(f) {
  const x0 = -0.92, x1 = 1.08, z = 0.38, base = GROUND - 0.24;
  flat(x0, x1, GROUND, -z, z, COL.bike, f); flat(x0 - 0.04, x1 + 0.04, base, -z - 0.04, z + 0.04, COL.thin, f);
  for (const x of [x0, x1]) for (const s of [-z, z]) back.seg(x, GROUND, s, x, base, s, COL.thin, f);
}

/* Finish: an arch over the road and a chequered strip across it */
function drawFinish(x) {
  const half = sim.roadHalf, depth = 0.11, fields = 10, width = 2 * half / fields;
  for (const dx of [0, depth]) front.seg(x + dx, GROUND, -half, x + dx, GROUND, half, COL.bike);
  for (let i = 0; i <= fields; i++) {
    const z = -half + i * width;
    front.seg(x, GROUND, z, x + depth, GROUND, z, COL.bike);
    if (i < fields && i % 2 === 0) front.seg(x, GROUND, z, x + depth, GROUND, z + width, COL.bike);
  }
  const post = half + 0.1, top = GROUND + 2.1, band = GROUND + 1.82, f = 1 - Math.min(1, Math.abs(x) / 3.2) ** 2;
  for (const s of [-post, post]) back.seg(x, GROUND, s, x, top, s, COL.bike, f);
  back.seg(x, top, -post, x, top, post, COL.bike, f); back.seg(x, band, -post, x, band, post, COL.bike, f);
  for (let i = 0; i < 8; i++) {
    const z = -post + i * post / 4;
    back.seg(x, band, z, x, top, z, COL.thin, f);
    if (i % 2 === 0) back.seg(x, band, z, x, top, z + post / 4, COL.thin, f);
  }
}

/* Extension of the thigh past the knee: the angle between it and the shank is the flexion */
/* Nazaré: the sea begins beyond the far edge of the road. One wave runs in towards it: a steep face in front, a long back
   behind, flattening out before it reaches the road. Lines along the road show the height, ribs across it the shape. */
const SEA = 6, SEA_HALF = 4.2, WAVE = 1.55, CREST = 0.22, ROWS = 12, RIBS = 9, STEPS = 11;
let seaT = 0.42;
const frac = v => v - Math.floor(v);
const smooth01 = v => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
/* height of the water at distance q (0 at the road, 1 far out) */
function swellAt(q) {
  const p = frac(q + seaT), shape = p < CREST ? smooth01(p / CREST) : (1 - (p - CREST) / (1 - CREST)) ** 2;
  return WAVE * shape * smooth01(q / 0.3) * (1 - smooth01((q - 0.8) / 0.2) * 0.6);
}
function drawSwell(f, dt) {
  if (!reduce) seaT = frac(seaT - dt * sim.spin * 0.11);
  const z0 = -(sim.roadHalf + 0.9), c = COL.bike;
  for (let k = 0; k < ROWS; k++) {
    const q = k / (ROWS - 1), h = swellAt(q), z = z0 - q * SEA, lit = (0.22 + 0.5 * h / WAVE) * (1 - 0.5 * q) * f;
    for (let i = 0; i < 6; i++) {
      const xa = -SEA_HALF + i * SEA_HALF / 3, xb = xa + SEA_HALF / 3, m = (xa + xb) / 2 / SEA_HALF;
      back.seg(xa, GROUND + h, z, xb, GROUND + h, z, c, lit * (1 - m * m));
    }
  }
  /* the crest as one bright line */
  const qc = frac(CREST - seaT), hc = swellAt(qc);
  for (let i = 0; i < 6; i++) {
    const xa = -SEA_HALF + i * SEA_HALF / 3, xb = xa + SEA_HALF / 3, m = (xa + xb) / 2 / SEA_HALF;
    back.seg(xa, GROUND + hc, z0 - qc * SEA, xb, GROUND + hc, z0 - qc * SEA, c, 1.25 * hc / WAVE * (1 - m * m) * f);
  }
  const gap = 2 * SEA_HALF / RIBS;
  for (let j = 0; j < RIBS; j++) {
    const x = frac((j * gap - sim.road * 0.35) / (2 * SEA_HALF)) * 2 * SEA_HALF - SEA_HALF, edge = 1 - (x / SEA_HALF) ** 2;
    for (let i = 0; i < STEPS; i++) {
      const qa = i / STEPS, qb = (i + 1) / STEPS, ha = swellAt(qa), hb = swellAt(qb);
      back.seg(x, GROUND + ha, z0 - qa * SEA, x, GROUND + hb, z0 - qb * SEA, c, (0.14 + 0.3 * (ha + hb) / 2 / WAVE) * (1 - 0.5 * qa) * edge * f);
    }
  }
}

/* The Space Escape: no road, stars all around that pass with the riding speed, the near ones faster and as longer streaks;
   three rocks tumble by on the far side, as in the game */
const STARS = Array.from({ length: 90 }, (_, i) => {
  const r = k => frac(Math.sin((i + 1) * (12.9898 + k * 78.233)) * 43758.5453);
  const z = -5.5 + 8 * r(1);
  return { x: r(0) * 12, y: GROUND - 0.9 + 4 * r(2), z: Math.abs(z) < 0.45 ? z - 1 : z, near: 0.25 + 0.95 * r(3), lit: 0.3 + 0.7 * r(4) };
});
const ROCKS = [{ x: 2, y: 1.35, z: -2.6, r: 0.2, n: 5, v: 0.5 }, { x: 7, y: 0.25, z: -3.8, r: 0.31, n: 7, v: 0.32 }, { x: 10.4, y: 1.9, z: -4.6, r: 0.24, n: 6, v: 0.4 }];
function drawStars(f) {
  const edge = x => 1 - (x / 6) ** 4;
  for (const s of STARS) {
    const x = frac((s.x - sim.road * s.near) / 12) * 12 - 6, len = 0.02 + 0.3 * sim.blur * s.near;
    back.seg(x, s.y, s.z, x + len, s.y, s.z, COL.bike, s.lit * edge(x) * f);
  }
  for (const k of ROCKS) {
    const x = frac((k.x - sim.road * k.v) / 12) * 12 - 6;
    ring(x, GROUND + k.y, k.z, k.r, k.n, COL.thin, edge(x) * f * 1.6, sim.road * k.v * 0.9);
  }
}

function drawKneeGuide() {
  const { hip, knee } = legPose(sim.crank, sim.saddleH);
  const dx = knee[0] - hip[0], dy = knee[1] - hip[1], k = 0.26 / Math.hypot(dx, dy);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * k, b = (i + 0.55) / 6 * k;
    front.seg(knee[0] + dx * a, knee[1] + dy * a, 0.1, knee[0] + dx * b, knee[1] + dy * b, 0.1, COL.arc);
  }
}

/* signs: { u, n } or null; the other entries are switches */
export function drawExtras({ finish, guide, signs, trainer, plinth, swell, stars }, dt) {
  const ease = rate => (reduce ? 1 : 1 - Math.exp(-dt * rate));
  finishX = finish ? finishX + (BEHIND - finishX) * ease(0.8) : AHEAD;
  for (const [key, on] of [['signs', !!signs], ['trainer', trainer], ['plinth', plinth], ['swell', swell], ['stars', stars]]) shown[key] += ((on ? 1 : 0) - shown[key]) * ease(4);
  if (signs) shownU = shown.signs < 0.05 ? signs.u : shownU + (signs.u - shownU) * ease(7);
  front.begin(); back.begin();
  sim.signAt = -1;
  if (signs && shown.signs > 0.01) drawSigns(shownU, signs.n, shown.signs);
  if (shown.trainer > 0.01) drawTrainer(shown.trainer);
  if (shown.plinth > 0.01) drawPlinth(shown.plinth);
  if (shown.swell > 0.01) drawSwell(shown.swell, dt);
  if (shown.stars > 0.01) drawStars(shown.stars);
  if (finish) drawFinish(finishX);
  if (guide) drawKneeGuide();
  front.end(); back.end();
}
