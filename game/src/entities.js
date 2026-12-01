// Sprout Rush — garden entities. One job: the living things in the beds
// (crops, pests, bees) plus the particles and floating score texts, and
// how each one changes over time.
import {
  BED_COLS, BED_ROWS, BED_W, BED_H, BED_GAP_X, BED_GAP_Y, GARDEN_X, GARDEN_Y,
  CROPS, MOISTURE_MAX, MOISTURE_DRY_RATE, MOISTURE_GROW_MIN,
  WILT_AFTER_DRY, WITHER_AFTER_WILT, PEST_TYPES, PEST_BASE_INTERVAL,
  PEST_MIN_INTERVAL, BEE_BONUS_COINS, SEASON_DAYS,
} from './config.js';
import { pickRandom, rangeRandom } from './random.js';
import { seasonOfDay } from './seasons.js';

export function bedRect(col, row) {
  return {
    x: GARDEN_X + col * (BED_W + BED_GAP_X),
    y: GARDEN_Y + row * (BED_H + BED_GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function bedCenter(col, row) {
  const r = bedRect(col, row);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

export function createBeds() {
  const beds = [];
  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLS; col++) {
      beds.push({
        col, row,
        crop: null, // { key, growth 0..1, drySeconds, wilted, witherSeconds }
        moisture: 55,
        waterFlash: 0,
      });
    }
  }
  return beds;
}

export function bedAtPoint(beds, x, y) {
  for (const bed of beds) {
    const r = bedRect(bed.col, bed.row);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return bed;
  }
  return null;
}

export function bedAtPlayer(beds, px, py) {
  let best = null;
  let bestDist = Infinity;
  for (const bed of beds) {
    const c = bedCenter(bed.col, bed.row);
    const dx = px - c.x;
    const dy = py - c.y;
    const d = dx * dx + dy * dy;
    if (d < bestDist) {
      bestDist = d;
      best = bed;
    }
  }
  // Only the bed the gardener is actually standing beside counts.
  return bestDist < 110 * 110 ? best : null;
}

// Growth stage 0..3 from growth 0..1: seed, sprout, growing, ripe.
export function growthStage(crop) {
  if (!crop) return -1;
  if (crop.wilted) return 4;
  if (crop.growth >= 1) return 3;
  if (crop.growth >= 0.55) return 2;
  if (crop.growth >= 0.18) return 1;
  return 0;
}

export function isRipe(crop) {
  return crop !== null && !crop.wilted && crop.growth >= 1;
}

export function plantSeed(bed, cropKey) {
  if (bed.crop) return false;
  bed.crop = { key: cropKey, growth: 0, drySeconds: 0, wilted: false, witherSeconds: 0 };
  return true;
}

export function waterBed(bed) {
  bed.moisture = MOISTURE_MAX;
  bed.waterFlash = 0.6;
}

// One tick of soil and crop life. Returns events the main loop turns into
// toasts, sounds and score changes.
export function updateBeds(beds, dt) {
  const events = [];
  for (const bed of beds) {
    if (bed.waterFlash > 0) bed.waterFlash = Math.max(0, bed.waterFlash - dt);
    bed.moisture = Math.max(0, bed.moisture - MOISTURE_DRY_RATE * dt);
    const crop = bed.crop;
    if (!crop) continue;
    if (crop.wilted) {
      crop.witherSeconds += dt;
      if (crop.witherSeconds >= WITHER_AFTER_WILT) {
        const name = CROPS[crop.key].name;
        bed.crop = null;
        events.push({ type: 'withered', name });
      }
      continue;
    }
    if (bed.moisture > MOISTURE_GROW_MIN) {
      crop.drySeconds = 0;
      const def = CROPS[crop.key];
      crop.growth = Math.min(1, crop.growth + dt / def.growSeconds);
    } else {
      crop.drySeconds += dt;
      if (crop.drySeconds >= WILT_AFTER_DRY) {
        crop.wilted = true;
        crop.witherSeconds = 0;
        events.push({ type: 'wilted', name: CROPS[crop.key].name });
      }
    }
  }
  return events;
}

export function clearBed(bed) {
  bed.crop = null;
  bed.moisture = Math.max(bed.moisture, 30);
}

// --- Pests ---------------------------------------------------------------

export function spawnPest(rng, day, beds) {
  const fromLeft = rng() < 0.5;
  const type = rng() < 0.62 ? 'aphid' : 'slug';
  // Aphids hunt a ripe or nearly ripe crop; slugs take whatever is green.
  const targets = beds.filter((b) => b.crop && !b.crop.wilted && (type === 'slug' || b.crop.growth >= 0.55));
  const garden = targets.length > 0 ? pickRandom(rng, targets) : pickRandom(rng, beds);
  const c = bedCenter(garden.col, garden.row);
  const y = rangeRandom(rng, GARDEN_Y + 20, GARDEN_Y + BED_ROWS * (BED_H + BED_GAP_Y));
  return {
    type,
    x: fromLeft ? GARDEN_X - 30 : GARDEN_X + BED_COLS * (BED_W + BED_GAP_X) + 10,
    y,
    target: c,
    speed: PEST_TYPES[type].speed * (1 + day * 0.04),
    radius: PEST_TYPES[type].radius,
    wobble: rangeRandom(rng, 0, Math.PI * 2),
    eaten: false,
  };
}

export function pestInterval(day) {
  return Math.max(PEST_MIN_INTERVAL, PEST_BASE_INTERVAL - day * 0.45);
}

export function updatePests(pests, beds, dt, time) {
  const events = [];
  for (const pest of pests) {
    const dx = pest.target.x - pest.x;
    const dy = pest.target.y - pest.y;
    const dist = Math.hypot(dx, dy) || 1;
    const wob = Math.sin(time * 3 + pest.wobble) * 12;
    pest.x += (dx / dist) * pest.speed * dt;
    pest.y += (dy / dist) * pest.speed * dt + wob * dt * 0.4;
    if (dist < 26) {
      const bed = beds.find((b) => {
        const c = bedCenter(b.col, b.row);
        return Math.hypot(c.x - pest.target.x, c.y - pest.target.y) < 4;
      });
      if (bed && bed.crop) {
        const name = CROPS[bed.crop.key].name;
        const ripe = isRipe(bed.crop);
        bed.crop = null;
        pest.eaten = true;
        events.push({ type: 'pestAte', pest: PEST_TYPES[pest.type].name, name, ripe });
      } else {
        pest.eaten = true;
      }
    }
  }
  return events;
}

// --- Bees ----------------------------------------------------------------

export function spawnBee(rng, beds) {
  const ripe = beds.filter((b) => b.crop && b.crop.key === 'sunflower' && isRipe(b.crop));
  if (ripe.length === 0) return null;
  const c = bedCenter(pickRandom(rng, ripe).col, pickRandom(rng, ripe).row);
  return {
    x: c.x + rangeRandom(rng, -40, 40),
    y: c.y - 30,
    cx: c.x,
    cy: c.y - 34,
    angle: rangeRandom(rng, 0, Math.PI * 2),
    radius: rangeRandom(rng, 22, 34),
    speed: rangeRandom(rng, 1.6, 2.4),
    life: 5,
    paid: false,
  };
}

export function updateBees(bees, dt) {
  const events = [];
  for (const bee of bees) {
    bee.angle += bee.speed * dt;
    bee.x = bee.cx + Math.cos(bee.angle) * bee.radius;
    bee.y = bee.cy + Math.sin(bee.angle * 2) * 10;
    bee.life -= dt;
    if (bee.life <= 2.5 && !bee.paid) {
      bee.paid = true;
      events.push({ type: 'beeBonus', coins: BEE_BONUS_COINS, x: bee.x, y: bee.y });
    }
  }
  return events;
}

// --- Particles and floating texts ---------------------------------------

export function spawnParticles(list, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.8);
    list.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 30,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

export function spawnWaterDrops(list, x, y, count) {
  for (let i = 0; i < count; i++) {
    list.push({
      x: x + (Math.random() - 0.5) * 46,
      y: y - 14 - Math.random() * 26,
      vx: (Math.random() - 0.5) * 12,
      vy: 90 + Math.random() * 60,
      life: 0.5,
      maxLife: 0.5,
      color: '#5db9e8',
      size: 2.5,
    });
  }
}

export function updateParticles(list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    p.life -= dt;
    if (p.life <= 0) list.splice(i, 1);
  }
}

export function addFloatText(list, x, y, text, color, big) {
  list.push({ x, y, text, color, life: 1.4, maxLife: 1.4, big: !!big });
}

export function updateFloatTexts(list, dt) {
  for (let i = list.length - 1; i >= 0; i--) {
    const f = list[i];
    f.y -= 34 * dt;
    f.life -= dt;
    if (f.life <= 0) list.splice(i, 1);
  }
}

// The season's bonus crop pays double at harvest.
export function harvestValue(cropKey, day) {
  const def = CROPS[cropKey];
  const bonus = seasonOfDay(day).crop === cropKey;
  return { coins: bonus ? def.value * 2 : def.value, bonus };
}

export function seasonDayCount() {
  return SEASON_DAYS;
}
