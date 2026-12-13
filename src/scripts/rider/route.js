/* The ride: one entry per stage, shared by the page markup and the scripts (no DOM access here).
   id = section on the page, w = share of the profile width, line = [position within the stage, height], both 0..1,
   note = what the shape of the line stands for, shown next to the stage name. */
export const RAMP = [150, 190, 230, 270, 310];  /* watts per step of the Rampio step test */
export const SIGNS = ['Sporthochschule', '5 Jahre Grundschullehrer', '2021 in die Entwicklung'];

const stairs = RAMP.flatMap((_, i) => [[i / RAMP.length, 0.12 + i * 0.13], [(i + 1) / RAMP.length, 0.12 + i * 0.13]]);

export const STAGES = [
  { id: 'start', label: 'Start Köln', note: 'flach einrollen', w: 1, line: [[0, 0.08], [0.7, 0.08]] },
  { id: 'ueber', label: 'Wegmarken', note: 'drei Wegmarken', w: 1.2, line: [[0, 0.1], [0.5, 0.13], [0.95, 0.1]] },
  { id: 'rampio', label: 'Rampio', note: `Stufentest, ${RAMP.length} Stufen`, w: 2, line: stairs },
  { id: 'etmal', label: 'Etmal', note: 'Einheit nach Wahl', w: 1, line: [[0.08, 0.18], [0.25, 0.45], [0.4, 0.18], [0.55, 0.45], [0.7, 0.18], [0.85, 0.45]] },
  { id: 'bikefit', label: 'BikeFit', note: 'Kniewinkel im Blick', w: 1, line: [[0, 0.16], [0.5, 0.24]] },
  { id: 'alltagsinstallation', label: 'Alltagsinstallation', note: 'Pause im Museum', w: 1.4, line: [[0, 0.14], [0.9, 0.14]] },
  { id: 'ridtipp', label: 'Ridtipp', note: 'Bergetappe nach Alpe d’Huez', w: 1.6, line: [[0.05, 0.18], [0.25, 0.4], [0.33, 0.38], [0.55, 0.66], [0.63, 0.64], [0.95, 1]] },
  { id: 'mcp', label: 'MCP-Server', note: 'Abfahrt', w: 1.2, line: [[0.1, 0.8], [0.55, 0.3], [0.9, 0.14]] },
  { id: 'kontakt', label: 'Ziel', note: 'Kontakt', w: 0.8, line: [[0, 0.1], [1, 0.1]] },
];

export const WIDTH = 1000, HEIGHT = 40;
const TOTAL = STAGES.reduce((sum, s) => sum + s.w, 0);
const startOf = i => STAGES.slice(0, i).reduce((sum, s) => sum + s.w, 0);
export const xOf = (i, f) => (startOf(i) + f * STAGES[i].w) / TOTAL * WIDTH;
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
