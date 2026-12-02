// Terrace Almanac — game loop, input and the rules that tie the systems
// together: plant, water, harvest, refill, sleep. All game code is written
// fresh in this session for the make.fun best-gardening-game bounty.
import * as THREE from 'three';
import { createScene, heightAt, WELL_POS } from './scene.js';
import { createChaseCamera } from './camera.js';
import { createPlayer } from './player.js';
import { createBeds } from './beds.js';
import { CROPS } from './crops.js';
import { createCan, POUR_AMOUNT } from './water.js';
import { createCalendar } from './calendar.js';
import { createInventory } from './inventory.js';
import { createHud } from './hud.js';
import { createAudio } from './audio.js';
import { endDay } from './daycycle.js';
import { stageShot, resetGarden } from './shots.js';

const canvas = document.getElementById('game');
const sceneMod = createScene(canvas);
const { renderer, scene } = sceneMod;
const cameraMod = createChaseCamera();
const player = createPlayer(scene);
const beds = createBeds(scene);
const calendar = createCalendar();
const inventory = createInventory();
const can = createCan();
const hud = createHud();
const audio = createAudio();

const game = {
  scene: sceneMod,
  camera: cameraMod,
  player,
  beds,
  calendar,
  inventory,
  can,
  hud,
  audio,
  shotMode: false,
  cardOpen: false,
};

const input = { up: false, down: false, left: false, right: false };
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function nearestTile() {
  return beds.nearestTile(player.pos.x, player.pos.z, 2.4);
}

function plantSelected(tile) {
  const crop = CROPS[inventory.selected];
  if (!inventory.spendSeed()) {
    hud.toast(`No ${crop.name} seeds left — press B to buy one (${crop.price}c)`);
    audio.error();
    return;
  }
  beds.plant(tile, crop.id);
  audio.plant();
  hud.toast(`Planted ${crop.name} — water it!`);
  hud.update(game);
}

function waterTile(tile) {
  if (tile.moisture >= 100) {
    hud.toast('This soil is already soaked');
    return;
  }
  if (!can.use()) {
    hud.toast('The can is empty — refill at the stone well [R]');
    audio.error();
    return;
  }
  tile.moisture = Math.min(100, tile.moisture + POUR_AMOUNT);
  beds.refreshTile(tile);
  player.startPour();
  audio.water();
  window.setTimeout(() => player.stopPour(), 750);
  hud.update(game);
}

function harvestTile(tile) {
  const crop = CROPS[tile.cropId];
  const value = inventory.bankHarvest(tile.cropId);
  beds.clearTile(tile);
  audio.harvest();
  audio.coin();
  hud.toast(`Harvested ${crop.name} +${value}c`);
  hud.update(game);
}

/** One context action on a tile: plant, water, harvest or clear a withered plant. */
function interactTile(tile) {
  if (!tile) return;
  if (tile.withered) {
    beds.clearTile(tile);
    audio.click();
    hud.toast('Cleared a withered plant');
    return;
  }
  if (!tile.cropId) {
    plantSelected(tile);
    return;
  }
  if (beds.isRipe(tile)) {
    harvestTile(tile);
    return;
  }
  waterTile(tile);
}

function nearWell() {
  return Math.hypot(player.pos.x - WELL_POS.x, player.pos.z - WELL_POS.z) < 2.4;
}

function refillCan() {
  if (!nearWell()) {
    hud.toast('Walk to the stone well, east side of the path, to refill');
    audio.error();
    return;
  }
  can.refill();
  audio.water();
  hud.toast('Can refilled — 10 pours');
  hud.update(game);
}

function sleep() {
  if (game.cardOpen) return;
  audio.sleep();
  const summary = endDay(game);
  game.cardOpen = true;
  hud.update(game);
  hud.showDayCard(summary, () => {
    game.cardOpen = false;
    if (summary.yearOver) {
      resetGarden(game);
      game.calendar.day = 1;
      game.scene.setSeason(0);
      game.inventory.coins = 20;
      game.inventory.seeds = { radish: 6, bean: 4, squash: 2 };
      hud.toast('A new year begins — Spring Day 1');
    }
    hud.update(game);
  });
}

