/* Über mich: the current station of the way here, large in the text column, one per stretch of scrolling */
import { $, set, lang } from './util.js';
import { stagesIn, stationAt } from './route.js';
import { watch } from './profile.js';

const stages = stagesIn(lang), about = stages.findIndex(st => st.stations), { stations } = stages[about];
$('station').hidden = false;
/* before the stage the first station waits, after it the last one stays */
watch((i, f) => {
  const s = stationAt(stations, i < about ? 0 : i > about ? 1 : f);
  set($('stationYear'), s.year ?? '');
  set($('stationName'), s.label);
  set($('stationNote'), s.note);
});
