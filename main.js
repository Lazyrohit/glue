/* ============================================================
   main.js — Reversible Glue Lab application state machine.
   ============================================================ */
import * as THREE from 'three';
import { createStage, roundedSlab } from './scene.js';
import { createSample } from './sample.js';
import { Choreographer, makeMoves, EASE } from './camera.js';
import { createUI, buildProcedure, buildMethod } from './ui.js';
import { DIM, PRESETS } from './constants.js';

const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('gl');
const stage = createStage(canvas);
const { scene, camera, controls, renderer } = stage;

const sample = createSample();
scene.add(sample.group);

const choreo = new Choreographer(camera, controls);
const moves = makeMoves(camera, controls);

const POSE = {
  overview: { pos: [6.4, 4.4, 8.6], tgt: [0, 0.72, 0] },
  inspectBonded: { pos: [1.9, 1.02, 2.5], tgt: [0, 0.56, 0] },
  inspectOpen: { pos: [3.7, 1.85, 3.7], tgt: [0, 1.72, 0] },
  compare: { pos: [0, 3.1, 10.8], tgt: [0, 0.9, 0] },
};

const state = {
  preset: 0,
  releaseState: 0,
  separated: false,
  sepProgress: 0,
  intro: true,
  sepAnim: false,
  mode: 'intro',
};

let compareUnits = null;

/* ------------------------------------------------------------
   UI wiring
   ------------------------------------------------------------ */
const ui = createUI({
  onPreset: changePreset,
  onSeparate: startSeparation,
  onInspect: toggleInspect,
  onCompare: toggleCompare,
  onProcedure: openProcedure,
  onReset: resetSpecimen,
  onSkipIntro: skipIntro,
  onGoto: goto,
});

ui.setPreset(0);
ui.setState(0, false);
ui.setSeparation(0, 0);
ui.setButtons({ canSeparate: false, canCompare: false });

/* ------------------------------------------------------------
   helpers
   ------------------------------------------------------------ */
const V = a => new THREE.Vector3(a[0], a[1], a[2]);

function goCamera(pos, tgt, dur, onDone, onStart) {
  choreo.play(
    [moves.move(camera.position.toArray(), controls.target.toArray(), pos, tgt, dur, { onStart })],
    { onDone }
  );
}

function applySeparation(p) {
  state.sepProgress = p;
  sample.setSeparation(p);
  ui.setSeparation(p, Math.round(p * 100));
}

function refreshButtons() {
  ui.setButtons({
    canSeparate: state.releaseState === 2 && !state.separated && !state.sepAnim && !state.intro,
    canCompare: state.separated && !state.sepAnim,
  });
}

function busy(msg = 'Sequence in progress — please wait.') {
  ui.feedback(msg, 'warn');
}

/* ------------------------------------------------------------
   intro choreography
   ------------------------------------------------------------ */
function introSteps() {
  const caption = (no, title, sub) => () => ui.showCaption(no, title, sub);
  return [
    moves.move([-1.45, 0.605, 1.95], [-1.45, 0.552, 0], [1.55, 0.625, 1.95], [1.55, 0.552, 0], 2.4,
      { onStart: caption('01 / MACRO STUDY', 'Bonded interface', 'Travelling along the continuous reversible seam') }),
    moves.move([1.55, 0.625, 1.95], [1.55, 0.552, 0], [5.6, 2.3, 6.4], [0, 0.6, 0], 2.2,
      { onStart: caption('03 / SPECIMEN RGL-108', 'Two bonded plaques', 'Fictional materials study · D23-108') }),
    moves.move([5.6, 2.3, 6.4], [0, 0.6, 0], [-5.6, 3.4, 5.2], [0, 0.68, 0], 2.5,
      { onStart: caption('04 / CONSTRUCTION', 'Plate thickness', 'Layered edges reveal plate, film and plate') }),
    moves.move([-5.6, 3.4, 5.2], [0, 0.68, 0], POSE.overview.pos, POSE.overview.tgt, 1.7,
      { onStart: caption('05 / CONTROL DESK', 'Specimen ready', 'Choose a fictional heat preset to begin') }),
  ];
}

