// The almanac: days, four seasons and the first frost for Terrace Almanac.
// One year is 120 days (30 per season). The first frost falls on Winter Day 1
// (day 91) and kills every unharvested crop, so late squash is a real gamble.
export const DAYS_PER_SEASON = 30;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const FROST_DAY = 91;
export const YEAR_DAYS = 120;

/** Season name of an absolute year day (1-based), without touching the live calendar. */
export function seasonNameOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON))];
}

/** Day within its season (1..30) of an absolute year day (1-based). */
export function dayOfSeasonOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function createCalendar() {
  const cal = {
    day: 1,
    seasonIndex() {
      return Math.min(3, Math.floor((cal.day - 1) / DAYS_PER_SEASON));
    },
    seasonName() {
      return SEASONS[cal.seasonIndex()];
    },
    dayOfSeason() {
      return ((cal.day - 1) % DAYS_PER_SEASON) + 1;
    },
    daysToFrost() {
      return FROST_DAY - cal.day;
    },
    isFrostDay() {
      return cal.day === FROST_DAY;
    },
    isPastFrost() {
      return cal.day > FROST_DAY;
    },
    isYearOver() {
      return cal.day > YEAR_DAYS;
    },
    advance() {
      cal.day += 1;
    },
  };
  return cal;
}
