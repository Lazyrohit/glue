/* ============================================================
   sample.js — the two bonded plaques, the adhesive interface and
   every state-driven visual change at that interface.
   ============================================================ */
import * as THREE from 'three';
import { DIM, COLORS } from './constants.js';
import { roundedSlab } from './scene.js';
import { compositeFace, plaqueEdge, adhesiveFilm, adhesiveResidue } from './textures.js';

let TEX = null;
function sharedTextures() {
  if (!TEX) {
    TEX = {
      faceA: compositeFace({ id: 'A' }),
      faceB: compositeFace({ id: 'B', clean: true }),
      edge: plaqueEdge(),
      film: adhesiveFilm(),
      residue: adhesiveResidue(),
    };
  }
  return TEX;
}

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export function createSample() {
  const t = sharedTextures();
  const group = new THREE.Group();
  group.name = 'RGL-108 specimen';

  const lowerTop = DIM.trayTop + DIM.plaqueT;
  const filmTop = lowerTop + DIM.filmT;
  const filmCenter = lowerTop + DIM.filmT / 2;
  const upperBottom = filmTop;
  const upperTop = upperBottom + DIM.plaqueT;

  /* ---------- plaque bodies ---------- */
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x28323f, metalness: 0.2, roughness: 0.72, envMapIntensity: 0.55,
  });
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, map: t.edge, metalness: 0.3, roughness: 0.62, envMapIntensity: 0.6,
  });
  const bodyMats = [capMat, sideMat];

  const lower = new THREE.Group();
  const lowerBody = roundedSlab(DIM.plaqueW, DIM.plaqueD, DIM.plaqueT, 0.1, 0.018);
  lowerBody.material = bodyMats;
  lowerBody.position.y = lowerTop;
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  lower.add(lowerBody);

  const lowerFace = new THREE.Mesh(
    new THREE.PlaneGeometry(DIM.plaqueW - 0.09, DIM.plaqueD - 0.09),
    new THREE.MeshPhysicalMaterial({
      map: t.faceB, color: 0xffffff, metalness: 0.16, roughness: 0.74,
      bumpMap: t.faceB, bumpScale: 0.014, clearcoat: 0.08, envMapIntensity: 0.55,
    })
  );
  lowerFace.rotation.x = -Math.PI / 2;
  lowerFace.position.y = lowerTop + 0.0015;
  lowerFace.receiveShadow = true;
  lower.add(lowerFace);

  group.add(lower);

  /* ---------- the adhesive film (integrated between the plates) ---------- */
  const filmGeo = roundedSlab(DIM.plaqueW + 0.012, DIM.plaqueD + 0.012, DIM.filmT, 0.085, 0.006);
  filmGeo.geometry.translate(0, DIM.filmT / 2, 0);
  const filmMat = new THREE.MeshPhysicalMaterial({
    map: t.film, color: 0xffffff, metalness: 0.2, roughness: 0.55,
    clearcoat: 0.4, clearcoatRoughness: 0.38, envMapIntensity: 0.8,
    emissive: new THREE.Color(COLORS.copperDark), emissiveIntensity: 0,
    transparent: true, opacity: 1, depthWrite: true,
  });
  const film = new THREE.Mesh(filmGeo.geometry, filmMat);
  film.position.y = filmCenter;
  film.castShadow = false;
  film.receiveShadow = true;
  group.add(film);

  /* ---------- upper plaque ---------- */
  const upper = new THREE.Group();
  const upperBody = roundedSlab(DIM.plaqueW, DIM.plaqueD, DIM.plaqueT, 0.1, 0.018);
  upperBody.material = bodyMats;
  upperBody.position.y = upperTop;
  upperBody.castShadow = true;
  upperBody.receiveShadow = true;
  upper.add(upperBody);

  const upperFace = new THREE.Mesh(
    new THREE.PlaneGeometry(DIM.plaqueW - 0.09, DIM.plaqueD - 0.09),
    new THREE.MeshPhysicalMaterial({
      map: t.faceA, color: 0xffffff, metalness: 0.18, roughness: 0.7,
      bumpMap: t.faceA, bumpScale: 0.016, clearcoat: 0.1, clearcoatRoughness: 0.6,
      envMapIntensity: 0.6,
    })
  );
  upperFace.rotation.x = -Math.PI / 2;
  upperFace.position.y = upperTop + 0.0015;
  upperFace.receiveShadow = true;
  upper.add(upperFace);

  // exposed interface revealed under the upper plate after separation
  const residueMat = new THREE.MeshStandardMaterial({
    map: t.residue, color: 0xffffff, metalness: 0.18, roughness: 0.78,
    transparent: true, opacity: 0, depthWrite: false, side: THREE.FrontSide,
    envMapIntensity: 0.55,
  });
  const residue = new THREE.Mesh(
    new THREE.PlaneGeometry(DIM.plaqueW - 0.07, DIM.plaqueD - 0.07),
    residueMat
  );
  residue.rotation.x = Math.PI / 2;      // face downward
  residue.position.y = upperBottom - 0.004;
  residue.renderOrder = 2;
  upper.add(residue);

  group.add(upper);

  /* ---------- state drivers ---------- */
  let heat = 0;
  let sep = 0;

  function setHeat(h) {
    heat = clamp(h);
    const r = 0.20 + heat * 0.46;
    const g = 0.06 + heat * 0.17;
    const b = 0.02 + heat * 0.05;
    filmMat.emissive.setRGB(r, g, b);
    filmMat.emissiveIntensity = heat * 0.72;
    filmMat.color.setRGB(1, 1 - heat * 0.06, 1 - heat * 0.16);
  }

  function setSeparation(p) {
    sep = clamp(p);
    const lift = sep * 2.55;
    upper.position.y = lift;
    upper.position.x = sep * 0.26;
    upper.rotation.z = sep * 0.032;
    upper.rotation.x = -sep * 0.010;

    // cohesive film necks down, then tears and remains on the base plate
    const thin = 1 - 0.84 * clamp(sep / 0.5);
    film.scale.y = Math.max(0.16, thin);
    filmMat.opacity = 1 - 0.5 * sep;
    residueMat.opacity = clamp((sep - 0.18) / 0.6);
  }

  function setPresetState(s) {
    setHeat(s === 0 ? 0.04 : s === 1 ? 0.52 : 1);
  }

  setHeat(0.04);
  setSeparation(0);

  return {
    group, upper, lower, film, residue,
    setHeat, setSeparation, setPresetState,
    get heat() { return heat; },
    get separation() { return sep; },
    positions: { lowerTop, filmTop, filmCenter, upperBottom, upperTop },
  };
}