function finishIntro() {
  if (!state.intro) return;
  state.intro = false;
  state.mode = 'overview';
  ui.setIntro(false);
  ui.setOrbitHint(true);
  ui.feedback('Specimen bonded. Select a heat preset to explore the release state.');
  refreshButtons();
  setTimeout(() => { if (!state.intro && state.mode === 'overview') ui.hideCaption(); }, 3400);
}

function skipIntro() {
  choreo.cancel();
  camera.position.set(...POSE.overview.pos);
  controls.target.set(...POSE.overview.tgt);
  camera.lookAt(controls.target);
  controls.enabled = true;
  finishIntro();
}

function startIntro() {
  if (RM) { skipIntro(); return; }
  ui.setIntro(true, 0);
  choreo.play(introSteps(), {
    onProgress: p => ui.setIntro(true, p),
    onDone: finishIntro,
  });
}

/* ------------------------------------------------------------
   user actions
   ------------------------------------------------------------ */
function changePreset(i) {
  if (i === state.preset && !state.separated) {
    ui.feedback(PRESETS[i].note);
    return;
  }
  if (state.mode === 'compare') exitCompare(false);
  state.preset = i;
  state.releaseState = PRESETS[i].state;
  ui.setPreset(i);
  sample.setPresetState(state.releaseState);
  stage.setSeamGlow(sample.heat);
  ui.setState(state.releaseState, state.separated);
  refreshButtons();

  if (state.separated) {
    ui.feedback('State recorded. Plates stay separated — lowering the dial never rebonds them; use Reset.', 'ok');
  } else if (state.releaseState === 2) {
    ui.feedback('Release state READY. You may now initiate a controlled separation.', 'ok');
  } else if (state.releaseState === 1) {
    ui.feedback('Interface softening visually. The bond is still locked.', 'warn');
  } else {
    ui.feedback('Ambient preset. Bond locked — select T-03 Release to authorize lift.');
  }
}

function sepCameraStep(posA, tgtA, posB, tgtB, dur, pA, pB, onStart) {
  const aP = V(posA), bP = V(posB), aT = V(tgtA), bT = V(tgtB);
  return moves.custom(dur, (e) => {
    camera.position.lerpVectors(aP, bP, e);
    controls.target.lerpVectors(aT, bT, e);
    camera.lookAt(controls.target);
    applySeparation(pA + (pB - pA) * e);
  }, { ease: EASE.inOut, onStart });
}

function startSeparation() {
  if (state.intro) return busy('Camera study in progress — skip it to interact.');
  if (state.sepAnim) return busy();
  if (state.mode === 'compare') exitCompare(false);
  if (state.separated) return busy('Plates are already separated. Reset to restore the bonded baseline.');
  if (state.releaseState !== 2) {
    ui.feedback('Bond locked — select T-03 (Release) before applying any load.', 'err');
    return;
  }

  state.sepAnim = true;
  state.mode = 'separating';
  ui.setOrbitHint(false);
  ui.hideCaption();
  refreshButtons();

  const fromP = camera.position.toArray();
  const fromT = controls.target.toArray();

  if (RM) {
    applySeparation(1);
    camera.position.set(...POSE.inspectOpen.pos);
    controls.target.set(...POSE.inspectOpen.tgt);
    camera.lookAt(controls.target);
    finalizeSeparation();
    return;
  }

  const steps = [
    sepCameraStep(fromP, fromT, [3.5, 1.55, 3.3], [0, 0.62, 0], 1.15, 0, 0.24,
      () => ui.showCaption('01 / INTERFACE RESPONSE', 'Film responding', 'Fictional preset T-03 · visual state only')),
    sepCameraStep([3.5, 1.55, 3.3], [0, 0.62, 0], [2.55, 2.45, 3.7], [0, 1.2, 0], 2.45, 0.24, 0.88,
      () => ui.showCaption('02 / CONTROLLED LIFT', 'Seam opening', 'Film necks down · upper plate guided upward')),
    sepCameraStep([2.55, 2.45, 3.7], [0, 1.2, 0], POSE.inspectOpen.pos, POSE.inspectOpen.tgt, 1.35, 0.88, 1,
      () => ui.showCaption('03 / EXPOSED INTERFACE', 'Clean base, transferred film', 'Inspect both faces · comparison unlocked')),
  ];

  choreo.play(steps, { onDone: finalizeSeparation });
}

