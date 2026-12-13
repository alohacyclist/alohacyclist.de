/* Motion trail of the right leg, after Marey's chronophotographs: earlier crank positions stay faint behind the leg.
   The positions are computed from the crank angle, so the trail needs no history and fades with the pedalling. */
import { TAU } from './util.js';
import { legPose } from './pose.js';
import { COL, Layer, rig, lineMats, intro, sim } from './scene.js';

const STEPS = 7, SPACING = TAU / 22;
const layer = new Layer(STEPS * 4, 1.3, 0.9, null, 0);
layer.mesh.renderOrder = 8;
rig.add(layer.mesh);
lineMats.push(layer.mat);

export function drawTrail() {
  layer.begin();
  const strength = intro.active ? 0 : sim.spin * sim.pedal;
  if (strength > 0.02) {
    for (let i = 1; i <= STEPS; i++) {
      const P = legPose(sim.crank - i * SPACING, sim.saddleH), fade = strength * 0.5 * (1 - i / (STEPS + 1)) ** 1.5;
      const S = (a, za, b, zb) => layer.seg(a[0], a[1], za, b[0], b[1], zb, COL.rider, fade);
      S(P.hip, 0.085, P.knee, 0.1); S(P.knee, 0.1, P.ankle, 0.115); S(P.ankle, 0.115, P.toe, 0.125); S(P.ankle, 0.115, P.heel, 0.125);
    }
  }
  layer.end();
}
