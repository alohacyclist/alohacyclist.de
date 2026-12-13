import * as THREE from 'three';
import { $, clamp, set, de, clock2 } from './util.js';
import { legPose } from './pose.js';
import { ride, eff, solve, cadNow, SEGS, GE_LO, GE_HI, SURF_KEYS, SURF_NAMES, DIRS, MODES, MODE_NAMES, PELO, VEH, measured, powerAt } from './physics.js';
import { view, camera, rig, intro, sim, knee3, wind3, gap3 } from './scene.js';

/* ---------- Anzeigen ---------- */
const E = { kneeSub: $('kneeSub'), spd: $('spd'), spdSub: $('spdSub'), wkg: $('wkg'), wkgSub: $('wkgSub'), kcal: $('kcal'), kj: $('kj'),
  tag: $('tag'), tagVal: $('tagVal'), lead: $('lead'), line: $('leadLine'), dot: $('leadDot'), cap: $('cap'), out: $('saddleOut') };
export function range() {
  /* Kniebeugung am unteren Totpunkt; Richtbereich dynamisch 30–40° */
  const flex = 180 - legPose(Math.PI, sim.saddleH).angle, ok = flex >= 30 && flex <= 40;
  set(E.kneeSub, 'Beugung ' + flex.toFixed(0) + '° · ' + (ok ? 'passt' : flex > 40 ? 'zu tief' : 'zu hoch'));
  E.kneeSub.classList.toggle('off', !ok);
  set(E.out, de(sim.saddleH * 100, 1) + ' cm');
}

const r10 = x => Math.round(x / 10) * 10;
function writeStrip({ draft, total, cda, crr, wx, wy, rho, kv, power }) {
  const kj = power * 3.6;
  set(E.spd, de(ride.v * 3.6, 1));
  const vam = ride.v * Math.sin(Math.atan(eff.grade / 100)) * 3600;
  set(E.spdSub, eff.grade > 0 ? 'VAM ' + r10(vam) + ' m/h' : 'Entfaltung ' + de(ride.v / (cadNow() / 60), 1) + ' m');
  set(E.wkg, de(power / ride.mass, 2));
  const saved = Math.round(powerAt(ride.v, total, eff.grade, cda, crr, wx, wy, rho, kv) - power);
  set(E.wkgSub, draft !== 1 ? (saved >= 0 ? 'spart ' + saved : 'kostet ' + (-saved)) + ' W ggü. solo' : power + ' W bei ' + ride.mass + ' kg');
  set(E.kcal, r10(kj / GE_HI / 4.184) + '–' + r10(kj / GE_LO / 4.184)); set(E.kj, String(Math.round(kj)));
}

function writeSliders({ seg, paved }) {
  set($('pwVal'), ride.power + ' W'); set($('massVal'), ride.mass + ' kg'); set($('cadVal'), ride.cad + ' rpm');
  set($('wkgVal'), de(ride.power / ride.mass, 1) + ' W/kg'); set($('posVal'), ride.pos === 'drops' ? 'Unterlenker' : 'aufrecht');
  set($('surfVal'), SURF_NAMES[SURF_KEYS.indexOf(eff.surf)]);
  set($('gradeVal'), (eff.grade > 0 ? '+' : '') + de(eff.grade, 1) + ' %');
  $('grade').disabled = !!seg; $('surf').disabled = !!paved;
  $('grade').value = seg ? clamp(eff.grade, -5, 25) : ride.grade; $('surf').value = SURF_KEYS.indexOf(eff.surf);
  set($('windVal'), ride.wind ? ride.wind + ' km/h' : 'still');
  set($('dirVal'), DIRS[Math.round(ride.windDir / 45) % 8]); set($('windTagVal'), ride.wind + ' km/h');
  /* Reifendruck wirkt, wo es Messungen dazu gibt: glatter Boden und Kopfsteinpflaster */
  const press = eff.surf === 'glatt' || eff.surf === 'pflaster';
  $('bar').disabled = !press;
  set($('barVal'), press ? de(ride.bar, 1) + ' bar' : 'nicht belegt');
}

