import { root, TAU, reduce } from './util.js';
import { WHEEL, FA, GROUND } from './pose.js';
import { ride, eff, SHAKE, VEH, PITCH, PELO, PEL_ROWS, ROWP, LAT, cadNow, powerNow } from './physics.js';
import { renderer, scene, camera, rig, RADIUS, INTRO_END, intro, sim } from './scene.js';
import './accent.js';
import { build } from './draw.js';
import { updateCamera, fit } from './camera.js';
import { range, perf, hud } from './readouts.js';
import './controls.js';
import './panel.js';
import { tick, labels } from './stages.js';
import { drawTrail } from './trail.js';
import { tickGust } from './gust.js';
import { tickKick, describePower } from './kick.js';

/* ---------- Schleife ---------- */
let last = performance.now(), clock = 0, tilt = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!reduce) clock += dt;
  if (intro.active) { intro.t += dt; if (intro.t > INTRO_END) intro.active = false; }
  const want = sim.playing && (!intro.active || intro.t > 2.7) ? 1 : 0;
  sim.spin += (want - sim.spin) * (1 - Math.exp(-dt * 2.5));
  const rolled = ride.v * sim.spin * sim.roll * dt;
  sim.crank += cadNow() / 60 * TAU * sim.spin * sim.pedal * dt; sim.wheel += rolled / WHEEL;
  /* on the trainer the rear wheel turns, the front wheel and the road stand still */
  sim.front += rolled * sim.travel / WHEEL; sim.road += rolled * sim.travel;
  /* full blur from about 14 km/h */
  sim.blur = Math.min(1, ride.v * sim.spin * sim.roll / WHEEL / 12); sim.blurFront = sim.blur * sim.travel;
  if (!intro.active) { sim.dist += rolled; sim.time += dt * sim.spin * sim.roll; sim.work += powerNow() * dt * sim.spin * sim.pedal; }
  /* Steigung: die Gruppe dreht sich um den Punkt auf der Straße unter dem Tretlager */
  tilt += (Math.atan(eff.grade / 100) - tilt) * (reduce ? 1 : 1 - Math.exp(-dt * 5));
  rig.rotation.z = tilt;
  rig.position.set(-GROUND * Math.sin(tilt), GROUND - GROUND * Math.cos(tilt), 0);
  sim.posNow += ((ride.pos === 'drops' ? 1 : 0.5) - sim.posNow) * (reduce ? 1 : 1 - Math.exp(-dt * 6));
  if (!reduce) {
    /* leichtes Rütteln auf grobem Untergrund, rein optisch */
    const amp = SHAKE[eff.surf] * sim.spin * Math.min(1, ride.v / 5);
    rig.position.y += amp * (Math.sin(clock * 61) + 0.6 * Math.sin(clock * 97.3 + 1.3)) / 1.6;
  }
  /* Gruppe, Peloton, Fahrzeug: das Bild weitet sich auf die ganze Formation, die anderen blenden ein */
  const ez = reduce ? 1 : 1 - Math.exp(-dt * 3), on = !intro.active, V = VEH[ride.mode];
  let tx = 0.09, tz = 0, tr = RADIUS * sim.fit, rw = 0.55;
  if (on && ride.mode === 'reihe') { tx += (2 * ride.place - 5) / 2 * PITCH; tr = RADIUS + 3 * PITCH * 0.45; }
  else if (on && ride.mode === 'peloton') {
    const m = PELO[ride.place - 1];
    tx = (m.row - 9) * ROWP; tz = -(m.idx - (PEL_ROWS[m.row - 1] - 1) / 2) * LAT; tr = 13.4; rw = 5.6;
  } else if (on && V) { const x1 = FA[0] + WHEEL + ride.gap + V.len; tx = (x1 - 0.75) / 2; tr = (x1 + 0.75) / 2 + 0.8; rw = 1.75; }
  sim.zoomX += (tx - sim.zoomX) * ez; sim.zoomZ += (tz - sim.zoomZ) * ez; sim.zoomR += (tr - sim.zoomR) * ez; sim.roadHalf += (rw - sim.roadHalf) * ez;
  sim.gapNow += (ride.gap - sim.gapNow) * (reduce ? 1 : 1 - Math.exp(-dt * 5));
  sim.packIn += ((on && ride.mode === 'reihe' ? 1 : 0) - sim.packIn) * ez;
  sim.crowdIn += ((on && ride.mode === 'peloton' ? 1 : 0) - sim.crowdIn) * ez;
  sim.vehIn += ((on && V ? 1 : 0) - sim.vehIn) * ez;
  sim.airStep = dt * sim.spin; sim.clockNow = clock;
  tick(dt);
  if (tickGust(dt) | tickKick(dt)) perf();
  describePower();
  rig.updateMatrixWorld();
  updateCamera(dt); build(); drawTrail();
  renderer.render(scene, camera);
  hud(); labels();
  requestAnimationFrame(frame);
}
fit(); range(); perf();
root.classList.add('live');
requestAnimationFrame(frame);
