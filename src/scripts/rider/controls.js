import { $, clamp, T } from './util.js';
import { ride, MODES, VEH, SEGS, SURF_KEYS, P_MIN, P_MAX, powerOf, sliderOf, gapOf, gapSlider } from './physics.js';
import { intro, sim } from './scene.js';
import { resetView } from './camera.js';
import { range, perf } from './readouts.js';

$('saddle').addEventListener('input', e => { sim.saddleH = +e.target.value / 100; range(); });
for (const [id, key] of [['grade', 'grade'], ['cad', 'cad'], ['wind', 'wind'], ['windDir', 'windDir'], ['bar', 'bar']]) $(id).addEventListener('input', e => { ride[key] = +e.target.value; perf(); });
/* Watt, W/kg und Gewicht hängen zusammen: Watt und Gewicht bestimmen W/kg, der W/kg-Regler stellt die Watt nach */
const syncWkg = () => { $('wkgIn').value = clamp(ride.power / ride.mass, 0.5, 8); };
$('pw').addEventListener('input', e => { ride.power = powerOf(+e.target.value); syncWkg(); perf(); });
$('wkgIn').addEventListener('input', e => { ride.power = clamp(Math.round(+e.target.value * ride.mass / 5) * 5, P_MIN, P_MAX); $('pw').value = sliderOf(ride.power); perf(); });
$('mass').addEventListener('input', e => { ride.mass = +e.target.value; syncWkg(); perf(); });
$('grp').addEventListener('input', e => {
  ride.mode = MODES[+e.target.value];
  if (VEH[ride.mode]) { ride.gap = gapOf(gapSlider(ride.gap)); $('gap').value = gapSlider(ride.gap); }
  perf();
});
$('gap').addEventListener('input', e => { if (VEH[ride.mode]) { ride.gap = gapOf(+e.target.value); perf(); } });
$('seg').addEventListener('input', e => {
  ride.seg = +e.target.value;
  /* Asphaltanstiege: Boden bleibt wählbar zwischen glatt und Asphalt; Pflasterstrecken legen den Boden fest */
  const g = SEGS[ride.seg];
  if (g && g.surf === 'asphalt' && ride.surface !== 'glatt') ride.surface = 'asphalt';
  perf();
});
$('place').addEventListener('input', e => { ride.place = +e.target.value; perf(); });
$('pos').addEventListener('input', e => { ride.pos = +e.target.value ? 'drops' : 'hoods'; perf(); });
$('surf').addEventListener('input', e => { ride.surface = SURF_KEYS[+e.target.value]; perf(); });
$('pw').value = sliderOf(ride.power); syncWkg();

const playBtn = $('btnPlay');
const showPlay = () => { const t = sim.playing ? T.pause : T.resume; playBtn.classList.toggle('paused', !sim.playing); playBtn.setAttribute('aria-label', t); playBtn.title = t; };
playBtn.addEventListener('click', () => { sim.playing = !sim.playing; showPlay(); });
$('btnBuild').addEventListener('click', () => { intro.active = true; intro.t = 0; sim.spin = 0; });
$('btnReset').addEventListener('click', resetView);
showPlay();

/* Sprung zu den Quellen klappt die erste Liste am Seitenende auf */
for (const a of document.querySelectorAll('a[href="#modell"]')) a.addEventListener('click', () => { const d = document.querySelector('#modell details'); if (d) d.open = true; });
