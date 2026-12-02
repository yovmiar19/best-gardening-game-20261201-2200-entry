// The hillside itself for Terrace Almanac: renderer, sun, fog, three stepped
// stone terraces, the path, the well, trees and fences. The palette is
// terracotta, sage and cream under a blue-grey fog.
import * as THREE from 'three';

export const TERRACES = [
  { index: 0, zMin: 0.4, zMax: 3.0, y: 0.0, soil: 0x8a6a45 },
  { index: 1, zMin: -2.2, zMax: 0.4, y: 0.9, soil: 0x7d5f3d },
  { index: 2, zMin: -4.8, zMax: -2.2, y: 1.8, soil: 0x715636 },
];

export const TILE_X = [-3.25, -1.95, -0.65, 0.65, 1.95, 3.25];
export const WELL_POS = { x: 5.4, z: 4.4 };

/** Ground height under (x, z): the terrace the point stands on, else the path. */
export function heightAt(x, z) {
  for (const t of TERRACES) {
    if (z >= t.zMin && z <= t.zMax && x >= -4.4 && x <= 4.4) return t.y;
  }
  return 0;
}

const SEASON_SKY = [0xbfd9e8, 0xa8d0e8, 0xd8c9a8, 0xc3d3dd];
const SEASON_FOG = [0x9db8c4, 0x93b4c6, 0xb8a888, 0xaebfcc];
const SEASON_SUN = [0xfff2d0, 0xffe9a8, 0xffd9a0, 0xe8eef2];
const SEASON_LEAF = [0x7d9b6a, 0x5d8a4a, 0xc97b2e, 0x8a9a8a];

function mat(color) {
  return new THREE.MeshLambertMaterial({ color });
}

function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  m.receiveShadow = true;
  m.castShadow = true;
  return m;
}

