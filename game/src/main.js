// Sprout Rush — the game itself. One job: own the state, run the loop,
// and turn input into planting, watering, harvesting and squashings.
import {
  CANVAS_W, CANVAS_H, DAY_SECONDS, SEASON_DAYS, START_HEARTS,
  PLAYER_SPEED, PLAYER_RADIUS, PANEL_LEFT_W, PANEL_RIGHT_W, HUD_TOP_H,
  HINT_H, CROPS, CROP_ORDER, START_SEEDS, MORNING_SEEDS, COMBO_WINDOW,
  COMBO_MAX,
} from './config.js';
import { mulberry32 } from './random.js';
import { createInput } from './input.js';
import {
  ensureAudio, setMuted, isMuted,
  sfxPlant, sfxWater, sfxHarvest, sfxSquish, sfxHurt, sfxBee,
  sfxDay, sfxGameOver, sfxClick, sfxWilt,
} from './audio.js';
import {
  createBeds, bedAtPoint, bedAtPlayer, bedCenter, isRipe,
  plantSeed, waterBed, clearBed, updateBeds,
  spawnPest, pestInterval, updatePests,
  spawnBee, updateBees,
  spawnParticles, spawnWaterDrops, updateParticles,
  addFloatText, updateFloatTexts, harvestValue,
} from './entities.js';
import { seasonOfDay } from './seasons.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';

const BEST_KEY = 'sprout-rush-best';

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // No storage, no problem.
  }
}

export function createState() {
  return {
    screen: 'title',
    time: 0,
    day: 1,
    dayLength: DAY_SECONDS,
    timeLeft: DAY_SECONDS,
    score: 0,
    coins: 0,
    hearts: START_HEARTS,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    seeds: { ...START_SEEDS },
    harvest: { tomato: 0, carrot: 0, sunflower: 0, pumpkin: 0 },
    harvestedTotal: 0,
    harvestedToday: 0,
    coinsToday: 0,
    pestsSquashed: 0,
    selectedSeed: 'tomato',
    beds: createBeds(),
    pests: [],
    bees: [],
    particles: [],
    floats: [],
    player: {
      x: CANVAS_W / 2,
      y: 420,
      facing: 1,
      moving: false,
      watering: 0,
    },
    pestTimer: 6,
    beeTimer: 4,
    hoverBed: null,
    toast: null,
    toastTimer: 0,
    hurtFlash: 0,
    daySummary: null,
    overReason: '',
    overWin: false,
    paused: false,
    bestScore: loadBest(),
    shot: null,
    rng: mulberry32((Date.now() % 2147483647) || 7),
  };
}

function setToast(state, message, seconds) {
  state.toast = message;
  state.toastTimer = seconds || 2.2;
}

function startGame(state) {
  const fresh = createState();
  fresh.bestScore = state.bestScore;
  Object.assign(state, fresh);
  state.screen = 'play';
  setToast(state, 'Day 1 — plant something, then keep it watered!', 3);
}

function endDay(state) {
  const seasonNow = seasonOfDay(state.day);
  if (state.day >= SEASON_DAYS) {
    finishSeason(state, true, '');
    return;
  }
  const nextSeason = seasonOfDay(state.day + 1);
  const seedsIn = Object.values(MORNING_SEEDS).reduce((a, b) => a + b, 0);
  state.daySummary = {
    day: state.day,
    harvested: state.harvestedToday,
    coins: state.coinsToday,
    seeds: seedsIn,
    seasonChanged: nextSeason.key !== seasonNow.key,
    newSeason: nextSeason.name,
    bonusCrop: CROPS[nextSeason.crop].name,
  };
  state.screen = 'dayend';
  sfxDay();
}

function nextDay(state) {
  state.day += 1;
  state.timeLeft = DAY_SECONDS;
  state.harvestedToday = 0;
  state.coinsToday = 0;
  for (const key of CROP_ORDER) state.seeds[key] += MORNING_SEEDS[key];
  state.pests = [];
  state.bees = [];
  state.screen = 'play';
  const season = seasonOfDay(state.day);
  setToast(state, `Day ${state.day} — ${season.name}! ${CROPS[season.crop].name} pays double today.`, 3);
}

function finishSeason(state, win, reason) {
  state.screen = 'over';
  state.overWin = win;
  state.overReason = reason;
  if (state.score > state.bestScore) {
    state.bestScore = state.score;
    saveBest(state.score);
  }
  sfxGameOver();
}

