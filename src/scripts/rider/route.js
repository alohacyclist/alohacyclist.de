/* The ride: one entry per stage, shared by the page markup and the scripts (no DOM access here).
   id = section on the page, w = share of the profile width, line = [position within the stage, height], both 0..1,
   note = what the shape of the line stands for, shown next to the stage name. */
import { RIDE } from '../../i18n/ride.js';

export const RAMP = [150, 190, 230, 270, 310];  /* watts per step of the Rampio step test */
/* The station shown at position f (0..1) within the stage that lists them */
export const stationAt = (stations, f) => stations[Math.min(stations.length - 1, Math.floor(f * stations.length))];

const stairs = RAMP.flatMap((_, i) => [[i / RAMP.length, 0.12 + i * 0.13], [(i + 1) / RAMP.length, 0.12 + i * 0.13]]);

/* Geometry of the ride. The words come per language from stagesIn; the stage with stations: true is the way here,
   each of its stations gets a tick on the profile and takes over the caption in turn. */
export const STAGES = [
  { id: 'start', w: 1, line: [[0, 0.08], [0.7, 0.08]] },
  { id: 'ueber', stations: true, w: 2.4, line: [[0, 0.1], [0.5, 0.13], [0.95, 0.1]] },
  { id: 'erfahrung', w: 1.8, line: [[0.05, 0.1], [0.5, 0.17], [0.95, 0.12]] },
  { id: 'rampio', w: 2, line: stairs },
  { id: 'etmal', w: 1, line: [[0.08, 0.18], [0.25, 0.45], [0.4, 0.18], [0.55, 0.45], [0.7, 0.18], [0.85, 0.45]] },
  { id: 'ridtipp', w: 1.6, line: [[0.05, 0.18], [0.25, 0.4], [0.33, 0.38], [0.55, 0.66], [0.63, 0.64], [0.95, 1]] },
  { id: 'bikefit', w: 1, line: [[0.1, 0.84], [0.55, 0.42], [0.9, 0.2]] },
  { id: 'alltagsinstallation', w: 1.4, line: [[0.05, 0.14], [0.9, 0.14]] },
  /* one wave that builds slowly and falls steeply; then a flight path up and back down */
  { id: 'nazare', w: 1, line: [[0.05, 0.14], [0.5, 0.3], [0.72, 0.85], [0.8, 0.9], [0.86, 0.5], [0.95, 0.14]] },
  { id: 'spaceescape', w: 1, line: [[0.05, 0.14], [0.3, 0.6], [0.5, 0.78], [0.7, 0.6], [0.95, 0.14]] },
  { id: 'kontakt', w: 0.8, line: [[0, 0.1], [1, 0.1]] },
];
/* The stages with name and note in one language; a note may count something (stations, steps) */
const COUNT = { ueber: RIDE.de.stations.length, rampio: RAMP.length };
export const stagesIn = lang => STAGES.map(s => {
  const { label, note } = RIDE[lang].stages[s.id];
  return { ...s, label, note: typeof note === 'function' ? note(COUNT[s.id]) : note, stations: s.stations ? RIDE[lang].stations : undefined };
});

export const WIDTH = 1000, HEIGHT = 40;
const TOTAL = STAGES.reduce((sum, s) => sum + s.w, 0);
const startOf = i => STAGES.slice(0, i).reduce((sum, s) => sum + s.w, 0);
export const xOf = (i, f) => (startOf(i) + f * STAGES[i].w) / TOTAL * WIDTH;
/* inverse of xOf: profile x -> stage and position within it */
export function stageAt(x) {
  let rest = Math.min(1, Math.max(0, x / WIDTH)) * TOTAL;
  const i = STAGES.findIndex(s => (rest -= s.w) <= 0);
  const last = i < 0 ? STAGES.length - 1 : i;
  return { i: last, f: i < 0 ? 1 : 1 + rest / STAGES[last].w };
}
const yOf = height => HEIGHT - 4 - height * (HEIGHT - 8);

export const POINTS = STAGES.flatMap((s, i) => s.line.map(([f, height]) => [+xOf(i, f).toFixed(1), +yOf(height).toFixed(1)]));
export const PATH = 'M' + POINTS.map(p => p.join(' ')).join(' L');

/* Height of the profile line at x, for the position marker */
export function lineAt(x) {
  const k = POINTS.findIndex(([px]) => px >= x);
  if (k <= 0) return POINTS[k === 0 ? 0 : POINTS.length - 1][1];
  const [ax, ay] = POINTS[k - 1], [bx, by] = POINTS[k];
  return bx === ax ? by : ay + (by - ay) * (x - ax) / (bx - ax);
}
