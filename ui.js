/* ============================================================
   ui.js — DOM controls, state readouts and document generation.
   ============================================================ */
import { PRESETS, STATE_COPY } from './constants.js';

const $ = id => document.getElementById(id);

export function createUI(handlers) {
  const el = {
    presets: Array.from(document.querySelectorAll('.preset')),
    presetNote: $('presetNote'),
    stateLed: $('stateLed'),
    stateName: $('stateName'),
    stateSub: $('stateSub'),
    meterFill: $('meterFill'),
    bondVal: $('bondVal'),
    sepVal: $('sepVal'),
    btnSeparate: $('btnSeparate'),
    btnInspect: $('btnInspect'),
    btnCompare: $('btnCompare'),
    btnProcedure: $('btnProcedure'),
    btnReset: $('btnReset'),
    feedback: $('feedback'),
    caption: $('caption'),
    skipIntro: $('skipIntro'),
    introProgress: $('introProgress'),
    introBar: $('introBar'),
    compareLabels: $('compareLabels'),
    menuBtn: $('menuBtn'),
    drawer: $('drawer'),
    drawerClose: $('drawerClose'),
    collapseBtn: $('collapseBtn'),
    scrim: $('scrim'),
    sheet: $('sheet'),
    sheetKicker: $('sheetKicker'),
    sheetTitle: $('sheetTitle'),
    sheetBody: $('sheetBody'),
    sheetFoot: $('sheetFoot'),
    sheetClose: $('sheetClose'),
    orbitHint: $('orbitHint'),
  };

  /* ---------- control binding ---------- */
  el.presets.forEach(btn => {
    btn.addEventListener('click', () => handlers.onPreset(Number(btn.dataset.preset)));
  });
  el.btnSeparate.addEventListener('click', () => handlers.onSeparate());
  el.btnInspect.addEventListener('click', () => handlers.onInspect());
  el.btnCompare.addEventListener('click', () => handlers.onCompare());
  el.btnProcedure.addEventListener('click', () => handlers.onProcedure());
  el.btnReset.addEventListener('click', () => handlers.onReset());
  el.skipIntro.addEventListener('click', () => handlers.onSkipIntro());

  function setMenu(open) {
    el.drawer.classList.toggle('is-open', open);
    el.drawer.setAttribute('aria-hidden', String(!open));
    el.menuBtn.setAttribute('aria-expanded', String(open));
  }
  el.menuBtn.addEventListener('click', () => setMenu(!el.drawer.classList.contains('is-open')));
  el.drawerClose.addEventListener('click', () => setMenu(false));
  document.querySelectorAll('[data-goto]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      setMenu(false);
      handlers.onGoto(a.dataset.goto);
    });
  });

  el.collapseBtn.addEventListener('click', () => {
    const collapsed = document.body.classList.toggle('console-collapsed');
    el.collapseBtn.setAttribute('aria-expanded', String(!collapsed));
    el.collapseBtn.setAttribute('aria-label', collapsed ? 'Expand controls' : 'Collapse controls');
    window.dispatchEvent(new Event('resize'));
  });

  el.scrim.addEventListener('click', closeSheet);
  el.sheetClose.addEventListener('click', closeSheet);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (el.sheet.classList.contains('is-open')) closeSheet();
      else if (el.drawer.classList.contains('is-open')) setMenu(false);
    }
  });

  /* ---------- readouts ---------- */
  let currentPreset = 0;

  function setPreset(i) {
    currentPreset = i;
    el.presets.forEach((b, n) => {
      const on = n === i;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-checked', String(on));
    });
    el.presetNote.textContent = PRESETS[i].note;
  }

  function setState(stateIndex, separated) {
    document.body.dataset.state = String(stateIndex);
    const copy = STATE_COPY[stateIndex];
    el.stateName.textContent = separated ? 'BOND RELEASED' : copy.name;
    el.stateSub.textContent = separated
      ? 'Plates parted · interface exposed'
      : copy.sub;
    el.meterFill.style.width = separated ? '100%' : copy.level;
    el.bondVal.textContent = separated ? 'OPEN' : 'CLOSED';
    el.bondVal.classList.toggle('open', separated);
  }

  function setSeparation(p, percent) {
    el.sepVal.textContent = `${percent}%`;
  }

  function setButtons({ canSeparate, canCompare }) {
    el.btnSeparate.setAttribute('aria-disabled', String(!canSeparate));
    el.btnSeparate.classList.toggle('is-ready', canSeparate);
    el.btnCompare.setAttribute('aria-disabled', String(!canCompare));
  }

  function feedback(msg, kind = '') {
    el.feedback.textContent = msg;
    el.feedback.className = `feedback${kind ? ' ' + kind : ''}`;
  }

  function showCaption(number, title, sub, hold = 0) {
    el.caption.innerHTML =
      `<span class="cap-no">${number}</span><strong>${title}</strong>` +
      (sub ? `<small>${sub}</small>` : '');
    el.caption.classList.add('show');
    if (hold > 0) {
      clearTimeout(showCaption._t);
      showCaption._t = setTimeout(() => el.caption.classList.remove('show'), hold);
    }
  }
  function hideCaption() {
    clearTimeout(showCaption._t);
    el.caption.classList.remove('show');
  }

  function setIntro(active, progress) {
    el.skipIntro.hidden = !active;
    el.introProgress.hidden = !active;
    if (active) el.introBar.style.width = `${Math.round(progress * 100)}%`;
  }

  function setCompareLabels(show) { el.compareLabels.hidden = !show; }
  function setOrbitHint(show) { el.orbitHint.style.opacity = show ? '1' : '0'; }

  /* ---------- sheet ---------- */
  function openSheet({ kicker, title, body, foot }) {
    el.sheetKicker.textContent = kicker;
    el.sheetTitle.textContent = title;
    el.sheetBody.innerHTML = body;
    el.sheetFoot.innerHTML = foot || `<button class="btn" id="sheetDone">Close</button>`;
    el.scrim.hidden = false;
    el.sheet.hidden = false;
    requestAnimationFrame(() => {
      el.scrim.classList.add('show');
      el.sheet.classList.add('is-open');
      el.sheetClose.focus();
    });
    const done = $('sheetDone');
    if (done) done.addEventListener('click', closeSheet);
    const print = $('sheetPrint');
    if (print) print.addEventListener('click', () => window.print());
  }
  function closeSheet() {
    el.scrim.classList.remove('show');
    el.sheet.classList.remove('is-open');
    setTimeout(() => { el.sheet.hidden = true; el.scrim.hidden = true; }, 380);
  }
  function sheetOpen() { return el.sheet.classList.contains('is-open'); }

  return {
    setPreset, setState, setSeparation, setButtons, feedback,
    showCaption, hideCaption, setIntro, setCompareLabels, setOrbitHint,
    openSheet, closeSheet, sheetOpen, setMenu,
    get preset() { return currentPreset; },
  };
}

