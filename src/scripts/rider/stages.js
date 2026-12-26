/* What the rider does on each stage. A slider in the panel hands control to the visitor until they give it back. */
import { $, root, clamp, reduce, set, num, clock2, lang, T } from './util.js';
import { STAGES, RAMP, stagesIn } from './route.js';
import { ride, SEGS, MODES, sliderOf, calmSpeed } from './physics.js';
import { view, sim, intro, sign3 } from './scene.js';
import { perf, range, pin } from './readouts.js';
import { setView } from './camera.js';
import { watch } from './profile.js';
import { drawExtras } from './extras.js';
import { gauge, playhead } from './gauge.js';

const BASE = { power: 200, mass: 75, grade: 0, cad: 85, pos: 'hoods', wind: 0, windDir: 0, surface: 'glatt', bar: 6, mode: 'solo', place: 2, gap: 10, seg: 0 };
const SADDLE = 0.735;
const SIDE = { az: 0, el: 0.03 }, LAB = { az: 0.42, el: 0.2 }, FRONT = { az: 1.08, el: 0.1 }, TOUR = { az: 0.9, el: 0.3 };

/* still = no pedalling and no rolling; indoor = no road under the bike; view = camera angle (default if missing);
   signs, trainer, plinth, finish, guide = what stands in the picture; gauge = chart in its corner; plate = what the readouts show instead;
   orbit = the camera walks around the rider, in rad/s */
const SCENES = {
  start: {},
  ueber: { ride: { power: 170 }, signs: true, fit: 1.2 },
  erfahrung: { ride: { mode: 'reihe', place: 2 } },
  rampio: { ride: { cad: 90 }, indoor: true, trainer: true, view: LAB, gauge: true },
  etmal: { view: FRONT, gauge: true },
  bikefit: { ride: { power: 150, cad: 60 }, view: SIDE, guide: true, points: 1.5 },
  alltagsinstallation: { still: true, indoor: true, plinth: true, view: TOUR, fit: 1.2, orbit: 0.2, plate: 'exhibit' },
  ridtipp: { ride: { power: 250, seg: 1, surface: 'asphalt' } },
  nazare: { ride: { power: 180 }, swell: true, fit: 1.4 },
  spaceescape: { stars: true, fit: 1.15 },
  kontakt: { still: true, finish: true, fit: 1.4, plate: 'summary' },
};

const SESSIONS = {
  locker: [{ ride: { power: 150, cad: 85 } }],
  Intervalle: [{ ride: { power: 320, cad: 100 }, seconds: 6 }, { ride: { power: 120, cad: 80 }, seconds: 4 }],
  kurz: [{ ride: { power: 260, cad: 95 } }],
};
/* How the corner chart draws a session: [share of the width, share of the height]. A session with phases repeats them REPEATS times. */
const REPEATS = 4, TOP = 320;
const chartOf = name => {
  const steps = SESSIONS[name];
  if (steps.length < 2) return [[name === 'kurz' ? 0.45 : 1, steps[0].ride.power / TOP]];
  const cycle = steps.reduce((sum, s) => sum + s.seconds, 0);
  return Array.from({ length: REPEATS }, () => steps.map(s => [s.seconds / cycle / REPEATS, s.ride.power / TOP])).flat();
};
const WAY = stagesIn(lang).find(s => s.stations).stations;

const RIDTIPP = STAGES.findIndex(s => s.id === 'ridtipp');
let index = 0, fraction = 0, manual = false, tipped = false;
let session = 'locker', phase = 0, phaseTime = 0, round = 0, lap = 0;
let shownView, key = '';

const idNow = () => STAGES[index].id;
const bucket = n => Math.min(n - 1, Math.floor(fraction * n));

/* The part of a scene that changes within its stage */
function detail(id) {
  if (id === 'rampio') { const power = RAMP[bucket(RAMP.length)]; return { ride: { power }, label: power + ' W' }; }
  if (id === 'etmal') return { ride: SESSIONS[session][phase].ride, label: T.sessions[session] };
  return {};
}

/* The corner chart of a stage: label, blocks and the block that is being ridden */
function chart(id) {
  if (id === 'rampio') { const k = bucket(RAMP.length); return [T.step(k + 1, RAMP.length, RAMP[k]), RAMP.map(w => [1 / RAMP.length, w / TOP]), k]; }
  const steps = SESSIONS[session];
  return [T.sessions[session] + ' · ' + steps[phase].ride.power + ' W', chartOf(session), steps.length > 1 ? round * steps.length + phase : 0];
}
/* Where the ride is within the chart, 0..1 */
function progress(id) {
  if (id === 'rampio') return fraction;
  const steps = SESSIONS[session];
  if (steps.length < 2) return lap * chartOf(session)[0][0];
  const cycle = steps.reduce((sum, s) => sum + s.seconds, 0), before = steps.slice(0, phase).reduce((sum, s) => sum + s.seconds, 0);
  return (round + (before + phaseTime) / cycle) / REPEATS;
}

function writePlate(rows) {
  rows.forEach(([k, v, s], i) => { set($('altK' + i), k); set($('altV' + i), v); set($('altS' + i), s); });
}
/* The visit's ride so far, from what the loop has added up */
function summary() {
  const [dist, time, work] = T.summary, mean = sim.time > 1 ? Math.round(sim.work / sim.time) : 0;
  writePlate([[dist[0], num(sim.dist / 1000, 2) + ' km', dist[1]], [time[0], clock2(sim.time), time[1]], [work[0], Math.round(sim.work / 1000) + ' kJ', work[1](mean)]]);
}

