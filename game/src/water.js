// Water for Terrace Almanac: the can's capacity, and the downhill drainage
// that makes a soaked upper terrace feed the bed below it overnight.
export const CAN_CAPACITY = 10;
export const POUR_AMOUNT = 55;
export const DAILY_EVAPORATION = 30;
export const DRAIN_THRESHOLD = 40;
export const DRAIN_AMOUNT = 20;

export function createCan() {
  const can = {
    level: CAN_CAPACITY,
    capacity: CAN_CAPACITY,
    /** Spend one pour, or false when the can is empty. */
    use() {
      if (can.level <= 0) return false;
      can.level -= 1;
      return true;
    },
    refill() {
      can.level = can.capacity;
    },
    isEmpty() {
      return can.level <= 0;
    },
  };
  return can;
}

/**
 * Overnight drainage: every tile on an upper terrace holding at least
 * DRAIN_THRESHOLD moisture passes DRAIN_AMOUNT down to the tile in the same
 * column on the terrace directly below it.
 */
export function drainDownhill(tiles) {
  let drained = 0;
  const byTerrace = new Map();
  for (const tile of tiles) {
    if (!byTerrace.has(tile.terrace)) byTerrace.set(tile.terrace, []);
    byTerrace.get(tile.terrace).push(tile);
  }
  for (const tile of tiles) {
    if (tile.moisture < DRAIN_THRESHOLD) continue;
    const below = (byTerrace.get(tile.terrace + 1) || []).find((t) => t.column === tile.column);
    if (!below) continue;
    below.moisture = Math.min(100, below.moisture + DRAIN_AMOUNT);
    drained += 1;
  }
  return drained;
}