function finalizeSeparation() {
  state.separated = true;
  state.sepProgress = 1;
  state.sepAnim = false;
  state.mode = 'inspect';
  applySeparation(1);
  stage.setSeamGlow(0);
  ui.setState(state.releaseState, true);
  ui.setOrbitHint(true);
  refreshButtons();
  ui.feedback('Release complete. Upper plate lifted and interface exposed — compare or generate the procedure.', 'ok');
  ui.showCaption('RELEASE COMPLETE', 'Controlled separation verified', '', 3400);
}

function toggleInspect() {
  if (state.intro) return busy('Camera study in progress — skip it to interact.');
  if (state.sepAnim) return busy();
  if (state.mode === 'compare') exitCompare(false);
  if (state.mode === 'inspect') {
    state.mode = 'overview';
    ui.hideCaption();
    goCamera(POSE.overview.pos, POSE.overview.tgt, 1.1,
      () => ui.feedback('Overview view. Drag to orbit the specimen.'));
    return;
  }
  state.mode = 'inspect';
  const p = state.separated ? POSE.inspectOpen : POSE.inspectBonded;
  goCamera(p.pos, p.tgt, 1.1, () => {
    ui.showCaption(state.separated ? 'INTERFACE / OPEN' : 'SEAM / BONDED',
      state.separated ? 'Exposed adhesive interface' : 'Adhesive film at the seam',
      state.separated ? 'Film transfer on the base plate' : 'Copper film remains continuous', 3600);
  });
}

/* ---------- before / after comparison ---------- */
function buildCompareUnits() {
  const before = createSample();
  const after = createSample();
  before.setPresetState(0);
  before.setSeparation(0);
  after.setPresetState(2);
  after.setSeparation(1);

  const makeUnit = (s, x) => {
    const unit = new THREE.Group();
    const plinth = roundedSlab(DIM.trayW, DIM.trayD, 0.16, 0.12);
    plinth.material = new THREE.MeshStandardMaterial({
      color: 0x1a2431, metalness: 0.6, roughness: 0.42, envMapIntensity: 0.8,
    });
    plinth.position.y = DIM.trayTop;
    plinth.receiveShadow = true;
    unit.add(plinth, s.group);
    unit.position.x = x;
    unit.scale.setScalar(0.82);
    return unit;
  };
  const units = [makeUnit(before, -3.15), makeUnit(after, 3.15)];
  units.forEach(u => { u.visible = false; scene.add(u); });
  return units;
}

function enterCompare() {
  if (!compareUnits) compareUnits = buildCompareUnits();
  compareUnits.forEach(u => { u.visible = true; });
  sample.group.visible = false;
  stage.setGroup.visible = false;
  ui.setCompareLabels(true);
  ui.setOrbitHint(false);
  state.mode = 'compare';
  goCamera(POSE.compare.pos, POSE.compare.tgt, 1.3, () => {
    ui.feedback('Comparison: bonded baseline (left) vs released interface (right).', 'ok');
  }, () => ui.showCaption('BEFORE / AFTER', 'Refurbishment comparison', 'Original bond beside the released specimen'));
  refreshButtons();
}

function exitCompare(returnCamera = true) {
  if (state.mode !== 'compare') return;
  compareUnits?.forEach(u => { u.visible = false; });
  sample.group.visible = true;
  stage.setGroup.visible = true;
  ui.setCompareLabels(false);
  ui.setOrbitHint(true);
  state.mode = state.separated ? 'inspect' : 'overview';
  if (returnCamera) {
    const p = state.separated ? POSE.inspectOpen : POSE.overview;
    goCamera(p.pos, p.tgt, 1.1);
  }
}

