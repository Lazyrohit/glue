/* ============================================================
   camera.js — scripted cinematic camera choreography. Every move
   is a pure interpolation; no pre-rendered footage is involved.
   ============================================================ */
import * as THREE from 'three';

export const EASE = {
  linear: k => k,
  inOut: k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  out: k => 1 - Math.pow(1 - k, 3),
  in: k => k * k * k,
  smooth: k => k * k * (3 - 2 * k),
};

const V = a => new THREE.Vector3(a[0], a[1], a[2]);
const clamp = v => Math.max(0, Math.min(1, v));

export function makeMoves(camera, controls) {
  function move(posA, tgtA, posB, tgtB, dur, opts = {}) {
    const aP = V(posA), bP = V(posB), aT = V(tgtA), bT = V(tgtB);
    return {
      dur,
      ease: opts.ease || EASE.inOut,
      onStart: opts.onStart,
      onEnd: opts.onEnd,
      apply(e) {
        camera.position.lerpVectors(aP, bP, e);
        controls.target.lerpVectors(aT, bT, e);
        camera.lookAt(controls.target);
      },
    };
  }
  function hold(dur, opts = {}) {
    return { dur, ease: EASE.linear, onStart: opts.onStart, onEnd: opts.onEnd, apply() {} };
  }
  function custom(dur, fn, opts = {}) {
    return { dur, ease: opts.ease || EASE.linear, onStart: opts.onStart, onEnd: opts.onEnd, apply: fn };
  }
  return { move, hold, custom };
}

export class Choreographer {
  constructor(camera, controls) {
    this.camera = camera;
    this.controls = controls;
    this.steps = [];
    this.index = 0;
    this.t = 0;
    this.active = false;
    this.onDone = null;
    this.onProgress = null;
    this.total = 0;
    this.elapsed = 0;
  }

  play(steps, opts = {}) {
    this.cancel();
    this.steps = steps.filter(Boolean);
    this.total = this.steps.reduce((s, x) => s + x.dur, 0) || 1;
    this.elapsed = 0;
    this.index = 0;
    this.active = this.steps.length > 0;
    this.onDone = opts.onDone || null;
    this.onProgress = opts.onProgress || null;
    this.startedAt = performance.now() / 1000;
    this.controls.enabled = false;
    if (this.active) this.steps[0].onStart?.();
  }

  cancel() {
    this.active = false;
    this.steps = [];
    this.onDone = null;
    this.onProgress = null;
  }

  finish() {
    this.active = false;
    this.controls.enabled = true;
    const cb = this.onDone;
    this.onDone = null;
    this.onProgress = null;
    cb?.();
  }

  /* nowSec is absolute wall-clock time in seconds — independent of frame rate. */
  update(nowSec) {
    if (!this.active) return;
    let t = nowSec - this.startedAt;
    // Advance across any steps fully elapsed since the previous frame.
    while (this.active && t >= this.steps[this.index].dur) {
      const done = this.steps[this.index];
      done.apply(1, 1);
      done.onEnd?.();
      t -= done.dur;
      this.index++;
      if (this.index >= this.steps.length) { this.finish(); return; }
      this.startedAt = nowSec - t;
      this.steps[this.index].onStart?.();
    }
    if (!this.active) return;
    const s = this.steps[this.index];
    const k = clamp(t / s.dur);
    s.apply((s.ease || EASE.inOut)(k), k);
    this.elapsed = this.steps.slice(0, this.index).reduce((sum, x) => sum + x.dur, 0) + t;
    this.onProgress?.(clamp(this.elapsed / this.total));
  }
}
