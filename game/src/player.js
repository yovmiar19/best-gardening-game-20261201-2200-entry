// The gardener for Terrace Almanac: a low-poly figure in a straw hat who
// walks the hillside, holds the watering can, and pours with a visible stream.
import * as THREE from 'three';
import { heightAt } from './scene.js';

const SPEED = 4.4;
const BOUNDS = { xMin: -5.9, xMax: 6.3, zMin: -5.7, zMax: 6.6 };

function mat(color) {
  return new THREE.MeshLambertMaterial({ color });
}

function buildGardener() {
  const g = new THREE.Group();
  // Legs (dark work trousers).
  for (const sx of [-0.11, 0.11]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.18), mat(0x4a3f35));
    leg.position.set(sx, 0.21, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  // Torso (cream shirt) and apron.
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.55, 0.3), mat(0xf2e6c8));
  torso.position.y = 0.7;
  torso.castShadow = true;
  g.add(torso);
  const apron = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 0.05), mat(0x7d9b6a));
  apron.position.set(0, 0.66, 0.17);
  g.add(apron);
  // Arms; the right one reaches forward to the can.
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.45, 0.13), mat(0xf2e6c8));
  armL.position.set(-0.33, 0.72, 0);
  armL.rotation.z = 0.25;
  g.add(armL);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.45, 0.13), mat(0xf2e6c8));
  armR.position.set(0.33, 0.72, 0.12);
  armR.rotation.x = -0.7;
  g.add(armR);
  // Head and straw hat.
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), mat(0xe8b98a, 0.7));
  head.position.y = 1.16;
  head.castShadow = true;
  g.add(head);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 12), mat(0xe0c060));
  brim.position.y = 1.3;
  g.add(brim);
  const dome = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 12), mat(0xe0c060));
  dome.position.y = 1.4;
  g.add(dome);
  return g;
}

function buildCan() {
  const can = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.34, 10), mat(0xc96f3f, 0.5));
  body.castShadow = true;
  can.add(body);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42, 8), mat(0xb85c2e, 0.5));
  spout.position.set(0.24, 0.1, 0);
  spout.rotation.z = -0.9;
  can.add(spout);
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.05, 8), mat(0x8a4a22));
  rose.position.set(0.4, 0.26, 0);
  rose.rotation.z = -0.9;
  can.add(rose);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 12, Math.PI), mat(0x8a4a22));
  handle.position.set(-0.16, 0.05, 0);
  handle.rotation.z = Math.PI / 2;
  can.add(handle);
  return can;
}

export function createPlayer(scene) {
  const group = buildGardener();
  const can = buildCan();
  // The can hangs from the right hand, out to the side so it reads clearly
  // from the chase camera behind the gardener.
  can.scale.setScalar(1.3);
  can.position.set(0.52, 0.58, 0.32);
  group.add(can);
  group.position.set(0, 0, 5.0);
  scene.add(group);

  // Pour stream: a small pool of droplets reused every pour.
  const drops = [];
  const dropGeo = new THREE.SphereGeometry(0.045, 6, 5);
  const dropMat = new THREE.MeshBasicMaterial({ color: 0x6fb3e0 });
  for (let i = 0; i < 42; i += 1) {
    const d = new THREE.Mesh(dropGeo, dropMat);
    d.visible = false;
    scene.add(d);
    drops.push({ mesh: d, vel: new THREE.Vector3(), life: 0, floor: 0 });
  }
  let dropIndex = 0;
  let pourTime = 0;

  const player = {
    group,
    can,
    pos: group.position,
    pouring: false,
    facing: Math.PI,
    /** World position of the can's rose (where water leaves). */
    spoutTip() {
      const tip = new THREE.Vector3(0.42, 0.28, 0);
      can.localToWorld(tip);
      return tip;
    },
    startPour() {
      player.pouring = true;
      pourTime = 0;
    },
    stopPour() {
      player.pouring = false;
      can.rotation.x = 0;
    },
    update(dt, input) {
      let mx = 0;
      let mz = 0;
      if (input.left) mx -= 1;
      if (input.right) mx += 1;
      if (input.up) mz -= 1;
      if (input.down) mz += 1;
      const len = Math.hypot(mx, mz);
      if (len > 0) {
        mx /= len;
        mz /= len;
        group.position.x = THREE.MathUtils.clamp(group.position.x + mx * SPEED * dt, BOUNDS.xMin, BOUNDS.xMax);
        group.position.z = THREE.MathUtils.clamp(group.position.z + mz * SPEED * dt, BOUNDS.zMin, BOUNDS.zMax);
        player.facing = Math.atan2(mx, mz);
        // Simple walk bob.
        group.position.y = heightAt(group.position.x, group.position.z) + Math.abs(Math.sin(performance.now() * 0.012)) * 0.04;
      } else {
        group.position.y = heightAt(group.position.x, group.position.z);
      }
      group.rotation.y = player.facing;

      // Tilt the can while pouring and spray droplets from the rose.
      if (player.pouring) {
        pourTime += dt;
        can.rotation.x = -0.85;
        const tip = player.spoutTip();
        for (let i = 0; i < 3; i += 1) {
          const d = drops[dropIndex];
          dropIndex = (dropIndex + 1) % drops.length;
          d.mesh.visible = true;
          d.mesh.position.copy(tip);
          d.vel.set((Math.random() - 0.5) * 0.4 + 0.25, -0.4, (Math.random() - 0.5) * 0.4 + 0.9);
          d.life = 0.9;
          d.floor = heightAt(tip.x, tip.z);
        }
      } else {
        can.rotation.x = 0;
      }
      for (const d of drops) {
        if (!d.mesh.visible) continue;
        d.life -= dt;
        d.vel.y -= 6 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        if (d.life <= 0 || d.mesh.position.y <= d.floor + 0.05) {
          d.mesh.visible = false;
        }
      }
    },
  };
  return player;
}