function writeCompany({ seg, draft }) {
  const V = VEH[ride.mode], lined = ride.mode === 'reihe', pel = ride.mode === 'peloton';
  set($('grpVal'), MODE_NAMES[MODES.indexOf(ride.mode)]);
  $('place').disabled = !(lined || pel);
  set($('placeVal'), lined ? ride.place + ' von 4' : pel ? PELO[ride.place - 1].name : '–');
  $('gap').disabled = !V;
  set($('gapVal'), V ? (measured(ride.gap) ? '' : '~') + de(ride.gap, ride.gap === 2.64 ? 2 : 1) + ' m' : '–');
  set($('gapTagVal'), V ? de(ride.gap, ride.gap === 2.64 ? 2 : 1) + ' m · ' + Math.round(draft * 100) + ' % Luftwiderstand' : '–');
  set($('segVal'), seg ? seg.name : 'freie Fahrt');
}

/* Strecke: Zeit bei gleichmäßiger Fahrt über die mittlere Steigung, daneben die Strava-Bestzeit als eigene Kacheln */
function writeSegment({ seg }) {
  $('segCell').hidden = $('komCell').hidden = !seg;
  if (!seg) return;
  const time = seg.km * 1000 / Math.max(ride.v, 0.05);
  set($('segT'), clock2(time));
  set($('segTSub'), de(seg.km, seg.km < 3 ? 2 : 1) + ' km · ' + (seg.up ?? seg.gain) + ' Hm · ' + de(seg.grade, 1) + ' %');
  if (seg.kom) {
    const diff = time - seg.kom[0];
    set($('komT'), clock2(seg.kom[0])); set($('komDiff'), (diff >= 0 ? '+' : '−') + clock2(Math.abs(diff)));
    set($('komSub'), (seg.kom[1] ? seg.kom[1] + ' · ' : '') + seg.kom[2]);
  } else { set($('komT'), '–'); set($('komDiff'), ''); set($('komSub'), 'nicht verifiziert'); }
}

/* Quellen, die für die aktuelle Einstellung gelten: Text kommt aus dem Quellenabschnitt am Seitenende */
let srcSig = '';
function writeSources({ seg }) {
  const V = VEH[ride.mode];
  const keys = ['martin', 'cda', eff.surf === 'glatt' ? 'glatt' : eff.surf === 'pflaster' ? 'pflaster' : 'rau'];
  if (eff.surf === 'pflaster') keys.push('glatt'); else if (eff.surf !== 'glatt') keys.push('druck');
  if (ride.wind > 0) keys.push('wind');
  if (ride.mode !== 'solo') keys.push(ride.mode);
  if (V) keys.push('air');
  if (seg && seg.alt) keys.push('rho');
  keys.push('ge', 'knie');
  const sig = keys.join() + '|' + ride.seg;
  if (sig !== srcSig) {
    srcSig = sig;
    let html = '';
    if (seg) { const dt = document.querySelectorAll('#segSrc > dt')[ride.seg - 1], dd = dt && dt.nextElementSibling; if (dd) html += '<dt>' + dt.innerHTML + '</dt><dd>' + dd.innerHTML + '</dd>'; }
    for (const k of keys) { const dt = document.querySelector('#modell dt[data-k="' + k + '"]'), dd = dt && dt.nextElementSibling; if (dd) html += '<dt>' + dt.innerHTML + '</dt><dd>' + dd.innerHTML + '</dd>'; }
    $('srcNow').innerHTML = html;
  }
}

