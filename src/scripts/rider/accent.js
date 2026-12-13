import * as THREE from 'three';
import { COL, setCol } from './scene.js';

/* ---------- Akzentfarbe: accent-pre.js wählt sie je Besuch zufällig, bevor das erste Bild steht ---------- */
const { palette, index } = window.alohaAccent;
/* Rad, Boden und Begleiter in den festen Grautönen der Seite; Farbe trägt nur der Fahrer */
setCol(COL.bike, new THREE.Color('#BDBBB6')); setCol(COL.thin, new THREE.Color('#5E5C58')); setCol(COL.ground, new THREE.Color('#3A3936'));
setCol(COL.packBike, new THREE.Color('#8D8B86')); setCol(COL.packThin, new THREE.Color('#4A4946'));
const WHITE = new THREE.Color('#ECEAE4'), GREY = new THREE.Color('#8D8B86');
const a = new THREE.Color(palette[index][1]);
setCol(COL.rider, a); setCol(COL.arc, a.clone().lerp(WHITE, 0.55)); setCol(COL.pack, a.clone().lerp(GREY, 0.6));
