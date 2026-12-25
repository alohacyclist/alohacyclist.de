/* Small chart in the corner of the picture: the steps of the step test or the blocks of the chosen session */
import { $, set } from './util.js';

const box = $('gauge'), text = $('gaugeText'), bars = $('gaugeBars');
const W = 100, H = 24;
let key = '';

/* blocks: [share of the width, share of the height] in order; now: the block that is being ridden. No blocks hides the chart. */
export function gauge(label, blocks, now) {
  box.hidden = !blocks;
  if (!blocks) { key = ''; return; }
  set(text, label);
  const next = blocks.join('|') + '#' + now;
  if (next === key) return;
  key = next;
  let x = 0, html = '';
  blocks.forEach(([w, h], i) => {
    html += `<rect x="${(x + 0.7).toFixed(2)}" y="${(H - h * (H - 1)).toFixed(2)}" width="${(w * W - 1.4).toFixed(2)}" height="${(h * (H - 1)).toFixed(2)}"${i === now ? ' class="now"' : ''}/>`;
    x += w * W;
  });
  bars.innerHTML = html + `<line id="gaugeHead" y1="-3" y2="${H}"/>`;
}

/* Position of the ride within the chart, 0..1 */
export function playhead(share) {
  const head = $('gaugeHead');
  if (!head) return;
  const x = (Math.min(1, Math.max(0, share)) * W).toFixed(2);
  head.setAttribute('x1', x); head.setAttribute('x2', x);
}
