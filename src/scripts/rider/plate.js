/* Project sign in the stage: name, state and link of the current stage's project. Runs without WebGL. */
import { STAGES } from './route.js';
import { watch } from './profile.js';

const plates = [...document.querySelectorAll('#plate [data-for]')];
watch(i => { for (const p of plates) p.hidden = p.dataset.for !== STAGES[i].id; });
