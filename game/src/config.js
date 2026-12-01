// Sprout Rush — tuning, crops and seasons. One job: every number the
// garden runs on lives here, so balancing never touches game logic.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// HUD geometry: top bar, left seed panel, right calendar panel, garden in
// the middle, hint bar along the bottom.
export const HUD_TOP_H = 62;
export const PANEL_LEFT_W = 196;
export const PANEL_RIGHT_W = 188;
export const HINT_H = 34;

// Garden grid: 5 beds across, 4 down.
export const BED_COLS = 5;
export const BED_ROWS = 4;
export const BED_W = 158;
export const BED_H = 118;
export const BED_GAP_X = 16;
export const BED_GAP_Y = 14;
export const GARDEN_X = PANEL_LEFT_W + 14;
export const GARDEN_Y = HUD_TOP_H + 16;

// A day lasts this long in real seconds; the season is 12 days.
export const DAY_SECONDS = 50;
export const SEASON_DAYS = 12;
export const START_HEARTS = 3;

export const PLAYER_SPEED = 265;
export const PLAYER_RADIUS = 17;

// Growth is in seconds of watered time. A crop only grows while its bed
// holds moisture; dry soil stalls it, and a long dry spell wilts it.
export const MOISTURE_MAX = 100;
export const MOISTURE_DRY_RATE = 1.15;
export const MOISTURE_GROW_MIN = 18;
export const WILT_AFTER_DRY = 14;
export const WITHER_AFTER_WILT = 9;

// Pests get faster and more frequent as the season wears on.
export const PEST_BASE_INTERVAL = 8.5;
export const PEST_MIN_INTERVAL = 3.2;
export const PEST_SQUISH_COINS = 5;
export const BEE_BONUS_COINS = 10;

// Harvesting quickly in a row builds a combo that multiplies the payout.
export const COMBO_WINDOW = 4;
export const COMBO_MAX = 5;

// Four crops, each with its own schedule, payout and favourite season.
// The season's crop pays double — the calendar shows which one it is.
export const CROPS = {
  tomato: {
    key: 'tomato', name: 'Tomato', growSeconds: 18, value: 10,
    season: 'summer', seedKey: '1', color: '#e5484d', dark: '#b3271e',
    leaf: '#3f9e4d', sprout: '#7ed957',
  },
  carrot: {
    key: 'carrot', name: 'Carrot', growSeconds: 26, value: 20,
    season: 'autumn', seedKey: '2', color: '#f5821f', dark: '#c25e0b',
    leaf: '#4caf50', sprout: '#8bd450',
  },
  sunflower: {
    key: 'sunflower', name: 'Sunflower', growSeconds: 34, value: 30,
    season: 'spring', seedKey: '3', color: '#ffc93c', dark: '#d99a06',
    leaf: '#3e9b4f', sprout: '#a5d84f',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Pumpkin', growSeconds: 46, value: 50,
    season: 'winter', seedKey: '4', color: '#ff8c42', dark: '#d96a1e',
    leaf: '#2f7d32', sprout: '#7cc24a',
  },
};
export const CROP_ORDER = ['tomato', 'carrot', 'sunflower', 'pumpkin'];

// The season is four blocks of three days. Each block favours one crop.
export const SEASONS = [
  { key: 'spring', name: 'Spring', days: [1, 2, 3], color: '#7ed957', dark: '#3f7d2c', crop: 'sunflower', sky: '#bfe8a8' },
  { key: 'summer', name: 'Summer', days: [4, 5, 6], color: '#ffc93c', dark: '#a67c00', crop: 'tomato', sky: '#ffe9a8' },
  { key: 'autumn', name: 'Autumn', days: [7, 8, 9], color: '#f5821f', dark: '#9c4a08', crop: 'carrot', sky: '#f7c489' },
  { key: 'winter', name: 'Winter', days: [10, 11, 12], color: '#7ec8e3', dark: '#2b6d8f', crop: 'pumpkin', sky: '#cfe8f5' },
];

// Seeds the gardener starts with, and the morning delivery each new day.
export const START_SEEDS = { tomato: 6, carrot: 4, sunflower: 3, pumpkin: 2 };
export const MORNING_SEEDS = { tomato: 2, carrot: 1, sunflower: 1, pumpkin: 0 };

// Pests: aphids hunt ripe crops, slugs eat anything green.
export const PEST_TYPES = {
  aphid: { name: 'Aphid', speed: 42, radius: 14, color: '#7a4a21', eats: 'ripe' },
  slug: { name: 'Slug', speed: 26, radius: 16, color: '#8e6cc8', eats: 'any' },
};

// Palette for the garden itself.
export const PALETTE = {
  grassLight: '#79c25f',
  grassDark: '#6ab152',
  path: '#d9c08a',
  soilDry: '#8a6b4a',
  soilWet: '#5d4128',
  soilEdge: '#4a3420',
  fence: '#a9805a',
  wood: '#8b5e34',
  cream: '#fff8e7',
  ink: '#2e3d23',
  red: '#e5484d',
  gold: '#ffc93c',
};