function syncControls() {
  const values = { pw: sliderOf(ride.power), wkgIn: clamp(ride.power / ride.mass, 0.5, 8), mass: ride.mass, cad: ride.cad,
    pos: ride.pos === 'drops' ? 1 : 0, saddle: sim.saddleH * 100, seg: ride.seg, wind: ride.wind, windDir: ride.windDir,
    bar: ride.bar, grp: MODES.indexOf(ride.mode), place: ride.place };
  for (const [id, value] of Object.entries(values)) $(id).value = value;
}

/* Everything around the physics: hidden time, camera */
function dress(id) {
  const scene = manual ? {} : SCENES[id];
  view.classList.toggle('measuring', !!scene.guide);
  $('btnStage').hidden = !manual;
  const hud = document.querySelector('.hud');
  hud.classList.toggle('veiled', !manual && id === 'ridtipp' && !tipped);
  hud.classList.toggle('plate', !!scene.plate);
  $('alt').hidden = !scene.plate;
  if (scene.plate === 'exhibit') writePlate(T.exhibit);
  if (scene.gauge) gauge(...chart(id)); else gauge();
  hud.classList.toggle('race', !manual && id === 'ridtipp');
  sim.fit = scene.fit ?? 1;
  sim.points = scene.points ?? 1;
  /* only turn the camera when the scene asks for another angle, so a dragged view survives ordinary stages */
  if (!manual && scene.view !== shownView) { shownView = scene.view; setView(scene.view); }
}

function apply() {
  const id = idNow(), now = detail(id);
  set($('sign'), now.label ?? '');
  const next = [id, now.label, now.ride?.power, round, manual, tipped].join();
  if (next === key) return;
  key = next;
  dress(id);
  if (manual) return;
  Object.assign(ride, BASE, SCENES[id].ride, now.ride);
  sim.saddleH = SADDLE;
  syncControls(); range(); perf();
}

/* Called by the buttons that give control back to the stage */
function resume() { manual = false; key = ''; apply(); }

function choose(name) {
  session = name; phase = 0; phaseTime = 0; round = 0; lap = 0;
  for (const b of document.querySelectorAll('[data-session]')) b.setAttribute('aria-pressed', String(b.dataset.session === name));
  resume();
}

function submitTip(event) {
  event.preventDefault();
  index = RIDTIPP; tipped = true;
  resume();
  const time = SEGS[ride.seg].km * 1000 / calmSpeed(), off = Math.abs(time - +$('tipMin').value * 60);
  set($('tipResult'), T.tipResult(clock2(time), clock2(off)));
}

function runIntervals(dt) {
  const steps = SESSIONS[session];
  if (manual || reduce || !sim.playing || idNow() !== 'etmal') return;
  /* a session without phases only moves the mark across its block, once in twelve seconds */
  if (steps.length < 2) { lap = (lap + dt / 12) % 1; return; }
  phaseTime += dt;
  if (phaseTime < steps[phase].seconds) return;
  phaseTime = 0; phase = (phase + 1) % steps.length;
  if (phase === 0) round = (round + 1) % REPEATS;
  apply();
}

export function tick(dt) {
  const scene = manual ? {} : SCENES[idNow()];
  const goal = scene.still ? 0 : 1;
  const ease = rate => (reduce ? 1 : 1 - Math.exp(-dt * rate));
  sim.pedal += (goal - sim.pedal) * ease(4);
  /* past the finish line the bike keeps rolling for a while */
  sim.roll += (goal - sim.roll) * ease(scene.finish ? 0.5 : 4);
  sim.travel += ((scene.indoor ? 0 : 1) - sim.travel) * ease(3);
  sim.ground += ((scene.stars ? 0 : 1) - sim.ground) * ease(3);
  sim.orbit = scene.orbit ?? 0;
  runIntervals(dt);
  if (scene.gauge) playhead(progress(idNow()));
  const on = !intro.active;
  drawExtras({ finish: on && !!scene.finish, guide: on && !!scene.guide, trainer: on && !!scene.trainer, plinth: on && !!scene.plinth,
    swell: on && !!scene.swell, stars: on && !!scene.stars,
    signs: on && scene.signs ? { u: fraction * WAY.length, n: WAY.length } : null }, dt);
}

/* Runs after the picture is drawn: the name on the station sign and the ride's summary at the finish */
export function labels() {
  const tag = $('wayTag'), on = sim.signAt >= 0;
  tag.classList.toggle('on', on);
  if (on) { set($('wayTagVal'), WAY[sim.signAt].label); pin(tag, sign3, -30); }
  if (!manual && SCENES[idNow()].plate === 'summary') summary();
}

$('panel').addEventListener('input', () => { if (!manual) { manual = true; apply(); } });
$('btnStage').addEventListener('click', () => { shownView = null; resume(); });
for (const b of document.querySelectorAll('[data-session]')) b.addEventListener('click', () => choose(b.dataset.session));
$('tipMin').addEventListener('input', e => set($('tipOut'), e.target.value + ' min'));
$('tipForm').addEventListener('submit', submitTip);
/* past the intro the phone stage narrows to a strip, so the text gets the screen */
watch((i, f) => { index = i; fraction = f; apply(); root.classList.toggle('strip', i > 0); });
