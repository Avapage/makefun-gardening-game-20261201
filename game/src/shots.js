// Sprout Rush — screenshot scenes. One job: read #shot= (or ?shot=) from
// the page URL and build one fixed, seeded garden for it, so the
// screenshots are reproducible renders of the game's own code.
import { CROPS, CROP_ORDER, SEASON_DAYS } from './config.js';
import { mulberry32, intRandom, pickRandom } from './random.js';
import { bedCenter } from './entities.js';

// Shot names: title, day (mid-game), late (dense late game), over.
export function shotName() {
  const fromHash = /[#&]shot=([a-z]+)/.exec(window.location.hash || '');
  if (fromHash) return fromHash[1];
  const params = new URLSearchParams(window.location.search || '');
  return params.get('shot') || null;
}

function plantBed(state, col, row, cropKey, growth, moisture) {
  const bed = state.beds.find((b) => b.col === col && b.row === row);
  if (!bed) return;
  bed.crop = { key: cropKey, growth, drySeconds: 0, wilted: false, witherSeconds: 0 };
  bed.moisture = moisture;
}

// Fill the beds with a believable mid-game mix: every crop, every stage.
function fillGarden(state, rng, day, dense) {
  const stages = dense ? [0.1, 0.35, 0.7, 1, 1, 1] : [0.05, 0.3, 0.6, 0.85, 1, 1];
  const keys = CROP_ORDER;
  let i = 0;
  for (const bed of state.beds) {
    const key = keys[i % keys.length];
    const growth = stages[intRandom(rng, 0, stages.length - 1)];
    const moisture = growth >= 1 ? intRandom(rng, 45, 95) : intRandom(rng, 25, 100);
    plantBed(state, bed.col, bed.row, key, growth, moisture);
    i++;
  }
  // A couple of empty beds keep it looking played, not staged.
  if (!dense) {
    const empty = state.beds[3];
    empty.crop = null;
    empty.moisture = 40;
    state.beds[17].crop = null;
    state.beds[17].moisture = 70;
  }
  // One thirsty bed and one wilted bed tell the watering story.
  const thirsty = state.beds[6];
  if (thirsty.crop) {
    thirsty.crop.growth = 0.5;
    thirsty.moisture = 8;
  }
  if (dense) {
    const wilted = state.beds[13];
    if (wilted.crop) {
      wilted.crop.wilted = true;
      wilted.crop.growth = 0.4;
    }
  }
}

function addShotPests(state, rng, count, day) {
  for (let i = 0; i < count; i++) {
    const fromLeft = i % 2 === 0;
    const type = i % 3 === 0 ? 'slug' : 'aphid';
    const targets = state.beds.filter((b) => b.crop && b.crop.growth >= 0.55);
    const bed = targets.length > 0 ? pickRandom(rng, targets) : state.beds[0];
    const c = bedCenter(bed.col, bed.row);
    state.pests.push({
      type,
      x: fromLeft ? c.x - 180 - i * 40 : c.x + 170 + i * 30,
      y: c.y + (i % 2 === 0 ? -24 : 30),
      target: c,
      speed: 30,
      radius: type === 'slug' ? 16 : 14,
      wobble: i * 1.3,
      eaten: false,
    });
  }
}

function addShotBees(state, rng, count) {
  for (let i = 0; i < count; i++) {
    const suns = state.beds.filter((b) => b.crop && b.crop.key === 'sunflower' && b.crop.growth >= 1);
    if (suns.length === 0) return;
    const c = bedCenter(pickRandom(rng, suns).col, pickRandom(rng, suns).row);
    state.bees.push({
      x: c.x, y: c.y - 34, cx: c.x, cy: c.y - 34,
      angle: i * 2.1, radius: 26 + i * 6, speed: 2, life: 4.5, paid: true,
    });
  }
}

// Apply a shot scene to a fresh state. Returns the shot name, or null
// when the URL names no shot.
export function applyShot(state) {
  const name = shotName();
  if (!name) return null;
  const rng = mulberry32(7);
  state.screen = 'play';
  state.paused = false;
  if (name === 'title') {
    fillGarden(state, rng, 1, false);
    state.day = 1;
    state.timeLeft = 42;
    state.score = 0;
    state.coins = 0;
    state.screen = 'title';
    return name;
  }
  if (name === 'day') {
    state.day = 3;
    state.timeLeft = 31;
    state.score = 240;
    state.coins = 240;
    state.hearts = 3;
    state.selectedSeed = 'carrot';
    state.seeds = { tomato: 4, carrot: 5, sunflower: 2, pumpkin: 1 };
    state.harvest = { tomato: 6, carrot: 3, sunflower: 2, pumpkin: 0 };
    state.harvestedTotal = 11;
    state.combo = 2;
    state.comboTimer = 2.5;
    fillGarden(state, rng, 3, false);
    state.player.x = 640;
    state.player.y = 380;
    state.player.facing = 1;
    state.player.watering = 0.4;
    addShotPests(state, rng, 1, 3);
    addShotBees(state, rng, 1);
    return name;
  }
  if (name === 'late') {
    state.day = 9;
    state.timeLeft = 18;
    state.score = 1180;
    state.coins = 1180;
    state.hearts = 2;
    state.selectedSeed = 'pumpkin';
    state.seeds = { tomato: 2, carrot: 1, sunflower: 3, pumpkin: 2 };
    state.harvest = { tomato: 18, carrot: 12, sunflower: 7, pumpkin: 4 };
    state.harvestedTotal = 41;
    state.combo = 4;
    state.comboTimer = 3.1;
    state.bestCombo = 4;
    state.pestsSquashed = 9;
    fillGarden(state, rng, 9, true);
    state.player.x = 700;
    state.player.y = 300;
    state.player.facing = -1;
    state.player.watering = 0.5;
    addShotPests(state, rng, 3, 9);
    addShotBees(state, rng, 2);
    return name;
  }
  if (name === 'over') {
    state.day = 9;
    state.timeLeft = 0;
    state.score = 1240;
    state.coins = 1240;
    state.hearts = 0;
    state.harvestedTotal = 43;
    state.bestCombo = 5;
    state.pestsSquashed = 11;
    state.overWin = false;
    state.overReason = 'An aphid ate your last ripe pumpkin — the garden is lost.';
    fillGarden(state, rng, 9, true);
    state.screen = 'over';
    return name;
  }
  return null;
}
