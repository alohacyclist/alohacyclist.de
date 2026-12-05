import * as THREE from 'three';
import { $, root } from './util.js';
import { COL, setCol } from './scene.js';

/* ---------- Akzentfarbe: zufällig je Besuch, im Prototyp auch wählbar ---------- */
const PAL = window.alohaAccent.palette;
let accentIdx = window.alohaAccent.index;
/* Rad, Boden und Begleiter in den festen Grautönen der Seite; Farbe trägt nur der Fahrer */
setCol(COL.bike, new THREE.Color('#BDBBB6')); setCol(COL.thin, new THREE.Color('#5E5C58')); setCol(COL.ground, new THREE.Color('#3A3936'));
setCol(COL.packBike, new THREE.Color('#8D8B86')); setCol(COL.packThin, new THREE.Color('#4A4946'));
const WHITE = new THREE.Color('#ECEAE4'), GREY = new THREE.Color('#8D8B86');
function applyAccent(i) {
  accentIdx = i;
  const [name, hex] = PAL[i], a = new THREE.Color(hex);
  root.style.setProperty('--accent', hex);
  setCol(COL.rider, a); setCol(COL.arc, a.clone().lerp(WHITE, 0.55)); setCol(COL.pack, a.clone().lerp(GREY, 0.6));
  $('btnDice').setAttribute('aria-label', 'Akzentfarbe würfeln, aktuell ' + name);
  window.alohaAccent.index = i;
  try { localStorage.setItem('aloha-accent', name); sessionStorage.setItem('aloha-accent-now', String(i)); } catch (e) {}
}
$('btnDice').addEventListener('click', () => { let i; do { i = Math.floor(Math.random() * PAL.length); } while (i === accentIdx); applyAccent(i); });
applyAccent(accentIdx);
