/* ============================================================
   scene.js — renderer, cinematic lighting and laboratory set.
   ============================================================ */
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { DIM } from './constants.js';
import { benchSurface, shadowAlpha, backdrop, environmentEquirect, plaqueEdge } from './textures.js';

export function createStage(canvas) {
  const stage = canvas.parentElement;

  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: true, alpha: false, powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = backdrop();
  scene.fog = new THREE.Fog(0x0a1018, 20, 56);

  // PBR reflections from a procedural softbox environment
  const envSource = environmentEquirect();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(envSource);
  scene.environment = envRT.texture;
  envSource.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(37, 1, 0.08, 220);
  camera.position.set(6.4, 4.4, 8.6);

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 0.72, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.rotateSpeed = 0.72;
  controls.zoomSpeed = 0.8;
  controls.minDistance = 2.4;
  controls.maxDistance = 20;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.enablePan = false;
  controls.enabled = false;

  /* ---------- lighting ---------- */
  const hemi = new THREE.HemisphereLight(0xc7d9f2, 0x1a1109, 0.42);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffe0bd, 3.0);
  key.position.set(6, 9, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -9;
  key.shadow.camera.right = 9;
  key.shadow.camera.top = 9;
  key.shadow.camera.bottom = -9;
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 34;
  key.shadow.bias = -0.00035;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 3;
  scene.add(key);

  const fill = new THREE.DirectionalLight(0x9dbdf0, 1.15);
  fill.position.set(-7, 4.5, -2.5);
  scene.add(fill);

  const rim = new THREE.SpotLight(0xffb98a, 42, 32, Math.PI / 5, 0.75, 1.6);
  rim.position.set(-3.5, 6.5, -7.5);
  rim.target.position.set(0, 0.6, 0);
  scene.add(rim, rim.target);

  const seamGlow = new THREE.PointLight(0xff9a4d, 0, 5.5, 2.0);
  seamGlow.position.set(0, DIM.trayTop + DIM.plaqueT + DIM.filmT * 0.5, 0);
  scene.add(seamGlow);

  /* ---------- laboratory bench ---------- */
  const benchTex = benchSurface();
  const bench = new THREE.Mesh(
    new THREE.PlaneGeometry(70, 70),
    new THREE.MeshStandardMaterial({
      map: benchTex, color: 0xffffff, metalness: 0.16, roughness: 0.78,
      envMapIntensity: 0.35,
    })
  );
  bench.rotation.x = -Math.PI / 2;
  bench.receiveShadow = true;
  scene.add(bench);

  // sample plinth / holder — grouped so the comparison view can swap sets
  const setGroup = new THREE.Group();
  scene.add(setGroup);
  const edgeTex = plaqueEdge();
  const plinth = roundedSlab(DIM.trayW, DIM.trayD, 0.16, 0.12);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x1a2431, map: edgeTex, metalness: 0.62, roughness: 0.42, envMapIntensity: 0.85,
  });
  plinth.material = plinthMat;
  plinth.position.y = DIM.trayTop;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  setGroup.add(plinth);

  // (inlay reserved for future instrument detailing)

  // corner fasteners
  const screwGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.035, 20);
  const screwMat = new THREE.MeshStandardMaterial({ color: 0x536478, metalness: 0.85, roughness: 0.32, envMapIntensity: 1 });
  const slotGeo = new THREE.BoxGeometry(0.11, 0.012, 0.018);
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x11161e, metalness: 0.4, roughness: 0.6 });
  const sx = DIM.trayW / 2 - 0.32, sz = DIM.trayD / 2 - 0.32;
  [[-sx, -sz], [sx, -sz], [-sx, sz], [sx, sz]].forEach(([px, pz], i) => {
    const s = new THREE.Mesh(screwGeo, screwMat);
    s.position.set(px, DIM.trayTop + 0.012, pz);
    s.castShadow = true;
    setGroup.add(s);
    const slot = new THREE.Mesh(slotGeo, slotMat);
    slot.position.set(px, DIM.trayTop + 0.032, pz);
    slot.rotation.y = i * 0.6;
    setGroup.add(slot);
  });

  // soft contact shadow beneath the plinth
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(DIM.trayW * 1.5, DIM.trayD * 1.5),
    new THREE.MeshBasicMaterial({
      map: shadowAlpha(), transparent: true, opacity: 0.62,
      depthWrite: false, color: 0x000000,
    })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.006;
  setGroup.add(contact);

  function resize() {
    const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();

  function setSeamGlow(level) {
    seamGlow.intensity = level <= 0 ? 0 : 0.6 + level * 4.8;
  }

  function update(t) {
    if (seamGlow.intensity > 0) {
      seamGlow.intensity *= 0.985 + Math.sin(t * 2.4) * 0.008;
    }
  }

  return { renderer, scene, camera, controls, resize, setSeamGlow, update, stage, setGroup };
}

/* Rounded, bevelled slab extruded then laid flat (thickness on Y). */
export function roundedSlab(w, d, thickness, radius = 0.1, bev = 0.018) {
  const shape = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + w - radius, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + radius);
  shape.lineTo(x + w, y + d - radius);
  shape.quadraticCurveTo(x + w, y + d, x + w - radius, y + d);
  shape.lineTo(x + radius, y + d);
  shape.quadraticCurveTo(x, y + d, x, y + d - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness, bevelEnabled: true, bevelThickness: bev,
    bevelSize: bev, bevelSegments: 2, curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  // Normalise so the top face sits at y = 0 and thickness extends downward.
  geo.translate(0, -geo.boundingBox.max.y, 0);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo);
}