/** Pick a tile (or the well) from a mouse click on the canvas. */
function pickAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointer.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
  raycaster.setFromCamera(pointer, cameraMod.camera);
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const point = new THREE.Vector3();
  if (!raycaster.ray.intersectPlane(plane, point)) return;
  if (Math.hypot(point.x - WELL_POS.x, point.z - WELL_POS.z) < 1.3) {
    refillCan();
    return;
  }
  const tile = beds.tileAtPoint(point);
  if (tile) {
    const dist = Math.hypot(tile.x - player.pos.x, tile.z - player.pos.z);
    if (dist > 3.0) {
      hud.toast('Walk closer to that bed first');
      return;
    }
    interactTile(tile);
  }
}

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  cameraMod.camera.aspect = w / h;
  cameraMod.camera.updateProjectionMatrix();
  sceneMod.resize(w, h);
}

function bindInput() {
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (e.code in keyMap) {
      input[keyMap[e.code]] = true;
      e.preventDefault();
      return;
    }
    if (game.cardOpen) return;
    if (e.code === 'Digit1') inventory.select('radish');
    else if (e.code === 'Digit2') inventory.select('bean');
    else if (e.code === 'Digit3') inventory.select('squash');
    else if (e.code === 'KeyB') {
      if (inventory.buySelected()) {
        audio.coin();
        hud.toast(`Bought 1 ${CROPS[inventory.selected].name} seed`);
      } else {
        audio.error();
        hud.toast('Not enough coins for that seed');
      }
    } else if (e.code === 'KeyE') interactTile(nearestTile());
    else if (e.code === 'Space') {
      const tile = nearestTile();
      if (tile && tile.cropId && !beds.isRipe(tile)) waterTile(tile);
      e.preventDefault();
    } else if (e.code === 'KeyR') refillCan();
    else if (e.code === 'KeyN') sleep();
    else if (e.code === 'KeyM') {
      const muted = audio.toggleMute();
      hud.toast(muted ? 'Sound muted' : 'Sound on');
    }
    hud.update(game);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code in keyMap) input[keyMap[e.code]] = false;
  });
  canvas.addEventListener('click', (e) => {
    if (game.cardOpen || game.shotMode) return;
    audio.unlock();
    pickAt(e.clientX, e.clientY);
  });
  document.querySelectorAll('.seed-card').forEach((el) => {
    el.addEventListener('click', () => {
      inventory.select(el.dataset.seed);
      audio.click();
      hud.update(game);
    });
  });
  document.getElementById('sleepbtn').addEventListener('click', () => {
    audio.unlock();
    sleep();
  });
  document.getElementById('startbtn').addEventListener('click', () => {
    audio.unlock();
    audio.startMusic();
    hud.hideIntro();
  });
  window.addEventListener('resize', resize);
}

function init() {
  resize();
  bindInput();
  hud.update(game);
  cameraMod.state.snap(player.pos);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    game.shotMode = true;
    hud.hideIntro();
    stageShot(shot, game);
  }
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!game.cardOpen) player.update(dt, input);
    cameraMod.state.update(player.pos, dt);
    if (!game.shotMode) beds.showRing(nearestTile());
    hud.update(game);
    renderer.render(scene, cameraMod.camera);
  }
  requestAnimationFrame(frame);
}

// A small handle for local play-testing from the console or a test driver.
window.TerraceAlmanac = {
  game, interactTile, waterTile, harvestTile, sleep, refillCan, nearestTile,
  screenPos(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(cameraMod.camera);
    return { x: Math.round(((v.x + 1) / 2) * window.innerWidth), y: Math.round(((1 - v.y) / 2) * window.innerHeight) };
  },
};

init();