/* ---------- generated documents ---------- */
export function buildProcedure(ctx) {
  const p = PRESETS[ctx.presetIndex];
  const done = ctx.separated;
  const flag = ok => `<span class="flag ${ok ? 'done' : 'wait'}">${ok ? 'Complete' : 'Pending'}</span>`;
  const stamp = new Date().toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const steps = [
    ['Document original state',
      `Record specimen RGL-108, plates A and B, with a continuous${done ? ' (archived) ' : ' '}reversible seam. Note that all thermal values in this study are fictional indices.`, true],
    ['Set the fictional heat preset',
      `Select preset ${p.id} — ${p.name} (${p.index} idx). Observe the adhesive film's visual response at the interface.`, true],
    ['Verify the release state',
      `Confirm the readout reads RELEASE READY before applying any load. A low preset keeps the bond closed.`, ctx.stateIndex === 2 || done],
    ['Apply a controlled lift',
      `Lift the upper plate along the guided path. The film necks down and tears cohesively, transferring residue to the base plate.`, done],
    ['Inspect the exposed interface',
      `Examine both faces: the base retains the adhesive film and the upper plate shows a transfer pattern. Record the visual condition.`, done],
    ['Route parts for refurbishment',
      `Send plates A and B to the refurbishment stream as separate components. Retain the film-covered base for inspection.`, done],
    ['Reassembly note',
      `Rebonding requires a fresh reversible seam and is outside this simulation. Reset returns the specimen to its bonded baseline.`, false],
  ];
  const status = done ? '<dd class="ok">COMPLETE</dd>' : '<dd class="pending">PENDING</dd>';
  const release = done ? 'RELEASED' : STATE_COPY[ctx.stateIndex].name;
  const body = `
    <div class="doc-meta">
      <div><dt>Document</dt><dd class="hl">RGL-108 / PROC-01</dd></div>
      <div><dt>Status</dt>${status}</div>
      <div><dt>Preset</dt><dd>${p.id} · ${p.name} · ${p.index} idx</dd></div>
      <div><dt>Release state</dt><dd>${release}</dd></div>
      <div><dt>Generated</dt><dd>${stamp}</dd></div>
    </div>
    ${steps.map(([h, text, ok], i) => `
      <div class="proc-step">
        <span class="sn">${String(i + 1).padStart(2, '0')}</span>
        <div><h4>${h}${flag(ok)}</h4><p>${text}</p></div>
      </div>`).join('')}
    <div class="disclaimer-box">
      <strong>Educational simulation.</strong> The thermal presets and index values are fictional and do not represent tested
      adhesive properties, temperatures, dwell times or peel strengths. The procedure is an illustrative before/after
      refurbishment sequence only.
    </div>`;
  const foot = `<button class="btn" id="sheetPrint">Print / Save PDF</button><button class="btn btn-primary" id="sheetDone">Close</button>`;
  return { kicker: 'GENERATED DOCUMENT / RGL-108', title: 'Before / after refurbishment procedure', body, foot };
}

export function buildMethod() {
  const body = `
    <p class="method-p"><strong>What this demonstrates.</strong> Two sample plaques are bonded by a simulated detachable
    adhesive seam. The fictional heat preset drives a visual state at that interface; the upper plate can only be lifted
    once the release state is reached.</p>
    <p class="method-p"><strong>Controls.</strong> Choose <code>T-01</code> (ambient, locked), <code>T-02</code>
    (softening appearance, still locked) or <code>T-03</code> (release ready). Only <code>T-03</code> permits separation.
    Drag the specimen to orbit, scroll to zoom, and use <code>Inspect interface</code> for a macro view.</p>
    <p class="method-p"><strong>Irreversibility.</strong> Returning the dial to a low preset after separation never silently
    rebonds the plates. Only <code>Reset specimen</code> restores the bonded baseline.</p>
    <p class="method-p"><strong>Honesty note.</strong> This is an educational simulation. The indices are fictional and
    are not measurements of any real adhesive, temperature response, or repair rating.</p>`;
  return { kicker: 'METHOD / D23-108', title: 'Method &amp; disclaimer', body, foot: `<button class="btn btn-primary" id="sheetDone">Close</button>` };
}