function writeAssume({ draft, cda, crr, kv, rho }) {
  const kmh = ride.v * 3.6, pel = ride.mode === 'peloton';
  const warn = [];
  if (draft !== 1 && ride.wind > 0 && ride.windDir % 180 !== 0) warn.push('Windschatten ist nur für Wind von vorn oder hinten belegt');
  if (eff.surf === 'pflaster' && (kmh > 30 || kmh < 10 || ride.bar < 3.5 || ride.bar > 5.5)) warn.push('Pflaster nur für 10–30 km/h und 3,5–5,5 bar gemessen, außerhalb hochgerechnet');
  const note = pel ? ' · ' + PELO[ride.place - 1].note + ' · Tempo, das du mit dieser Leistung im Feld halten könntest' : '';
  set($('assume'), 'CdA ' + de(cda, 2) + ' m²' + (draft !== 1 ? ' × ' + de(draft, draft < 0.1 ? 3 : 2) + ' im Windschatten' : '') + ' · Crr ' + de(crr, 4)
    + (kv ? ' + ' + Math.round(kv * ride.v * ride.v) + ' W Vibration' : '') + ' · Rad 8 kg · Luft ' + de(rho, 3) + ' kg/m³ · Kette 97,7 %' + note + (warn.length ? ' · ' + warn.join(' · ') : ''));
  $('assume').classList.toggle('off', warn.length > 0);
}

export function perf() {
  const m = solve();
  writeStrip(m); writeSliders(m); writeCompany(m); writeSegment(m); writeSources(m); writeAssume(m);
}

const tmp = new THREE.Vector3();
export function hud() {
  set(E.tagVal, de(sim.kneeAngle, 1) + '°');
  let cap = '';
  if (intro.active) {
    const t = intro.t;
    if (t < 0.95) cap = 'Keypoints ' + clamp(Math.floor((t - 0.1) / 0.04) + 1, 0, 17) + '/17';
    else if (t < 1.9) cap = 'Skelett verbinden';
    else if (t < 3.0) cap = 'Rad zeichnen';
  }
  set(E.cap, cap);
  const show = !intro.active || intro.t > 2.5;
  /* the knee angle is read off a standing crank: shown once paused, and all along on the BikeFit stage */
  const knee = show && (!sim.playing || view.classList.contains('measuring'));
  E.tag.classList.toggle('on', knee); E.lead.classList.toggle('on', knee);
  const showWind = show && ride.wind > 0;
  $('windTag').classList.toggle('on', showWind);
  if (showWind) {
    tmp.copy(wind3).applyMatrix4(rig.matrixWorld).project(camera);
    const w = view.clientWidth, h = view.clientHeight, wt = $('windTag');
    const x = clamp((tmp.x * 0.5 + 0.5) * w - wt.offsetWidth / 2, 6, w - wt.offsetWidth - 6), y = clamp((-tmp.y * 0.5 + 0.5) * h - 34, 48, h - 56);
    wt.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  const showGap = show && !!VEH[ride.mode] && sim.vehIn > 0.5, gt = $('gapTag');
  gt.classList.toggle('on', showGap);
  if (showGap) {
    tmp.copy(gap3).applyMatrix4(rig.matrixWorld).project(camera);
    const w = view.clientWidth, h = view.clientHeight;
    const x = clamp((tmp.x * 0.5 + 0.5) * w - gt.offsetWidth / 2, 6, w - gt.offsetWidth - 6), y = clamp((-tmp.y * 0.5 + 0.5) * h + 10, 48, h - 30);
    gt.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  if (knee) {
    tmp.copy(knee3).applyMatrix4(rig.matrixWorld).project(camera);
    const w = view.clientWidth, h = view.clientHeight, x = (tmp.x * 0.5 + 0.5) * w, y = (-tmp.y * 0.5 + 0.5) * h;
    const tw = E.tag.offsetWidth, th = E.tag.offsetHeight, tx = clamp(x + 34, 6, w - tw - 6), ty = clamp(y - 36 - th, 48, h - th - 8);
    E.tag.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px)`;
    E.dot.setAttribute('cx', x); E.dot.setAttribute('cy', y);
    E.line.setAttribute('x1', x + 4); E.line.setAttribute('y1', y - 4); E.line.setAttribute('x2', tx); E.line.setAttribute('y2', ty + th);
  }
}
