// The chase camera for Terrace Almanac: over the shoulder, looking north up
// the terraces, pitched so every terrace row stays in frame. Three framings:
// chase (play), close (harvest shot), wide (season shot).
import * as THREE from 'three';

export function createChaseCamera() {
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 120);
  const state = {
    mode: 'chase',
    // Where the camera sits relative to the player, and where it looks.
    framing: {
      chase: { offset: new THREE.Vector3(1.4, 4.6, 7.0), look: new THREE.Vector3(0, 1.1, -3.2) },
      close: { offset: new THREE.Vector3(1.8, 2.6, 3.4), look: new THREE.Vector3(0, 0.9, -1.6) },
      wide: { offset: new THREE.Vector3(2.0, 5.8, 9.5), look: new THREE.Vector3(0, 1.0, -3.2) },
    },
    setMode(mode) {
      if (state.framing[mode]) state.mode = mode;
    },
    update(playerPos, dt) {
      const f = state.framing[state.mode];
      const target = new THREE.Vector3(
        playerPos.x + f.offset.x,
        playerPos.y + f.offset.y,
        playerPos.z + f.offset.z,
      );
      const look = new THREE.Vector3(
        playerPos.x + f.look.x,
        playerPos.y + f.look.y,
        playerPos.z + f.look.z,
      );
      // Ease toward the target so the camera never snaps.
      const k = 1 - Math.exp(-6 * dt);
      camera.position.lerp(target, k);
      camera.lookAt(look);
    },
    snap(playerPos) {
      const f = state.framing[state.mode];
      camera.position.set(playerPos.x + f.offset.x, playerPos.y + f.offset.y, playerPos.z + f.offset.z);
      camera.lookAt(playerPos.x + f.look.x, playerPos.y + f.look.y, playerPos.z + f.look.z);
    },
  };
  return { camera, state };
}