function loseHeart(state, reason) {
  state.hearts -= 1;
  state.hurtFlash = 0.5;
  sfxHurt();
  setToast(state, reason, 2.5);
  if (state.hearts <= 0) {
    finishSeason(state, false, reason);
  }
}

function useToolOnBed(state, bed) {
  const player = state.player;
  if (!bed) return;
  const c = bedCenter(bed.col, bed.row);
  if (!bed.crop) {
    const key = state.selectedSeed;
    if (state.seeds[key] <= 0) {
      setToast(state, `No ${CROPS[key].name} seeds left — tomorrow brings more!`, 2);
      return;
    }
    if (plantSeed(bed, key)) {
      state.seeds[key] -= 1;
      sfxPlant();
      spawnParticles(state.particles, c.x, c.y + 10, '#7ed957', 8, 60);
      addFloatText(state.floats, c.x, c.y - 20, `${CROPS[key].name} planted`, '#ffffff');
    }
    return;
  }
  if (bed.crop.wilted) {
    clearBed(bed);
    sfxClick();
    spawnParticles(state.particles, c.x, c.y, '#a9805a', 8, 50);
    setToast(state, 'Cleared the wilted crop — the bed is ready again.', 2);
    return;
  }
  if (isRipe(bed.crop)) {
    const key = bed.crop.key;
    const { coins, bonus } = harvestValue(key, state.day);
    if (state.comboTimer > 0) state.combo = Math.min(COMBO_MAX, state.combo + 1);
    else state.combo = 1;
    state.comboTimer = COMBO_WINDOW;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    const payout = coins * state.combo;
    state.score += payout;
    state.coins += payout;
    state.coinsToday += payout;
    state.harvest[key] += 1;
    state.harvestedTotal += 1;
    state.harvestedToday += 1;
    bed.crop = null;
    bed.moisture = Math.max(bed.moisture, 35);
    sfxHarvest(state.combo);
    spawnParticles(state.particles, c.x, c.y, CROPS[key].color, 14, 90);
    addFloatText(
      state.floats, c.x, c.y - 24,
      `+${payout}${bonus ? ' ★ season bonus!' : ''}${state.combo > 1 ? `  ×${state.combo} combo` : ''}`,
      '#ffc93c', true,
    );
    return;
  }
  // Growing crop: water it, unless the soil is already soaked.
  if (bed.moisture >= 95) {
    setToast(state, 'This bed is already soaked — save the water!', 1.6);
    return;
  }
  waterBed(bed);
  player.watering = 0.55;
  sfxWater();
  spawnWaterDrops(state.particles, c.x, c.y + 6, 10);
  addFloatText(state.floats, c.x, c.y - 20, 'Watered!', '#5db9e8');
}

function squashPest(state, pest) {
  state.pests = state.pests.filter((p) => p !== pest);
  state.pestsSquashed += 1;
  state.score += 5;
  state.coins += 5;
  state.coinsToday += 5;
  sfxSquish();
  spawnParticles(state.particles, pest.x, pest.y, '#7a4a21', 12, 80);
  addFloatText(state.floats, pest.x, pest.y - 16, '+5 squashed!', '#ffffff');
}

function nearestPest(state, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const pest of state.pests) {
    const d = Math.hypot(pest.x - x, pest.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = pest;
    }
  }
  return bestDist < 30 ? best : null;
}

function handleClick(state, click) {
  const pest = nearestPest(state, click.x, click.y);
  if (pest) {
    squashPest(state, pest);
    return;
  }
  const bed = bedAtPoint(state.beds, click.x, click.y);
  if (bed) useToolOnBed(state, bed);
}

