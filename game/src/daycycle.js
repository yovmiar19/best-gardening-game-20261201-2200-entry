// Day-end resolution for Terrace Almanac: growth, evaporation, downhill
// drainage, the frost, and the card that tells the gardener what happened.
import { CROPS } from './crops.js';
import { DAILY_EVAPORATION, drainDownhill } from './water.js';
import { FROST_DAY, YEAR_DAYS, seasonNameOf, dayOfSeasonOf } from './calendar.js';

/**
 * Resolve the day that just ended and move the calendar forward.
 * Returns the summary shown on the day-end card.
 */
export function endDay(game) {
  const { beds, calendar, scene } = game;
  let grew = 0;
  let ripened = 0;
  let thirsty = 0;
  const seasonBefore = calendar.seasonIndex();

  for (const tile of beds.tiles) {
    if (!tile.cropId || tile.withered) continue;
    if (tile.moisture > 0) {
      const wasRipe = beds.isRipe(tile);
      tile.age += 1;
      tile.moisture = Math.max(0, tile.moisture - DAILY_EVAPORATION);
      grew += 1;
      if (!wasRipe && beds.isRipe(tile)) ripened += 1;
    } else {
      thirsty += 1;
    }
  }
  const drained = drainDownhill(beds.tiles);
  beds.refreshAll();

  calendar.advance();
  let frostHit = false;
  if (calendar.isFrostDay()) {
    frostHit = true;
    for (const tile of beds.tiles) {
      if (tile.cropId && !tile.withered) beds.witherTile(tile);
    }
    beds.refreshAll();
  }
  if (calendar.seasonIndex() !== seasonBefore) {
    scene.setSeason(calendar.seasonIndex());
  }

  const lines = [];
  if (grew > 0) lines.push(`<b>${grew}</b> crop${grew === 1 ? '' : 's'} grew a little taller overnight.`);
  if (ripened > 0) lines.push(`<b>${ripened}</b> crop${ripened === 1 ? '' : 's'} ripened — ready to harvest!`);
  if (thirsty > 0) lines.push(`<b>${thirsty}</b> crop${thirsty === 1 ? '' : 's'} stayed thirsty in dry soil and did not grow.`);
  if (drained > 0) lines.push(`Water drained downhill from <b>${drained}</b> soaked upper bed${drained === 1 ? '' : 's'}.`);
  if (lines.length === 0) lines.push('A quiet night. Nothing was growing.');
  if (frostHit) {
    lines.push(`<b>&#10052; The first frost has come.</b> Every unharvested crop has withered.`);
  }

  const yearOver = calendar.isYearOver();
  const daysLeft = FROST_DAY - calendar.day;
  const sub = yearOver
    ? `The year is over. You earned ${game.inventory.earned}c from the harvest.`
    : daysLeft > 0
      ? `${calendar.seasonName()} Day ${calendar.dayOfSeason()} — ${daysLeft} day${daysLeft === 1 ? '' : 's'} until the first frost.`
      : 'The frost has come — the beds are done for the year.';

  // The title names the day that just ended, not the new day: endDay()
  // already advanced the calendar, so the ended day is calendar.day - 1.
  // Computed from the ended day itself (not "new day minus 1" via the live
  // season), so a season boundary stays correct — day 30 ending is
  // "Spring Day 30 ends", never "Summer Day 0 ends".
  const endedDay = calendar.day - 1;
  const endedTitle = `${seasonNameOf(endedDay)} Day ${dayOfSeasonOf(endedDay)} ends`;

  return {
    title: yearOver ? 'The year is over' : endedTitle,
    lines,
    sub,
    button: yearOver ? 'Start a new year' : 'Begin the new day',
    frostHit,
    yearOver,
    grew,
    ripened,
  };
}
