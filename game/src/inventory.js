// Seeds and harvest for Terrace Almanac: what the gardener carries, what the
// crate holds, and the coins that tie planting to payoff.
import { CROPS, CROP_IDS } from './crops.js';

export function createInventory() {
  const inv = {
    coins: 20,
    earned: 0,
    selected: 'radish',
    seeds: { radish: 6, bean: 4, squash: 2 },
    harvest: { radish: 0, bean: 0, squash: 0 },
    select(id) {
      if (CROP_IDS.includes(id)) inv.selected = id;
    },
    /** Buy one seed of the selected crop when the coins cover it. */
    buySelected() {
      const crop = CROPS[inv.selected];
      if (inv.coins < crop.price) return false;
      inv.coins -= crop.price;
      inv.seeds[inv.selected] += 1;
      return true;
    },
    /** Spend one seed of the selected crop, or false when none are left. */
    spendSeed() {
      if (inv.seeds[inv.selected] <= 0) return false;
      inv.seeds[inv.selected] -= 1;
      return true;
    },
    /** Bank a harvested crop and its coin value. */
    bankHarvest(id) {
      const crop = CROPS[id];
      inv.harvest[id] += 1;
      inv.coins += crop.value;
      inv.earned += crop.value;
      return crop.value;
    },
    totalHarvested() {
      return CROP_IDS.reduce((sum, id) => sum + inv.harvest[id], 0);
    },
  };
  return inv;
}
