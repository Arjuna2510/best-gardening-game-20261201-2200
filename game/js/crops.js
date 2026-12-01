// Crop definitions for Sunpetal Acres: every crop's schedule, price and look.
// days = watered nights needed to reach harvest. sell doubles in the bonus season.
export const CROPS = [
  {
    id: 'sunberry', name: 'Sunberry', days: 2, cost: 3, sell: 8,
    bonusSeason: 'Spring', bonusNote: 'Spring x2',
    leaf: '#3f9e4d', fruit: '#e5484d', fruitDark: '#b3272e',
    blurb: 'Fast red berries, loves spring sun.',
  },
  {
    id: 'lettuce', name: 'Dew Lettuce', days: 2, cost: 2, sell: 6,
    bonusSeason: 'Spring', bonusNote: 'Spring x2',
    leaf: '#8fce6e', fruit: '#cde8a3', fruitDark: '#7fae56',
    blurb: 'Crisp pale leaves, quick to pick.',
  },
  {
    id: 'carrot', name: 'Cloud Carrot', days: 3, cost: 4, sell: 12,
    bonusSeason: 'Summer', bonusNote: 'Summer x2',
    leaf: '#57a34a', fruit: '#f28c28', fruitDark: '#c96a12',
    blurb: 'Sweet orange roots under feathery tops.',
  },
  {
    id: 'pepper', name: 'Ember Pepper', days: 3, cost: 5, sell: 15,
    bonusSeason: 'Summer', bonusNote: 'Summer x2',
    leaf: '#2f7d3a', fruit: '#d9381e', fruitDark: '#9c1f10',
    blurb: 'Hot red peppers, happiest in summer.',
  },
  {
    id: 'squash', name: 'Star Squash', days: 4, cost: 6, sell: 20,
    bonusSeason: 'Autumn', bonusNote: 'Autumn x2',
    leaf: '#4c8a3f', fruit: '#f5c542', fruitDark: '#d19a1a',
    blurb: 'Golden star squash, an autumn prize.',
  },
  {
    id: 'melon', name: 'Moonmelon', days: 5, cost: 8, sell: 30,
    bonusSeason: 'Winter', bonusNote: 'Winter x2',
    leaf: '#3a7d44', fruit: '#b9d98a', fruitDark: '#7ba05a',
    blurb: 'Slow pale melon, worth the wait.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 10;
export const FESTIVAL_DAY = 30; // end of Autumn: the Harvest Festival judges the season
export const FESTIVAL_TARGET = 200;
export const WATER_MAX = 10;
export const START_COINS = 30;

/** Season name for a day number (1-based, day 1..40). */
export function seasonOf(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / SEASON_DAYS))];
}

/** Day within its season, 1..10. */
export function dayInSeason(day) {
  return ((day - 1) % SEASON_DAYS) + 1;
}

/** Sell price of a crop on a given day (doubled in its bonus season). */
export function sellPrice(crop, day) {
  return seasonOf(day) === crop.bonusSeason ? crop.sell * 2 : crop.sell;
}
