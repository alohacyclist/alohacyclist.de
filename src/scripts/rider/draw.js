import { TAU, DEG, clamp, smooth, lerp3 } from './util.js';
import { WHEEL, TORSO, UPPER, FORE, RA, FA, ST, HT, HB, STEM, CL, GROUND, joint, legPose } from './pose.js';
import { ride, PITCH, PELO, PEL_ROWS, ROWP, LAT, VEH, draftAt } from './physics.js';
import { COL, intro, RADIUS, ground, thin, bike, rider, skull, packThin, packBike, packBody, crowdL, vehL, airL, airHot, glowMat,
  kps, kpAt, pop, headEdges, sim, knee3, wind3, gap3 } from './scene.js';

function circle(L, cx, cy, z, r, n, c, rot = 0) {
  let px = cx + r * Math.cos(rot), py = cy + r * Math.sin(rot);
  for (let i = 1; i <= n; i++) { const a = rot + i / n * TAU, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); L.seg(px, py, z, x, y, z, c); px = x; py = y; }
}

function drawFrame(Lb, cb, h) {
  const sx = -0.284 * h, sy = 0.959 * h;
  const B = (a, za, b, zb) => Lb.seg(a[0], a[1], za, b[0], b[1], zb, cb);
  const O = [0, 0];
  B(O, 0, ST, 0); B(ST, 0, HT, 0); B(HB, 0, O, 0); B(HT, 0, HB, 0);
  for (const s of [-1, 1]) { B(O, s * 0.035, RA, s * 0.065); B(ST, s * 0.012, RA, s * 0.065); B(HB, s * 0.05, FA, s * 0.05); }
  B(RA, -0.065, RA, 0.065); B(FA, -0.05, FA, 0.05); B(HB, -0.05, HB, 0.05);
  B(HT, 0, STEM, 0); B(STEM, 0, CL, 0); B(CL, -0.2, CL, 0.2);
  const hood = [0.545, 0.622], tip = [0.58, 0.665], d1 = [0.585, 0.565], d2 = [0.57, 0.495], d3 = [0.5, 0.475];
  for (const s of [-0.2, 0.2]) { B(CL, s, hood, s); B(hood, s, tip, s); B(hood, s, d1, s); B(d1, s, d2, s); B(d2, s, d3, s); }
  /* saddle: wide at the back, waisted, a nose that dips a little, on one rail above the post */
  const post = [sx, sy - 0.032], tail = [sx - 0.125, sy + 0.012], waist = [sx + 0.015, sy - 0.002], nose = [sx + 0.145, sy - 0.014];
  B(ST, 0, post, 0); B([sx - 0.075, sy - 0.03], 0, [sx + 0.08, sy - 0.034], 0);
  B(tail, -0.07, tail, 0.07); B(nose, -0.012, nose, 0.012);
  for (const s of [-1, 1]) { B(tail, s * 0.07, waist, s * 0.034); B(waist, s * 0.034, nose, s * 0.012); }
}

/* Standing, a wheel shows all its spokes, laced to both sides of the hub. The faster it turns, the more they blur:
   every third stays bright, so the turning can still be read, the rest fade to a shimmer. */
const SPOKES = 18, FLANGE = 0.027;
function drawWheels(Lb, Lt, cb, ct, ca) {
  for (const ax of [RA, FA]) {
    const turn = ax === FA ? sim.front : sim.wheel, blur = ax === FA ? sim.blurFront : sim.blur;
    circle(Lb, ax[0], ax[1], 0, WHEEL, 36, cb);
    circle(Lt, ax[0], ax[1], 0, WHEEL - 0.03, 30, ct);
    circle(Lt, ax[0], ax[1], 0, 0.022, 8, ct);
    for (let i = 0; i < SPOKES; i++) {
      const bright = i % 3 === 0 ? 0.8 + 0.15 * blur : 0.8 - 0.52 * blur;
      const a = -turn + i / SPOKES * TAU;
      Lt.seg(ax[0], ax[1], i % 2 ? FLANGE : -FLANGE, ax[0] + (WHEEL - 0.03) * Math.cos(a), ax[1] + (WHEEL - 0.03) * Math.sin(a), 0, ct, bright);
    }
  }
  const ZC = 0.055;
  circle(Lt, 0, 0, ZC, 0.092, 22, cb, -ca);
  circle(Lt, RA[0], RA[1], ZC, 0.034, 10, cb, -sim.wheel);
  for (let i = 0; i < 5; i++) { const a = Math.PI / 2 - ca + i / 5 * TAU; Lt.seg(0, 0, ZC, 0.092 * Math.cos(a), 0.092 * Math.sin(a), ZC, ct); }
  Lt.seg(0, 0.092, ZC, RA[0], RA[1] + 0.034, ZC, ct); Lt.seg(0, -0.092, ZC, RA[0], RA[1] - 0.034, ZC, ct);
  Lb.seg(0, 0, -0.075, 0, 0, 0.075, cb);
}

