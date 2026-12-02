// Crop definitions and their four growth-stage models for Terrace Almanac.
// Every crop grows through four visibly different models: seed mound, sprout,
// leafy plant, fruiting plant. Nothing here is copied from another game:
// the shapes, colours and names are this game's own.
import * as THREE from 'three';

export const CROPS = {
  radish: { id: 'radish', name: 'Radish', days: 3, price: 1, value: 4, leaf: 0x4f8f3a, fruit: 0xc23b2e },
  bean: { id: 'bean', name: 'Bean', days: 6, price: 2, value: 9, leaf: 0x3e7d32, fruit: 0x7fb069 },
  squash: { id: 'squash', name: 'Squash', days: 12, price: 4, value: 22, leaf: 0x558b2f, fruit: 0xe67e22 },
};

export const CROP_IDS = ['radish', 'bean', 'squash'];

/** Growth stage 0..3 for a crop of the given age in days; ripe at days. */
export function stageFor(crop, ageDays) {
  if (ageDays >= crop.days) return 3;
  return Math.min(3, Math.floor((ageDays / crop.days) * 4));
}

function mat(color) {
  return new THREE.MeshLambertMaterial({ color });
}

function moundMesh() {
  const g = new THREE.Group();
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6), mat(0x6b4a2f));
  mound.scale.set(1, 0.45, 1);
  mound.position.y = 0.06;
  g.add(mound);
  const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0x8a6a45));
  pebble.position.set(0.14, 0.12, 0.08);
  g.add(pebble);
  return g;
}

function sproutMesh(leafColor) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.3, 6), mat(0x5a7d3a));
  stem.position.y = 0.15;
  g.add(stem);
  for (const [x, z, tilt] of [[-0.09, 0, 0.6], [0.09, 0.02, -0.6], [0, -0.08, 0.2]]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), mat(leafColor));
    leaf.scale.set(1, 0.35, 0.6);
    leaf.position.set(x, 0.32, z);
    leaf.rotation.z = tilt;
    g.add(leaf);
  }
  return g;
}

function leafyMesh(leafColor, big) {
  const g = new THREE.Group();
  const n = big ? 7 : 5;
  for (let i = 0; i < n; i += 1) {
    const a = (i / n) * Math.PI * 2;
    const r = big ? 0.22 : 0.17;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(big ? 0.24 : 0.19, 8, 6), mat(leafColor));
    leaf.scale.set(1, 0.3, 0.65);
    leaf.position.set(Math.cos(a) * r, big ? 0.34 : 0.26, Math.sin(a) * r);
    leaf.rotation.y = -a;
    leaf.rotation.x = 0.25;
    g.add(leaf);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0x6fa04a));
  core.scale.y = 0.7;
  core.position.y = 0.2;
  g.add(core);
  return g;
}

function fruitingMesh(crop) {
  const g = leafyMesh(crop.leaf, crop.id === 'squash');
  if (crop.id === 'radish') {
    for (const [x, z] of [[-0.14, 0.1], [0.12, -0.08], [0.02, 0.16]]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(crop.fruit, 0.6));
      bulb.position.set(x, 0.12, z);
      g.add(bulb);
    }
  } else if (crop.id === 'bean') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.0, 6), mat(0x8a6a45));
    pole.position.y = 0.5;
    g.add(pole);
    for (const [x, y, z, tilt] of [[-0.16, 0.62, 0.05, 0.5], [0.14, 0.55, -0.08, -0.5], [0.02, 0.72, 0.12, 0.2]]) {
      const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 3, 6), mat(crop.fruit));
      pod.position.set(x, y, z);
      pod.rotation.z = tilt;
      g.add(pod);
    }
  } else {
    for (const [x, z, s] of [[-0.2, 0.12, 0.2], [0.18, -0.1, 0.17], [0.05, 0.2, 0.14]]) {
      const fruit = new THREE.Mesh(new THREE.SphereGeometry(s, 10, 8), mat(crop.fruit, 0.55));
      fruit.scale.y = 0.85;
      fruit.position.set(x, 0.14, z);
      g.add(fruit);
    }
  }
  return g;
}

function witheredMesh() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.4, 5), mat(0x7a5a33));
    stalk.position.set(Math.cos(a) * 0.08, 0.18, Math.sin(a) * 0.08);
    stalk.rotation.z = Math.cos(a) * 0.5;
    stalk.rotation.x = -Math.sin(a) * 0.5;
    g.add(stalk);
  }
  return g;
}

/**
 * Build the model for a crop at a growth stage (0 mound, 1 sprout, 2 leafy,
 * 3 fruiting). Pass withered=true for a frost-killed plant.
 */
export function buildCropMesh(crop, stage, withered = false) {
  if (withered) return witheredMesh();
  if (stage <= 0) return moundMesh();
  if (stage === 1) return sproutMesh(crop.leaf);
  if (stage === 2) return leafyMesh(crop.leaf, crop.id === 'squash');
  return fruitingMesh(crop);
}
