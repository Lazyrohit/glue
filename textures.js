/* ============================================================
   textures.js — procedural, canvas-authored material maps.
   No external image assets; everything is generated at runtime.
   ============================================================ */
import * as THREE from 'three';

const DPR_CAP = 2;

function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function toTexture(canvas, { srgb = true, repeat = null } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.needsUpdate = true;
  return t;
}

function speckle(ctx, w, h, amount, tint = [255, 255, 255]) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (Math.random() > 0.62) continue;
    const n = (Math.random() - 0.5) * amount;
    d[i] = Math.max(0, Math.min(255, d[i] + n * (tint[0] / 255)));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n * (tint[1] / 255)));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n * (tint[2] / 255)));
  }
  ctx.putImageData(img, 0, 0);
}

function edgeVignette(ctx, w, h, strength = 0.5) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.15, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function tick(ctx, x, y, len, vertical = false) {
  ctx.beginPath();
  if (vertical) { ctx.moveTo(x, y); ctx.lineTo(x, y + len); }
  else { ctx.moveTo(x, y); ctx.lineTo(x + len, y); }
  ctx.stroke();
}

/* ---------- plaque faces ---------- */
export function compositeFace({ w = 1024, h = 720, clean = false, id = 'A' } = {}) {
  const c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = clean ? '#242f3b' : '#202936';
  x.fillRect(0, 0, w, h);

  // woven / brushed grain
  x.lineWidth = 1;
  for (let i = -h; i < w + h; i += 7) {
    x.strokeStyle = 'rgba(255,255,255,0.028)';
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i + h, h); x.stroke();
    x.strokeStyle = 'rgba(0,0,0,0.05)';
    x.beginPath(); x.moveTo(i + 3, 0); x.lineTo(i + 3 + h, h); x.stroke();
  }
  for (let k = 0; k < 340; k++) {
    const y = Math.random() * h;
    const len = 40 + Math.random() * 240;
    const sx = Math.random() * w;
    x.strokeStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '0,0,0'},${0.012 + Math.random() * 0.035})`;
    x.beginPath(); x.moveTo(sx, y); x.lineTo(Math.min(w, sx + len), y); x.stroke();
  }

  // copper inclusion flecks
  for (let k = 0; k < 90; k++) {
    x.fillStyle = `rgba(200,122,67,${0.05 + Math.random() * 0.12})`;
    x.beginPath();
    x.ellipse(Math.random() * w, Math.random() * h, 0.6 + Math.random() * 2.4, 0.5 + Math.random(), Math.random() * 3, 0, Math.PI * 2);
    x.fill();
  }

  speckle(x, w, h, 26, [200, 210, 225]);

  // technical silkscreen
  x.strokeStyle = 'rgba(200,122,67,0.55)';
  x.lineWidth = 2;
  x.strokeRect(26, 26, w - 52, h - 52);
  x.strokeStyle = 'rgba(232,238,245,0.18)';
  x.lineWidth = 1;
  const m = 40, L = 26;
  [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([px, py, sx, sy]) => {
    tick(x, px, py, L * sx); tick(x, px, py, L * sy, true);
  });

  x.fillStyle = '#d8e2ed';
  x.font = '600 24px ui-monospace, monospace';
  x.fillText(`SPECIMEN  RGL—108 / ${id}`, 52, 76);
  x.fillStyle = 'rgba(240,179,122,0.92)';
  x.font = '500 17px ui-monospace, monospace';
  x.fillText('REVERSIBLE SEAM  ·  FICTIONAL STUDY', 52, 104);

  // registration target top-right
  x.strokeStyle = 'rgba(216,226,237,0.5)';
  x.beginPath(); x.arc(w - 92, 80, 22, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.arc(w - 92, 80, 7, 0, Math.PI * 2); x.stroke();
  x.beginPath(); x.moveTo(w - 124, 80); x.lineTo(w - 60, 80); x.moveTo(w - 92, 48); x.lineTo(w - 92, 112); x.stroke();

  // scale bar bottom-left
  x.strokeStyle = 'rgba(216,226,237,0.65)';
  x.lineWidth = 1.5;
  x.beginPath(); x.moveTo(52, h - 66); x.lineTo(212, h - 66); x.stroke();
  for (let i = 0; i <= 8; i++) tick(x, 52 + i * 20, h - 72, i % 2 ? 6 : 12, true);
  x.fillStyle = 'rgba(216,226,237,0.7)';
  x.font = '500 15px ui-monospace, monospace';
  x.fillText('SCHEMATIC SCALE — NOT TO MEASURE', 52, h - 40);

  // batch block bottom-right
  x.fillStyle = 'rgba(200,122,67,0.8)';
  for (let r = 0; r < 3; r++) for (let col = 0; col < 14; col++) {
    if (Math.random() > 0.42) x.fillRect(w - 60 - col * 7, h - 48 - r * 7, 4, 4);
  }
  x.fillStyle = 'rgba(216,226,237,0.65)';
  x.font = '500 15px ui-monospace, monospace';
  x.fillText('LOT 23-108 · REV 01', w - 232, h - 40);

  edgeVignette(x, w, h, 0.34);
  return toTexture(c);
}

export function plaqueEdge() {
  const w = 1024, h = 128;
  const c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#1c2530';
  x.fillRect(0, 0, w, h);
  // laminated layers
  for (let y = 0; y < h; y++) {
    const band = Math.sin(y * 0.55) * 0.5 + 0.5;
    const a = 0.015 + band * 0.035;
    x.fillStyle = `rgba(255,255,255,${a})`;
    x.fillRect(0, y, w, 1);
    x.fillStyle = `rgba(0,0,0,${0.02 + (1 - band) * 0.055})`;
    x.fillRect(0, y + 1, w, 1);
  }
  x.fillStyle = 'rgba(200,122,67,0.28)';
  x.fillRect(0, h * 0.47, w, 2);
  x.fillStyle = 'rgba(240,179,122,0.12)';
  x.fillRect(0, h * 0.58, w, 1);
  speckle(x, w, h, 30, [190, 205, 220]);
  return toTexture(c, { repeat: [2, 1] });
}

/* ---------- adhesive film ---------- */
export function adhesiveFilm() {
  const w = 512, h = 512;
  const c = cv(w, h), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#9a542d');
  g.addColorStop(0.5, '#c87a43');
  g.addColorStop(1, '#7e4324');
  x.fillStyle = g; x.fillRect(0, 0, w, h);

  // micro-cell dot matrix
  for (let y = 8; y < h; y += 12) for (let i = 8; i < w; i += 12) {
    x.fillStyle = `rgba(60,26,10,${0.10 + Math.random() * 0.14})`;
    x.beginPath(); x.arc(i + (Math.random() - .5) * 2, y + (Math.random() - .5) * 2, 1.6, 0, Math.PI * 2); x.fill();
  }
  // hairline cohesive cracks
  x.lineWidth = 1;
  for (let k = 0; k < 7; k++) {
    x.strokeStyle = `rgba(48,18,6,${0.18 + Math.random() * 0.2})`;
    x.beginPath();
    let px = Math.random() * w, py = Math.random() * h;
    x.moveTo(px, py);
    for (let s = 0; s < 8; s++) { px += (Math.random() - .5) * 70; py += (Math.random() - .5) * 40; x.lineTo(px, py); }
    x.stroke();
  }
  speckle(x, w, h, 34, [255, 210, 160]);
  edgeVignette(x, w, h, 0.28);
  return toTexture(c);
}

export function adhesiveResidue() {
  const w = 1024, h = 720;
  const c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#202b36';
  x.fillRect(0, 0, w, h);
  // torn adhesive islands
  for (let k = 0; k < 190; k++) {
    const cx = Math.random() * w, cy = Math.random() * h;
    const r = 5 + Math.random() * 46;
    const grd = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    const hue = 18 + Math.random() * 16;
    grd.addColorStop(0, `hsla(${hue},55%,52%,${0.32 + Math.random() * 0.42})`);
    grd.addColorStop(0.7, `hsla(${hue},50%,38%,${0.16 + Math.random() * 0.2})`);
    grd.addColorStop(1, 'hsla(20,50%,30%,0)');
    x.fillStyle = grd;
    x.beginPath();
    const pts = 7 + (Math.random() * 5 | 0);
    for (let p = 0; p <= pts; p++) {
      const a = (p / pts) * Math.PI * 2;
      const rr = r * (0.55 + Math.random() * 0.65);
      const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr * 0.7;
      p ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.closePath(); x.fill();
  }
  // clean wiped corridor marks
  x.strokeStyle = 'rgba(190,210,225,0.10)';
  x.lineWidth = 9;
  for (let k = 0; k < 12; k++) {
    const y = Math.random() * h;
    x.beginPath(); x.moveTo(Math.random() * 200, y); x.lineTo(w - Math.random() * 200, y + (Math.random() - .5) * 20); x.stroke();
  }
  speckle(x, w, h, 26, [210, 220, 235]);
  x.fillStyle = 'rgba(230,238,246,0.55)';
  x.font = '600 18px ui-monospace, monospace';
  x.fillText('ADHESIVE TRANSFER / INSPECTION FACE', 44, h - 40);
  edgeVignette(x, w, h, 0.3);
  return toTexture(c);
}

/* ---------- lab surfaces ---------- */
export function benchSurface() {
  const w = 1024, h = 1024;
  const c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#141b24'; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 900; k++) {
    const y = Math.random() * h;
    x.strokeStyle = `rgba(255,255,255,${0.006 + Math.random() * 0.02})`;
    x.beginPath(); x.moveTo(0, y); x.lineTo(w, y + (Math.random() - .5) * 3); x.stroke();
  }
  speckle(x, w, h, 30, [180, 200, 220]);
  // engraved measurement grid
  x.lineWidth = 1;
  for (let i = 0; i <= w; i += 64) {
    x.strokeStyle = i % 256 === 0 ? 'rgba(200,122,67,0.14)' : 'rgba(180,205,225,0.05)';
    x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke();
    x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke();
  }
  // edge rulers
  x.strokeStyle = 'rgba(216,226,237,0.22)';
  for (let i = 0; i <= w; i += 32) {
    tick(x, i, 0, i % 128 === 0 ? 18 : 8, true);
    tick(x, i, h, -(i % 128 === 0 ? 18 : 8), true);
    tick(x, 0, i, i % 128 === 0 ? 18 : 8);
    tick(x, w, i, -(i % 128 === 0 ? 18 : 8));
  }
  // central registration ring
  x.strokeStyle = 'rgba(200,122,67,0.22)';
  x.beginPath(); x.arc(w / 2, h / 2, 150, 0, Math.PI * 2); x.stroke();
  x.setLineDash([4, 10]);
  x.beginPath(); x.arc(w / 2, h / 2, 168, 0, Math.PI * 2); x.stroke();
  x.setLineDash([]);
  return toTexture(c, { repeat: [3, 3] });
}

export function shadowAlpha() {
  const s = 512, c = cv(s, s), x = c.getContext('2d');
  const g = x.createRadialGradient(s / 2, s / 2, s * 0.06, s / 2, s / 2, s * 0.5);
  g.addColorStop(0, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.45, 'rgba(0,0,0,0.42)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, s, s);
  return toTexture(c);
}

export function backdrop() {
  const w = 1024, h = 1024;
  const c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#080d15'; x.fillRect(0, 0, w, h);
  const g = x.createRadialGradient(w * 0.5, h * 0.4, 40, w * 0.5, h * 0.5, w * 0.78);
  g.addColorStop(0, '#1c2838');
  g.addColorStop(0.42, '#111b28');
  g.addColorStop(1, '#05080d');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  speckle(x, w, h, 8, [150, 180, 210]);
  return toTexture(c);
}

export function environmentEquirect() {
  const w = 1024, h = 512;
  const c = cv(w, h), x = c.getContext('2d');
  x.fillStyle = '#0a1018'; x.fillRect(0, 0, w, h);
  const band = x.createLinearGradient(0, 0, 0, h);
  band.addColorStop(0, '#0d1420');
  band.addColorStop(0.48, '#1c2836');
  band.addColorStop(0.52, '#151d27');
  band.addColorStop(1, '#05080d');
  x.fillStyle = band; x.fillRect(0, 0, w, h);

  const softbox = (cx, cy, rw, rh, color, alpha) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rw, rh));
    g.addColorStop(0, `rgba(${color},${alpha})`);
    g.addColorStop(0.45, `rgba(${color},${alpha * 0.35})`);
    g.addColorStop(1, `rgba(${color},0)`);
    x.save(); x.translate(cx, cy); x.scale(rw / Math.max(rw, rh), rh / Math.max(rw, rh)); x.translate(-cx, -cy);
    x.fillStyle = g; x.fillRect(cx - rw * 2, cy - rh * 2, rw * 4, rh * 4); x.restore();
  };
  softbox(210, 120, 150, 90, '255,244,228', 0.95);
  softbox(700, 150, 190, 70, '196,220,255', 0.6);
  softbox(470, 300, 110, 60, '200,122,67', 0.5);
  softbox(930, 250, 90, 120, '255,236,214', 0.35);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

export { toTexture };
