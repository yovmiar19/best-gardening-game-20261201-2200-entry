// The bed grid for Terrace Almanac: 18 soil tiles on three terraces, each
// holding one crop and its own moisture, which carries between days.
import * as THREE from 'three';
import { TERRACES, TILE_X } from './scene.js';
import { CROPS, buildCropMesh, stageFor } from './crops.js';

const SOIL_DRY = 0x9a7a52;
const SOIL_WET = 0x5a3d22;

function soilColor(moisture) {
  const c = new THREE.Color(SOIL_DRY);
  c.lerp(new THREE.Color(SOIL_WET), Math.min(1, moisture / 100));
  return c;
}

export function createBeds(scene) {
  const tiles = [];
  for (const t of TERRACES) {
    const zc = (t.zMin + t.zMax) / 2;
    TILE_X.forEach((x, column) => {
      const soilMat = new THREE.MeshLambertMaterial({ color: SOIL_DRY });
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 1.05), soilMat);
      soil.position.set(x, t.y + 0.2, zc);
      soil.receiveShadow = true;
      soil.castShadow = true;
      scene.add(soil);
      tiles.push({
        terrace: t.index,
        column,
        x,
        z: zc,
        y: t.y + 0.31,
        cropId: null,
        age: 0,
        moisture: 0,
        withered: false,
        soil,
        soilMat,
        cropMesh: null,
      });
    });
  }

  // Highlight ring marking the tile the gardener can reach.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.68, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd76b, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  scene.add(ring);

  const beds = {
    tiles,
    ring,
    /** The tile whose centre is closest to (x, z), within range, or null. */
    nearestTile(x, z, range = 2.4) {
      let best = null;
      let bestD = range;
      for (const tile of tiles) {
        const d = Math.hypot(tile.x - x, tile.z - z);
        if (d < bestD) {
          bestD = d;
          best = tile;
        }
      }
      return best;
    },
    /** The tile under a raycast hit point, or null. */
    tileAtPoint(point) {
      let best = null;
      let bestD = 0.8;
      for (const tile of tiles) {
        const d = Math.hypot(tile.x - point.x, tile.z - point.z);
        if (d < bestD) {
          bestD = d;
          best = tile;
        }
      }
      return best;
    },
    plant(tile, cropId) {
      tile.cropId = cropId;
      tile.age = 0;
      tile.withered = false;
      beds.refreshTile(tile);
    },
    clearTile(tile) {
      tile.cropId = null;
      tile.age = 0;
      tile.withered = false;
      beds.refreshTile(tile);
    },
    witherTile(tile) {
      tile.withered = true;
      beds.refreshTile(tile);
    },
    isRipe(tile) {
      if (!tile.cropId || tile.withered) return false;
      return tile.age >= CROPS[tile.cropId].days;
    },
    stageOf(tile) {
      if (!tile.cropId) return -1;
      return stageFor(CROPS[tile.cropId], tile.age);
    },
    /** Rebuild the tile's crop model and soil colour from its state. */
    refreshTile(tile) {
      if (tile.cropMesh) {
        tile.soil.parent.remove(tile.cropMesh);
        tile.cropMesh = null;
      }
      if (tile.cropId) {
        const mesh = buildCropMesh(CROPS[tile.cropId], beds.stageOf(tile), tile.withered);
        mesh.position.set(tile.x, tile.y, tile.z);
        scene.add(mesh);
        tile.cropMesh = mesh;
      }
      tile.soilMat.color.copy(soilColor(tile.moisture));
    },
    refreshAll() {
      for (const tile of tiles) beds.refreshTile(tile);
    },
    showRing(tile) {
      if (!tile) {
        ring.visible = false;
        return;
      }
      ring.visible = true;
      ring.position.set(tile.x, tile.y + 0.05, tile.z);
    },
  };
  return beds;
}
