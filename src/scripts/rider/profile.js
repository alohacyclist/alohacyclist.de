/* Scroll position -> current stage, shown on the elevation profile. Runs without WebGL. */
import { $, clamp, set, lang } from './util.js';
import { STAGES, WIDTH, HEIGHT, xOf, lineAt, stageAt, stationAt, stagesIn } from './route.js';

const NAMED = stagesIn(lang);

const stops = STAGES.map(s => $(s.id));
const links = STAGES.map(s => document.querySelector(`[data-stop="${s.id}"]`));
const listeners = [];
let at = { i: 0, f: 0 };

/* The stage with stations is split where its list begins: the first station lasts through the text above the list,
   the others share the list's stretch. bend turns a position between top and end into the share of the stage and back. */
const WAY = NAMED.findIndex(s => s.stations), track = $('wayTrack'), FIRST = WAY < 0 ? 0 : 0.5 / NAMED[WAY].stations.length;
const part = (a, b, x) => clamp((x - a) / Math.max(1, b - a), 0, 1);
function bend(i, top, end, x) {
  if (i !== WAY || !track) return part(top, end, x);
  const mid = clamp(track.getBoundingClientRect().top + (top - stops[i].getBoundingClientRect().top), top + 1, end - 1);
  return x < mid ? FIRST * part(top, mid, x) : FIRST + (1 - FIRST) * part(mid, end, x);
}
function unbend(i, top, end, f) {
  if (i !== WAY || !track) return top + f * (end - top);
  const mid = clamp(track.getBoundingClientRect().top + (top - stops[i].getBoundingClientRect().top), top + 1, end - 1);
  return f < FIRST ? top + f / FIRST * (mid - top) : mid + (f - FIRST) / (1 - FIRST) * (end - mid);
}

/* A stage is current once its top has passed the reading line, a quarter below where an anchor jump puts it */
function readingLine() {
  const margin = parseFloat(getComputedStyle(stops[1]).scrollMarginTop) || 0;
  return margin + (innerHeight - margin) * 0.25;
}

function locate() {
  const line = readingLine();
  const tops = stops.map(el => el.getBoundingClientRect().top);
  const i = Math.max(0, tops.findLastIndex(t => t <= line));
  /* the first stage starts at the very top of the page, not where its header crosses the line */
  const top = i === 0 ? line - scrollY : tops[i];
  const end = i + 1 < stops.length ? tops[i + 1] : tops[i] + stops[i].offsetHeight;
  return { i, f: bend(i, top, end, line) };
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
  const { stations } = NAMED[i];
  const shown = stations && f !== undefined ? stationAt(stations, f) : NAMED[i];
  set($('hereName'), shown.label);
  set($('note'), shown.note);
  $('here').classList.toggle('peek', peek >= 0);
}
links.forEach((a, k) => {
  a.addEventListener('pointerenter', () => { peek = k; name(k); });
  a.addEventListener('pointerleave', () => { peek = -1; name(at.i, at.f); });
});

/* Inverse of locate: the scroll position that puts the reading line at f within stage i */
function scrollFor({ i, f }) {
  const line = readingLine();
  const start = i === 0 ? line : stops[i].getBoundingClientRect().top + scrollY;
  const end = i + 1 < stops.length ? stops[i + 1].getBoundingClientRect().top + scrollY : start + stops[i].offsetHeight;
  return unbend(i, start, end, f) - line;
}

/* Dragging along the profile scrubs the ride; a tap without movement still jumps to the stage */
const plot = document.querySelector('.plot');
let drag = null;
function scrub(e) {
  const box = plot.getBoundingClientRect();
  scrollTo({ top: scrollFor(stageAt((e.clientX - box.left) / box.width * WIDTH)), behavior: 'instant' });
}
plot.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, id: e.pointerId, moved: e.target === $('dot') };
  if (drag.moved) e.preventDefault();
});
plot.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && Math.abs(e.clientX - drag.x) < 6) return;
  if (!drag.moved || !plot.hasPointerCapture(e.pointerId)) {
    drag.moved = true;
    plot.setPointerCapture(e.pointerId);
    plot.classList.add('scrub');
    peek = -1;
  }
  scrub(e);
});
const release = () => { plot.classList.remove('scrub'); setTimeout(() => (drag = null)); };
plot.addEventListener('pointerup', release);
plot.addEventListener('pointercancel', release);
/* links would otherwise start a native link drag and cancel the pointer */
plot.addEventListener('dragstart', e => e.preventDefault());
plot.addEventListener('click', e => { if (drag?.moved) { e.preventDefault(); e.stopPropagation(); } }, true);

function update() {
  at = locate();
  render(at);
  for (const fn of listeners) fn(at.i, at.f);
}

export const watch = fn => { listeners.push(fn); fn(at.i, at.f); };

/* the other language opens at the stage that is being read here */
const other = document.querySelector('.nav .lang a');
if (other) other.addEventListener('click', () => { other.hash = at.i > 0 ? STAGES[at.i].id : ''; });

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