/* Fahrer samt Kurbeln und Pedalen; gibt die Pose des rechten Beins zurück */
function drawBody(Lb, Lr, Lh, cb, cr, ca, h, self) {
  const B = (a, za, b, zb) => Lb.seg(a[0], a[1], za, b[0], b[1], zb, cb);
  const R = legPose(ca, h), Lg = legPose(ca + Math.PI, h), hip = R.hip;
  /* Hände wandern zwischen Bremsgriffen (0,5) und Unterlenker (1); der Oberkörper folgt */
  const HAND = [lerp3(0.475, 0.56, 0.56, sim.posNow), lerp3(0.632, 0.648, 0.505, sim.posNow)], hz = lerp3(0.12, 0.2, 0.2, sim.posNow);
  const sh = joint(hip[0], hip[1], HAND[0], HAND[1], TORSO, lerp3(0.60, 0.585, 0.54, sim.posNow), 1);
  const el = joint(sh[0], sh[1], HAND[0], HAND[1], UPPER, FORE, -1);
  const head = [sh[0] + 0.105, sh[1] + 0.135];
  const S = (a, za, b, zb) => Lr.seg(a[0], a[1], za, b[0], b[1], zb, cr);
  S(sh, -0.185, sh, 0.185); S(hip, -0.085, hip, 0.085); S(sh, 0, [head[0] - 0.035, head[1] - 0.08], 0);
  /* spine: gives the trunk a middle from the front and from behind */
  Lr.seg(hip[0], hip[1], 0, sh[0], sh[1], 0, cr, 0.55);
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
  for (let i = 0; i < headEdges.length; i += 6) Lh.seg(head[0] + headEdges[i], head[1] + headEdges[i + 1], headEdges[i + 2], head[0] + headEdges[i + 3], head[1] + headEdges[i + 4], headEdges[i + 5], cr);
  if (!self) return R;
  kps[0].position.set(head[0] + 0.095, head[1] - 0.02, 0);
  kps[1].position.set(head[0] + 0.075, head[1] + 0.025, 0.035); kps[2].position.set(head[0] + 0.075, head[1] + 0.025, -0.035);
  kps[3].position.set(head[0], head[1], 0.095); kps[4].position.set(head[0], head[1], -0.095);
  return R;
}

/* Winkelbogen am rechten Knie */
function drawKneeArc(Lr, R) {
  const kn = R.knee, a0 = Math.atan2(R.hip[1] - kn[1], R.hip[0] - kn[0]);
  let a1 = Math.atan2(R.ankle[1] - kn[1], R.ankle[0] - kn[0]) - a0;
  while (a1 > Math.PI) a1 -= TAU; while (a1 < -Math.PI) a1 += TAU;
  for (let i = 0; i < 10; i++) {
    const u0 = a0 + a1 * i / 10, u1 = a0 + a1 * (i + 1) / 10;
    Lr.seg(kn[0] + 0.085 * Math.cos(u0), kn[1] + 0.085 * Math.sin(u0), 0.1, kn[0] + 0.085 * Math.cos(u1), kn[1] + 0.085 * Math.sin(u1), 0.1, COL.arc, 0.95);
  }
  knee3.set(kn[0], kn[1], 0.1); sim.kneeAngle = R.angle;
}

