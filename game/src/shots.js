// Screenshot staging for Terrace Almanac: each named shot plays the real rules
// forward into a fixed, deterministic scene, so the frame is what the game
// itself really looks like — never a mock-up.
import { endDay } from './daycycle.js';
import { heightAt } from './scene.js';

/** Clear every tile, pocket and crate back to an empty garden. */
export function resetGarden(game) {
  for (const tile of game.beds.tiles) {
    game.beds.clearTile(tile);
    tile.moisture = 0;
  }
  game.beds.refreshAll();
  game.inventory.seeds = { radish: 0, bean: 0, squash: 0 };
  game.inventory.harvest = { radish: 0, bean: 0, squash: 0 };
  game.inventory.coins = 0;
  game.inventory.earned = 0;
  game.inventory.selected = 'radish';
  game.can.refill();
  game.calendar.day = 1;
  game.scene.setSeason(0);
  game.player.group.position.set(0, 0, 5.0);
  game.player.facing = Math.PI;
  game.player.stopPour();
}

function sow(game, terrace, column, cropId, age, moisture) {
  const tile = game.beds.tiles.find((t) => t.terrace === terrace && t.column === column);
  game.beds.plant(tile, cropId);
  tile.age = age;
  tile.moisture = moisture;
  game.beds.refreshTile(tile);
}

function setDay(game, day) {
  game.calendar.day = day;
  game.scene.setSeason(game.calendar.seasonIndex());
  game.hud.update(game);
}

function placePlayer(game, x, z, facing) {
  game.player.group.position.set(x, heightAt(x, z), z);
  game.player.facing = facing;
  game.player.group.rotation.y = facing;
}

/** Cover: chase view, can pouring, all four growth stages across the terraces. */
function stageCover(game) {
  resetGarden(game);
  setDay(game, 42); // Summer Day 12
  sow(game, 2, 0, 'squash', 10, 80);
  sow(game, 2, 1, 'bean', 5, 70);
  sow(game, 2, 2, 'radish', 3, 60);
  sow(game, 2, 3, 'squash', 7, 50);
  sow(game, 2, 4, 'bean', 3, 40);
  sow(game, 2, 5, 'radish', 2, 30);
  sow(game, 1, 0, 'radish', 1, 70);
  sow(game, 1, 1, 'bean', 2, 60);
  sow(game, 1, 2, 'squash', 4, 55);
  sow(game, 1, 3, 'radish', 0, 45);
  sow(game, 1, 4, 'squash', 2, 40);
  sow(game, 1, 5, 'bean', 1, 35);
  sow(game, 0, 0, 'bean', 6, 80);
  sow(game, 0, 1, 'squash', 12, 85);
  sow(game, 0, 2, 'radish', 3, 70);
  sow(game, 0, 4, 'radish', 1, 60);
  sow(game, 0, 5, 'bean', 3, 50);
  game.inventory.seeds = { radish: 5, bean: 3, squash: 2 };
  game.inventory.harvest = { radish: 3, bean: 1, squash: 0 };
  game.inventory.coins = 34;
  game.inventory.earned = 21;
  game.can.level = 7;
  placePlayer(game, 0.4, 2.4, Math.PI);
  game.camera.state.setMode('chase');
  game.camera.state.snap(game.player.pos);
  game.player.startPour();
  game.hud.update(game);
}

/** Harvest: close on a ripe squash beside the gardener, crate count going up. */
function stageHarvest(game) {
  resetGarden(game);
  setDay(game, 58); // Summer Day 28
  sow(game, 1, 2, 'squash', 12, 40);
  sow(game, 1, 1, 'bean', 5, 60);
  sow(game, 1, 3, 'radish', 2, 50);
  sow(game, 0, 0, 'radish', 3, 70);
  sow(game, 0, 4, 'bean', 3, 45);
  sow(game, 2, 1, 'squash', 8, 55);
  game.inventory.seeds = { radish: 4, bean: 2, squash: 1 };
  game.inventory.harvest = { radish: 1, bean: 0, squash: 2 };
  game.inventory.coins = 56;
  game.inventory.earned = 48;
  game.can.level = 5;
  placePlayer(game, 1.7, 0.1, -2.38);
  game.camera.state.setMode('close');
  game.camera.state.snap(game.player.pos);
  game.hud.update(game);
  game.hud.toast('Harvested Squash +22c', 60000);
}

/** Day-end: continue the cover garden into a real day-end, then leave its card open on screen. */
function stageDayEnd(game) {
  stageCover(game);
  // The cover has no moisture-0 tile, so without this the card would never
  // show the "stayed thirsty" line. Dry out exactly one tile — the freshly
  // sown radish on terrace 1, column 3 (age 0, a new seed in dry soil) — so
  // the card shows all four summary lines. Nothing else of the cover staging
  // (plants, inventory, can, day, camera) is changed.
  const dryTile = game.beds.tiles.find((t) => t.terrace === 1 && t.column === 3);
  dryTile.moisture = 0;
  game.beds.refreshTile(dryTile);
  const summary = endDay(game);
  game.hud.update(game);
  game.hud.showDayCard(summary, () => {});
}

/** Season: a wide autumn view with the beds as the hero. */
function stageSeason(game) {
  resetGarden(game);
  setDay(game, 78); // Autumn Day 18
  sow(game, 2, 0, 'squash', 10, 60);
  sow(game, 2, 1, 'bean', 5, 55);
  sow(game, 2, 2, 'radish', 3, 50);
  sow(game, 2, 3, 'squash', 8, 45);
  sow(game, 2, 4, 'bean', 4, 40);
  sow(game, 2, 5, 'radish', 2, 35);
  sow(game, 1, 0, 'bean', 6, 65);
  sow(game, 1, 1, 'squash', 11, 60);
  sow(game, 1, 2, 'radish', 3, 55);
  sow(game, 1, 3, 'bean', 3, 50);
  sow(game, 1, 4, 'squash', 6, 45);
  sow(game, 1, 5, 'radish', 1, 40);
  sow(game, 0, 0, 'radish', 2, 60);
  sow(game, 0, 1, 'bean', 4, 55);
  sow(game, 0, 2, 'squash', 9, 50);
  sow(game, 0, 3, 'radish', 3, 45);
  sow(game, 0, 4, 'bean', 5, 40);
  sow(game, 0, 5, 'squash', 7, 35);
  game.inventory.seeds = { radish: 3, bean: 2, squash: 1 };
  game.inventory.harvest = { radish: 6, bean: 3, squash: 1 };
  game.inventory.coins = 71;
  game.inventory.earned = 73;
  game.can.level = 8;
  placePlayer(game, -3.2, 5.2, Math.PI);
  game.camera.state.setMode('wide');
  game.camera.state.snap(game.player.pos);
  game.hud.update(game);
}

/** Stage a named shot (cover, harvest, dayend, season); unknown names are cover. */
export function stageShot(name, game) {
  if (name === 'harvest') stageHarvest(game);
  else if (name === 'dayend') stageDayEnd(game);
  else if (name === 'season') stageSeason(game);
  else stageCover(game);
}