function toggleCompare() {
  if (state.intro) return busy('Camera study in progress — skip it to interact.');
  if (state.sepAnim) return busy();
  if (state.mode === 'compare') { exitCompare(); return; }
  if (!state.separated) {
    ui.feedback('Comparison unlocks after a controlled separation.', 'warn');
    return;
  }
  enterCompare();
}

function openProcedure() {
  const doc = buildProcedure({
    presetIndex: state.preset,
    stateIndex: state.releaseState,
    separated: state.separated,
  });
  ui.openSheet(doc);
}

function goto(dest) {
  if (dest === 'preset-0') { changePreset(0); return; }
  if (dest === 'preset-1') { changePreset(1); return; }
  if (dest === 'preset-2') { changePreset(2); return; }
  if (dest === 'separate') { startSeparation(); return; }
  if (dest === 'inspect') { toggleInspect(); return; }
  if (dest === 'compare') { toggleCompare(); return; }
  if (dest === 'procedure') { openProcedure(); return; }
  if (dest === 'method') { ui.openSheet(buildMethod()); return; }
  if (dest === 'reset') { resetSpecimen(); return; }
  if (dest === 'overview') {
    if (state.mode === 'compare') exitCompare();
    else if (state.mode === 'inspect') toggleInspect();
  }
}

function resetSpecimen() {
  if (state.intro) return skipIntro();
  if (state.sepAnim) return busy();
  if (state.mode === 'compare') exitCompare(false);
  if (ui.sheetOpen()) ui.closeSheet();

  const finish = () => {
    state.separated = false;
    state.sepProgress = 0;
    state.preset = 0;
    state.releaseState = 0;
    state.sepAnim = false;
    state.mode = 'overview';
    sample.setPresetState(0);
    sample.setSeparation(0);
    stage.setSeamGlow(0);
    ui.setPreset(0);
    ui.setState(0, false);
    ui.setSeparation(0, 0);
    ui.setOrbitHint(true);
    refreshButtons();
    ui.feedback('Specimen reset to the bonded baseline.', 'ok');
    ui.showCaption('BONDED BASELINE', 'Specimen restored', '', 2800);
  };

  if (RM || (state.sepProgress === 0 && !state.separated)) {
    choreo.cancel();
    camera.position.set(...POSE.overview.pos);
    controls.target.set(...POSE.overview.tgt);
    camera.lookAt(controls.target);
    controls.enabled = true;
    finish();
    return;
  }

  state.sepAnim = true;
  refreshButtons();
  const fromP = camera.position.toArray();
  const fromT = controls.target.toArray();
  const aP = V(fromP), bP = V(POSE.overview.pos), aT = V(fromT), bT = V(POSE.overview.tgt);
  const start = state.sepProgress;
  choreo.play([
    moves.custom(1.35, (e) => {
      camera.position.lerpVectors(aP, bP, e);
      controls.target.lerpVectors(aT, bT, e);
      camera.lookAt(controls.target);
      applySeparation(start * (1 - e));
      stage.setSeamGlow(0.12 * (1 - e));
    }, {
      ease: EASE.inOut,
      onStart: () => ui.showCaption('RESET / REBOND BASELINE', 'Restoring bonded specimen', ''),
    }),
  ], { onDone: finish });
}

/* ------------------------------------------------------------
   render loop + resize
   ------------------------------------------------------------ */
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  last = now;
  controls.update();
  choreo.update(now / 1000);
  stage.update(now / 1000);
  renderer.render(scene, camera);
}
requestAnimationFrame(tick);

window.addEventListener('resize', () => stage.resize());
if (window.ResizeObserver) {
  new ResizeObserver(() => stage.resize()).observe(stage.stage);
}

startIntro();