/* Ein Fahrer samt Rad; self = der eigene Fahrer mit Keypoints, Winkelbogen und Messpunkt am Knie; Lh nimmt den Kopf auf */
function drawRider(Lb, Lt, Lr, Lh, cb, ct, cr, ca, self) {
  const h = sim.saddleH;
  drawFrame(Lb, cb, h); drawWheels(Lb, Lt, cb, ct, ca);
  const R = drawBody(Lb, Lr, Lh, cb, cr, ca, h, self);
  if (self) drawKneeArc(Lr, R);
}

/* Vereinfachter Fahrer für das Peloton: Achtecke als Räder, Rahmen, Rumpf, Arm und beide Beine */
function drawLite(L, a) {
  const cb = COL.packBike, cr = COL.pack, h = sim.saddleH;
  circle(L, RA[0], RA[1], 0, WHEEL, 8, cb); circle(L, FA[0], FA[1], 0, WHEEL, 8, cb);
  const B = (p, q) => L.seg(p[0], p[1], 0, q[0], q[1], 0, cb), S = (p, q) => L.seg(p[0], p[1], 0, q[0], q[1], 0, cr);
  const O = [0, 0];
  B(O, ST); B(ST, HT); B(HB, O); B(O, RA); B(ST, RA); B(HB, FA);
  const R = legPose(a, h), Lg = legPose(a + Math.PI, h), hip = R.hip;
  const HAND = [lerp3(0.475, 0.56, 0.56, sim.posNow), lerp3(0.632, 0.648, 0.505, sim.posNow)];
  const sh = joint(hip[0], hip[1], HAND[0], HAND[1], TORSO, lerp3(0.60, 0.585, 0.54, sim.posNow), 1);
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
      drawLite(crowdL, sim.crank + r * 1.7 + i * 0.9);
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
  const vAir = Math.max(ride.v, 0.5), Ls = 0.2 * Math.pow(sim.zoomR, 0.8), slow = COL.rider, fast = COL.thin;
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
      y += 0.05 * wob * Math.sin(sim.clockNow * 6.1 + i * 2.3); z += 0.07 * wob * Math.sin(sim.clockNow * 4.7 + i * 1.3);
    }
    x -= vAir * ratio * sim.airStep; if (x < xa) x += span;
    airX[i] = x;
    const edge = clamp(Math.min((x - xa) / (0.1 * span), (xb - x) / (0.1 * span)), 0, 1), w = clamp((1 - ratio) * 3.2, 0, 1);
    for (let j = 0; j < 3; j++) airC[j] = fast[j] + (slow[j] - fast[j]) * w;
    (w > 0.22 ? airHot : airL).seg(x, GROUND + y, z, x + Ls * (0.3 + 0.7 * ratio), GROUND + y, z, airC, (0.55 + 0.45 * w) * edge);
  }
}

/* Boden: Randlinien und Marken, die mit der Fahrgeschwindigkeit nach hinten laufen */
function drawGround() {
  const gIn = (intro.active ? smooth(1.2, 3.0, intro.t) : 1) * sim.travel * sim.ground;
  const gx = sim.zoomX - 0.09, gh = 2.4 + (sim.zoomR - RADIUS), gs = gh / 6, span = 2 * gh + 0.6;
  const rw = sim.roadHalf, tick = 0.17 * rw / 0.55;
  for (const z of [sim.zoomZ - rw, sim.zoomZ + rw]) for (let i = 0; i < 12; i++) {
    const x0 = gx - gh + i * gs, m = (x0 + gs / 2 - gx) / gh;
    ground.seg(x0, GROUND, z, x0 + gs, GROUND, z, COL.ground, (1 - m * m) * gIn);
  }
  for (let k = 0; k < 9; k++) {
    const x = ((((k * span / 9 - sim.road) % span) + span) % span) - span / 2, f = (1 - (x / (span / 2)) ** 2) * gIn;
    ground.seg(gx + x, GROUND, sim.zoomZ - rw, gx + x, GROUND, sim.zoomZ - rw + tick, COL.ground, f * 1.5);
    ground.seg(gx + x, GROUND, sim.zoomZ + rw - tick, gx + x, GROUND, sim.zoomZ + rw, COL.ground, f * 1.5);
  }
}

