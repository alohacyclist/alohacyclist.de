/* Über mich: marks the station of the way here that the ride is passing, in the list in the text column */
import { lang } from './util.js';
import { stagesIn } from './route.js';
import { watch } from './profile.js';

const about = stagesIn(lang).findIndex(st => st.stations);
const items = [...document.querySelectorAll('#way li')];
/* before the stage no station is marked, after it all of them lie behind */
watch((i, f) => {
  const now = i < about ? -1 : i > about ? items.length : Math.min(items.length - 1, Math.floor(f * items.length));
  items.forEach((li, k) => { li.classList.toggle('now', k === now); li.classList.toggle('past', k < now); });
});
