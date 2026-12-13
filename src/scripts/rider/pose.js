import { DEG, clamp } from './util.js';

/* ---------- Maße (Meter, Tretlager im Ursprung, x nach vorn, y nach oben, z zur Antriebsseite) ---------- */
export const CRANK = 0.1725, WHEEL = 0.335, THIGH = 0.457, SHANK = 0.419, /* 25,4 % und 23,3 % von 1,80 m Körpergröße */ TORSO = 0.50, UPPER = 0.30, FORE = 0.31;
export const RA = [-0.41, 0.07], FA = [0.585, 0.07], ST = [-0.142, 0.4795], HT = [0.385, 0.565], HB = [0.427, 0.428];
export const STEM = [0.375, 0.598], CL = [0.47, 0.615];
export const GROUND = RA[1] - WHEEL;

/* Gelenk zwischen a und b bei zwei festen Längen (Zwei-Kreis-Schnitt); sign wählt die Seite. */
export function joint(ax, ay, bx, by, la, lb, sign) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6;
  const dm = clamp(d, Math.abs(la - lb) + 1e-4, la + lb - 1e-4);
  const a = (la * la - lb * lb + dm * dm) / (2 * dm);
  const h = Math.sqrt(Math.max(0, la * la - a * a));
  const ux = dx / d, uy = dy / d;
  return [ax + ux * a - uy * h * sign, ay + uy * a + ux * h * sign];
}
export const hipOf = h => [-0.284 * h + 0.012, 0.959 * h + 0.062];

/* Ein Bein bei Kurbelwinkel a (0 = oben, im Uhrzeigersinn von der Antriebsseite gesehen). */
export function legPose(a, h) {
  const px = CRANK * Math.sin(a), py = CRANK * Math.cos(a);
  const s = (15 - 10 * Math.cos(a - 0.52)) * DEG, cs = Math.cos(s), sn = Math.sin(s);
  const rot = (x, y) => [px + x * cs + y * sn, py - x * sn + y * cs];
  const hip = hipOf(h), ankle = rot(-0.12, 0.07);
  const knee = joint(hip[0], hip[1], ankle[0], ankle[1], THIGH, SHANK, 1);
  const v1x = hip[0] - knee[0], v1y = hip[1] - knee[1], v2x = ankle[0] - knee[0], v2y = ankle[1] - knee[1];
  const angle = Math.acos(clamp((v1x * v2x + v1y * v2y) / (Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)), -1, 1)) / DEG;
  return { pedal: [px, py], hip, ankle, knee, heel: rot(-0.175, -0.005), toe: rot(0.08, -0.005), p0: rot(-0.045, 0), p1: rot(0.045, 0), angle };
}
