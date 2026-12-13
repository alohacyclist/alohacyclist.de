/* Scroll position -> current stage, shown on the elevation profile. Runs without WebGL. */
import { $, clamp, set } from './util.js';
import { STAGES, WIDTH, HEIGHT, xOf, lineAt } from './route.js';

const stops = STAGES.map(s => $(s.id));
const links = STAGES.map(s => document.querySelector(`[data-stop="${s.id}"]`));
const listeners = [];
let at = { i: 0, f: 0 };

/* A stage is current once its top has passed the reading line, a quarter below where an anchor jump puts it */
function locate() {
  const margin = parseFloat(getComputedStyle(stops[1]).scrollMarginTop) || 0;
  const line = margin + (innerHeight - margin) * 0.25;
  const tops = stops.map(el => el.getBoundingClientRect().top);
  const i = Math.max(0, tops.findLastIndex(t => t <= line));
  /* the first stage starts at the very top of the page, not where its header crosses the line */
  const top = i === 0 ? line - scrollY : tops[i];
  const end = i + 1 < stops.length ? tops[i + 1] : tops[i] + stops[i].offsetHeight;
  return { i, f: clamp((line - top) / Math.max(1, end - top), 0, 1) };
}

function render({ i, f }) {
  const x = xOf(i, f), percent = x / WIDTH * 100;
  $('dot').style.left = percent + '%';
  $('dot').style.setProperty('--y', lineAt(x) / HEIGHT);
  $('done').style.clipPath = `inset(-8px ${100 - percent}% -8px 0)`;
  links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current')));
  if (peek < 0) name(i, f);
}

/* The caption names the current stage, or the one under the pointer while it rests on a name */
let peek = -1;
function name(i, f) {
  const { stations } = STAGES[i];
  const shown = stations && f !== undefined ? stations[Math.min(stations.length - 1, Math.floor(f * stations.length))] : STAGES[i];
  set($('hereName'), shown.label);
  set($('note'), shown.note);
  $('here').classList.toggle('peek', peek >= 0);
}
links.forEach((a, k) => {
  a.addEventListener('pointerenter', () => { peek = k; name(k); });
  a.addEventListener('pointerleave', () => { peek = -1; name(at.i, at.f); });
});

function update() {
  at = locate();
  render(at);
  for (const fn of listeners) fn(at.i, at.f);
}

export const watch = fn => { listeners.push(fn); fn(at.i, at.f); };

addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
/* stage heights change after load (fonts, live layout) without a scroll event */
new ResizeObserver(update).observe(document.querySelector('.copy'));
update();

/* the browser's own jump to a deep link gets lost while the smooth scroll runs into the loading page */
addEventListener('load', () => {
  const target = location.hash && $(location.hash.slice(1));
  if (target && performance.getEntriesByType('navigation')[0]?.type === 'navigate') target.scrollIntoView({ behavior: 'instant' });
});
