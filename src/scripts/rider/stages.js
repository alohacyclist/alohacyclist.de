/* What the rider does on each stage. A slider in the panel hands control to the visitor until they give it back. */
import { $, root, clamp, reduce, set, clock2 } from './util.js';
import { STAGES, RAMP } from './route.js';
import { ride, SEGS, MODES, sliderOf, calmSpeed } from './physics.js';
import { view, sim, intro } from './scene.js';
import { perf, range } from './readouts.js';
import { setView } from './camera.js';
import { watch } from './profile.js';
import { drawExtras } from './extras.js';

const BASE = { power: 200, mass: 75, grade: 0, cad: 85, pos: 'hoods', wind: 0, windDir: 0, surface: 'glatt', bar: 6, mode: 'solo', place: 2, gap: 10, seg: 0 };
const SADDLE = 0.735;
const SIDE = { az: 0, el: 0.03 }, FRAMED = { az: 0.3, el: 0.12 };

/* still = no pedalling and no rolling; view = camera angle (default if missing) */
const SCENES = {
  start: {},
  ueber: { ride: { power: 170 } },
  rampio: { ride: { cad: 90 } },
  etmal: {},
  bikefit: { ride: { power: 150, cad: 60 }, view: SIDE, guide: true, points: 1.5 },
  alltagsinstallation: { view: FRAMED, exhibit: true, still: true, fit: 1.4 },
  ridtipp: { ride: { power: 250, seg: 1, surface: 'asphalt' } },
  kontakt: { still: true, finish: true },
};

const SESSIONS = {
  locker: [{ ride: { power: 150, cad: 85 } }],
  Intervalle: [{ ride: { power: 320, cad: 100 }, seconds: 6 }, { ride: { power: 120, cad: 80 }, seconds: 4 }],
  kurz: [{ ride: { power: 260, cad: 95 } }],
};

const RIDTIPP = STAGES.findIndex(s => s.id === 'ridtipp');
let index = 0, fraction = 0, manual = false, tipped = false;
let session = 'locker', phase = 0, phaseTime = 0;
let shownView, key = '';

const idNow = () => STAGES[index].id;
const bucket = n => Math.min(n - 1, Math.floor(fraction * n));

/* The part of a scene that changes within its stage */
function detail(id) {
  if (id === 'rampio') { const power = RAMP[bucket(RAMP.length)]; return { ride: { power }, label: power + ' W' }; }
  if (id === 'etmal') return { ride: SESSIONS[session][phase].ride, label: session[0].toUpperCase() + session.slice(1) };
  return {};
}

function syncControls() {
  const values = { pw: sliderOf(ride.power), wkgIn: clamp(ride.power / ride.mass, 0.5, 8), mass: ride.mass, cad: ride.cad,
    pos: ride.pos === 'drops' ? 1 : 0, saddle: sim.saddleH * 100, seg: ride.seg, wind: ride.wind, windDir: ride.windDir,
    bar: ride.bar, grp: MODES.indexOf(ride.mode), place: ride.place };
  for (const [id, value] of Object.entries(values)) $(id).value = value;
}

/* Everything around the physics: frame, wall text, hidden time, camera */
function dress(id) {
  const scene = manual ? {} : SCENES[id];
  view.classList.toggle('exhibit', !!scene.exhibit);
  view.classList.toggle('measuring', !!scene.guide);
  $('wall').hidden = !scene.exhibit;
  $('btnStage').hidden = !manual;
  const hud = document.querySelector('.hud');
  hud.classList.toggle('veiled', !manual && id === 'ridtipp' && !tipped);
  hud.classList.toggle('parked', !!scene.still);
  hud.classList.toggle('race', !manual && id === 'ridtipp');
  sim.fit = scene.fit ?? 1;
  sim.points = scene.points ?? 1;
  /* only turn the camera when the scene asks for another angle, so a dragged view survives ordinary stages */
  if (!manual && scene.view !== shownView) { shownView = scene.view; setView(scene.view); }
}

function apply() {
  const id = idNow(), now = detail(id);
  set($('sign'), now.label ?? '');
  const next = [id, now.label, now.ride?.power, manual, tipped].join();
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
  session = name; phase = 0; phaseTime = 0;
  for (const b of document.querySelectorAll('[data-session]')) b.setAttribute('aria-pressed', String(b.dataset.session === name));
  resume();
}

function submitTip(event) {
  event.preventDefault();
  index = RIDTIPP; tipped = true;
  resume();
  const time = SEGS[ride.seg].km * 1000 / calmSpeed(), off = Math.abs(time - +$('tipMin').value * 60);
  set($('tipResult'), `Gerechnet: ${clock2(time)} · dein Tipp liegt ${clock2(off)} daneben`);
}

function runIntervals(dt) {
  const steps = SESSIONS[session];
  if (manual || reduce || !sim.playing || idNow() !== 'etmal' || steps.length < 2) return;
  phaseTime += dt;
  if (phaseTime < steps[phase].seconds) return;
  phaseTime = 0; phase = (phase + 1) % steps.length;
  apply();
}

export function tick(dt) {
  const scene = manual ? {} : SCENES[idNow()];
  const goal = scene.still ? 0 : 1;
  const ease = rate => (reduce ? 1 : 1 - Math.exp(-dt * rate));
  sim.pedal += (goal - sim.pedal) * ease(4);
  /* past the finish line the bike keeps rolling for a while */
  sim.roll += (goal - sim.roll) * ease(scene.finish ? 0.5 : 4);
  runIntervals(dt);
  drawExtras({ finish: !!scene.finish && !intro.active, guide: !!scene.guide && !intro.active }, dt);
}

$('panel').addEventListener('input', () => { if (!manual) { manual = true; apply(); } });
$('btnStage').addEventListener('click', () => { shownView = null; resume(); });
for (const b of document.querySelectorAll('[data-session]')) b.addEventListener('click', () => choose(b.dataset.session));
$('tipMin').addEventListener('input', e => set($('tipOut'), e.target.value + ' min'));
$('tipForm').addEventListener('submit', submitTip);
/* past the intro the phone stage narrows to a strip, so the text gets the screen */
watch((i, f) => { index = i; fraction = f; apply(); root.classList.toggle('strip', i > 0); });