function tree(x, z, s, leafColor) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.18 * s, 1.1 * s, 7), mat(0x6b4a2f));
  trunk.position.y = 0.55 * s;
  trunk.castShadow = true;
  g.add(trunk);
  for (const [dy, r] of [[1.35, 0.85], [1.95, 0.6], [2.45, 0.38]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r * s, 1.1 * s, 8), mat(leafColor));
    cone.position.y = dy * s;
    cone.castShadow = true;
    g.add(cone);
  }
  g.position.set(x, heightAt(x, z), z);
  return g;
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SEASON_SKY[0]);
  scene.fog = new THREE.Fog(SEASON_FOG[0], 20, 52);

  const sun = new THREE.DirectionalLight(SEASON_SUN[0], 1.6);
  sun.position.set(8, 14, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -12;
  sun.shadow.camera.right = 12;
  sun.shadow.camera.top = 12;
  sun.shadow.camera.bottom = -12;
  scene.add(sun);
  const hemi = new THREE.HemisphereLight(0xcfe5ef, 0x8a7a5a, 0.9);
  scene.add(hemi);

  // Rolling hillside base and the south path.
  const base = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 30), mat(0x9dbb7a));
  base.position.set(0, -0.51, 0);
  base.receiveShadow = true;
  scene.add(base);
  // A wide field under the hillside so the horizon stays green, not sky.
  const field = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), mat(0x8fae6a));
  field.rotation.x = -Math.PI / 2;
  field.position.set(0, -0.52, 0);
  field.receiveShadow = true;
  scene.add(field);
  const path = box(11.4, 0.12, 3.8, 0xe8dcc0, 0, 0.06, 4.9);
  scene.add(path);
  for (let i = 0; i < 7; i += 1) {
    const stone = box(0.9, 0.06, 0.7, 0xd8c9a8, -4.4 + i * 1.45, 0.14, 4.9 + (i % 2) * 0.3 - 0.15);
    stone.rotation.y = (i % 3) * 0.12;
    scene.add(stone);
  }

  // The three terraces: stone retaining walls with a soil top.
  const terraceTops = [];
  for (const t of TERRACES) {
    const depth = t.zMax - t.zMin;
    const zc = (t.zMin + t.zMax) / 2;
    const wall = box(9.0, 0.55, depth + 0.3, 0xb8a88f, 0, t.y - 0.28, zc);
    scene.add(wall);
    const top = box(8.8, 0.18, depth, 0xa8b078, 0, t.y + 0.02, zc);
    scene.add(top);
    const rimFront = box(8.8, 0.22, 0.18, 0x9c8a70, 0, t.y + 0.12, t.zMax - 0.05);
    scene.add(rimFront);
    const rimBack = box(8.8, 0.22, 0.18, 0x9c8a70, 0, t.y + 0.12, t.zMin + 0.05);
    scene.add(rimBack);
    terraceTops.push(top);
  }

  // Steps up the west side between terraces.
  for (const [x, y, z] of [[-4.6, 0.45, 0.4], [-4.6, 1.35, -2.2]]) {
    scene.add(box(0.9, 0.45, 1.0, 0xb8a88f, x, y, z));
  }

  // The stone well on the east side of the path.
  const well = new THREE.Group();
  const wellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.9, 10), mat(0xa89a80));
  wellBase.position.y = 0.45;
  wellBase.castShadow = true;
  well.add(wellBase);
  const wellWater = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 10), mat(0x4a7a9e, 0.3));
  wellWater.position.y = 0.82;
  well.add(wellWater);
  for (const sx of [-0.55, 0.55]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), mat(0x6b4a2f));
    post.position.set(sx, 1.3, 0);
    well.add(post);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.5, 4), mat(0xc96f3f));
  roof.position.y = 2.15;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  well.add(roof);
  const bucket = box(0.3, 0.25, 0.3, 0x8a6a45, 0, 1.15, 0);
  well.add(bucket);
  well.position.set(WELL_POS.x, 0, WELL_POS.z);
  scene.add(well);

  // Trees, bushes and flowers framing the hillside.
  const trees = [];
  for (const [x, z, s] of [[-6.4, -3.5, 1.2], [-6.8, 2.5, 1.0], [6.6, -2.5, 1.15], [6.9, 1.5, 0.9], [-5.9, -5.6, 1.3], [5.8, -5.4, 1.1]]) {
    const tr = tree(x, z, s, SEASON_LEAF[0]);
    trees.push(tr);
    scene.add(tr);
  }
  for (const [x, z] of [[-5.2, 5.8], [5.2, 6.2], [-4.9, -4.9], [4.9, -5.2]]) {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), mat(0x6f9153));
    bush.scale.y = 0.7;
    bush.position.set(x, heightAt(x, z) + 0.25, z);
    bush.castShadow = true;
    scene.add(bush);
  }
  const flowerColors = [0xe86a7a, 0xf2d16b, 0xffffff, 0xe89ac0];
  for (let i = 0; i < 14; i += 1) {
    const x = -5.4 + (i % 7) * 1.8;
    const z = i < 7 ? 6.3 : -5.9;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 5), mat(0x4f7040));
    stem.position.set(x, heightAt(x, z) + 0.15, z);
    scene.add(stem);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(flowerColors[i % 4]));
    head.position.set(x, heightAt(x, z) + 0.32, z);
    scene.add(head);
  }

  // Fence posts along the path edges.
  for (let i = 0; i < 8; i += 1) {
    for (const z of [3.1, 6.7]) {
      const post = box(0.12, 0.7, 0.12, 0x8a6a45, -5.4 + i * 1.55, 0.35, z);
      scene.add(post);
    }
  }

  function resize(w, h) {
    renderer.setSize(w, h, false);
  }

  function setSeason(seasonIndex) {
    scene.background.setHex(SEASON_SKY[seasonIndex]);
    scene.fog.color.setHex(SEASON_FOG[seasonIndex]);
    sun.color.setHex(SEASON_SUN[seasonIndex]);
    for (const tr of trees) {
      tr.children.forEach((child) => {
        if (child.geometry && child.geometry.type === 'ConeGeometry') {
          child.material = mat(SEASON_LEAF[seasonIndex]);
        }
      });
    }
  }

  return { renderer, scene, sun, setSeason, resize };
}