function updatePlay(state, input, dt) {
  const player = state.player;
  // Movement.
  const mv = input.moveVector();
  player.moving = mv.x !== 0 || mv.y !== 0;
  if (mv.x !== 0) player.facing = mv.x > 0 ? 1 : -1;
  player.x += mv.x * PLAYER_SPEED * dt;
  player.y += mv.y * PLAYER_SPEED * dt;
  player.x = Math.max(PANEL_LEFT_W + 24, Math.min(CANVAS_W - PANEL_RIGHT_W - 24, player.x));
  player.y = Math.max(HUD_TOP_H + 26, Math.min(CANVAS_H - HINT_H - 22, player.y));
  if (player.watering > 0) player.watering = Math.max(0, player.watering - dt);

  // Seed selection.
  for (const key of CROP_ORDER) {
    if (input.wasPressed(`Digit${CROPS[key].seedKey}`)) {
      state.selectedSeed = key;
      sfxClick();
    }
  }

  // Hover + click.
  state.hoverBed = bedAtPoint(state.beds, input.mouseX, input.mouseY);
  if (input.clicked) handleClick(state, input.clicked);
  if (input.wasPressed('space')) {
    const bed = bedAtPlayer(state.beds, player.x, player.y);
    if (bed) useToolOnBed(state, bed);
  }
  // Squash by walking over a pest.
  for (const pest of [...state.pests]) {
    if (Math.hypot(pest.x - player.x, pest.y - player.y) < PLAYER_RADIUS + pest.radius - 2) {
      squashPest(state, pest);
    }
  }

  // Soil, crops, wilting.
  for (const event of updateBeds(state.beds, dt)) {
    if (event.type === 'wilted') {
      setToast(state, `A ${event.name} wilted — it went too long without water!`, 2.5);
      sfxWilt();
    } else if (event.type === 'withered') {
      setToast(state, `A ${event.name} withered away. Clear the bed and replant!`, 2.5);
    }
  }

  // Pests.
  state.pestTimer -= dt;
  if (state.pestTimer <= 0 && state.day >= 2) {
    state.pests.push(spawnPest(state.rng, state.day, state.beds));
    state.pestTimer = pestInterval(state.day) * (0.8 + state.rng() * 0.4);
  }
  for (const event of updatePests(state.pests, state.beds, dt, state.time)) {
    if (event.type === 'pestAte') {
      state.pests = state.pests.filter((p) => !p.eaten);
      if (event.ripe) {
        const article = /^[AEIOU]/i.test(event.pest) ? 'An' : 'A';
        loseHeart(state, `${article} ${event.pest.toLowerCase()} ate your ripe ${event.name}! One heart lost.`);
      } else {
        const article = /^[AEIOU]/i.test(event.pest) ? 'An' : 'A';
        setToast(state, `${article} ${event.pest.toLowerCase()} munched your ${event.name} before it ripened!`, 2.5);
      }
      break;
    }
  }
  state.pests = state.pests.filter((p) => !p.eaten);

  // Bees visit ripe sunflowers.
  state.beeTimer -= dt;
  if (state.beeTimer <= 0) {
    const bee = spawnBee(state.rng, state.beds);
    if (bee && state.bees.length < 2) state.bees.push(bee);
    state.beeTimer = 6 + state.rng() * 4;
  }
  for (const event of updateBees(state.bees, dt)) {
    if (event.type === 'beeBonus') {
      state.score += event.coins;
      state.coins += event.coins;
      state.coinsToday += event.coins;
      sfxBee();
      addFloatText(state.floats, event.x, event.y - 14, `Bee bonus +${event.coins}!`, '#ffc93c', true);
    }
  }
  state.bees = state.bees.filter((b) => b.life > 0);

  // Combo decay.
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }

  // Day timer.
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endDay(state);
  }
}

function updateShared(state, dt) {
  updateParticles(state.particles, dt);
  updateFloatTexts(state.floats, dt);
  if (state.toastTimer > 0) {
    state.toastTimer -= dt;
    if (state.toastTimer <= 0) state.toast = null;
  }
  if (state.hurtFlash > 0) state.hurtFlash = Math.max(0, state.hurtFlash - dt);
}

export function start() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const state = createState();
  state.shot = applyShot(state);

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    state.time += dt;

    if (input.anyKey || input.clicked) ensureAudio();

    if (input.wasPressed('KeyM')) {
      setMuted(!isMuted());
      setToast(state, isMuted() ? 'Sound off' : 'Sound on', 1.2);
    }

    if (state.screen === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed('space') || input.clicked) {
        sfxClick();
        startGame(state);
      }
    } else if (state.screen === 'play') {
      if (input.wasPressed('KeyP')) {
        state.paused = !state.paused;
        sfxClick();
      } else if (!state.paused && !state.shot) {
        updatePlay(state, input, dt);
      }
    } else if (state.screen === 'dayend') {
      if (input.wasPressed('Enter') || input.wasPressed('space')) {
        sfxClick();
        nextDay(state);
      }
    } else if (state.screen === 'over') {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter')) {
        sfxClick();
        startGame(state);
      }
    }

    updateShared(state, dt);
    drawGame(ctx, state, input);
    if (state.hurtFlash > 0) {
      ctx.fillStyle = `rgba(229,72,77,${state.hurtFlash * 0.35})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__sprout = {
    state,
    get screen() {
      return state.screen;
    },
  };
  window.__shotReady = true;
}

start();