function drawCompany() {
  /* Mitfahrer in der Reihe: Platz 1 fährt vorn, der eigene Fahrer steht im Ursprung */
  if (ride.mode === 'reihe' && sim.packIn > 0.01) {
    for (let k = 1; k <= 4; k++) {
      if (k === ride.place) continue;
      packThin.ox = packBike.ox = packBody.ox = (ride.place - k) * PITCH;
      drawRider(packBike, packThin, packBody, packThin, COL.packBike, COL.packThin, COL.pack, sim.crank + k * 1.7, false);
    }
  }
  if (ride.mode === 'peloton' && sim.crowdIn > 0.01) drawCrowd();
  const V = VEH[ride.mode];
  if (V && sim.vehIn > 0.01) {
    const x0 = FA[0] + WHEEL + sim.gapNow, zl = -(V.w + 0.45), xf = FA[0] + WHEEL;
    if (ride.mode === 'auto') drawCar(vehL, x0); else drawMoto(vehL, x0);
    /* Maßlinie für den Abstand */
    vehL.seg(xf, GROUND, zl, x0, GROUND, zl, COL.arc);
    vehL.seg(xf, GROUND, zl - 0.14, xf, GROUND, zl + 0.14, COL.arc); vehL.seg(x0, GROUND, zl - 0.14, x0, GROUND, zl + 0.14, COL.arc);
    gap3.set((xf + x0) / 2, GROUND, zl);
    drawAir(V, x0);
  }
}

/* Windpfeil auf Oberkörperhöhe: zeigt aus der Windrichtung auf den Fahrer, Länge nach Windstärke */
function drawWindArrow() {
  if (ride.wind <= 0) return;
  const a = ride.windDir * DEG, cx = Math.cos(a), cz = Math.sin(a), y = 0.62, r0 = 0.8, r1 = r0 + 0.2 + 0.35 * ride.wind / 40;
  const W3 = (ra, oa, rb, ob) => rider.seg(0.05 + ra * cx - oa * cz, y, ra * cz + oa * cx, 0.05 + rb * cx - ob * cz, y, rb * cz + ob * cx, COL.arc);
  W3(r1, 0, r0, 0); W3(r0, 0, r0 + 0.15, 0.085); W3(r0, 0, r0 + 0.15, -0.085);
  W3(r1 - 0.05, 0.15, r0 + 0.22, 0.15); W3(r1 - 0.05, -0.15, r0 + 0.22, -0.15);
  wind3.set(0.05 + r1 * cx, y, r1 * cz);
}

function finish() {
  packThin.mat.opacity = 0.9 * sim.packIn; packBike.mat.opacity = sim.packIn; packBody.mat.opacity = sim.packIn;
  crowdL.mat.opacity = sim.crowdIn; vehL.mat.opacity = sim.vehIn; airL.mat.opacity = 0.8 * sim.vehIn; airHot.mat.opacity = 0.9 * sim.vehIn;
  /* weit herausgezoomt werden die Linien des eigenen Fahrers dünner */
  const ws = clamp(2.4 * RADIUS / sim.zoomR, 0.45, 1);
  rider.mat.linewidth = rider.width * ws; skull.mat.linewidth = skull.width * ws; bike.mat.linewidth = bike.width * ws; glowMat.linewidth = 9 * ws;
  for (let i = 0; i < 17; i++) {
    const s = intro.active ? pop((intro.t - kpAt(i)) / 0.35) : 1;
    /* the five points of the face sit close together: drawn smaller, they do not clot the head */
    kps[i].visible = s > 0.001; kps[i].scale.setScalar(Math.max(s * sim.points * (i < 5 ? 0.55 : 1), 0.001));
  }
}

const LAYERS = [ground, thin, bike, rider, skull, packThin, packBike, packBody, crowdL, vehL, airL, airHot];
export function build() {
  for (const L of LAYERS) L.begin();
  drawGround();
  drawRider(bike, thin, rider, skull, COL.bike, COL.thin, COL.rider, sim.crank, true);
  drawCompany();
  drawWindArrow();
  for (const L of LAYERS) L.end();
  finish();
}
