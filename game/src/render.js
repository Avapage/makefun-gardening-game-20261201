// Sprout Rush — rendering. One job: everything the player sees, drawn on
// one canvas: the garden, the gardener with the watering can, the HUD
// (score, hearts, day and season), the seed and harvest panels, the
// season calendar, and the title / day-end / game-over screens.
import {
  CANVAS_W, CANVAS_H, HUD_TOP_H, PANEL_LEFT_W, PANEL_RIGHT_W, HINT_H,
  BED_COLS, BED_ROWS, BED_W, BED_H, BED_GAP_X, BED_GAP_Y, GARDEN_X, GARDEN_Y,
  CROPS, CROP_ORDER, PALETTE, SEASON_DAYS,
} from './config.js';
import { bedRect, bedCenter, growthStage } from './entities.js';
import { calendarCells, seasonOfDay } from './seasons.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align, bold, stroke) {
  ctx.font = `${bold ? '800' : '600'} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(30,40,20,0.85)';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function soilColor(moisture) {
  // Dry soil is pale brown, wet soil dark and rich.
  const t = moisture / 100;
  const r = Math.round(138 - 46 * t);
  const g = Math.round(107 - 40 * t);
  const b = Math.round(74 - 34 * t);
  return `rgb(${r},${g},${b})`;
}

function drawCrop(ctx, def, stage, cx, cy, scale, time) {
  const s = scale || 1;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (stage === 0) {
    // Freshly sown: a little mound and two seed leaves.
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.ellipse(0, 6, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.sprout;
    ctx.beginPath();
    ctx.ellipse(-5, 0, 5, 3, -0.5, 0, Math.PI * 2);
    ctx.ellipse(5, 0, 5, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 1) {
    // Sprout: a short stem with young leaves.
    ctx.strokeStyle = def.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, -6);
    ctx.stroke();
    ctx.fillStyle = def.sprout;
    for (const a of [-0.7, 0, 0.7]) {
      ctx.beginPath();
      ctx.ellipse(Math.sin(a) * 9, -6 + Math.cos(a) * 3, 8, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 2) {
    // Growing: a bushy plant, crop-coloured hints showing through.
    ctx.fillStyle = def.leaf;
    for (const [ox, oy, r] of [[-12, 2, 11], [12, 2, 11], [0, -8, 13], [-6, -2, 10], [7, -3, 10]]) {
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    for (const [ox, oy] of [[-9, 0], [9, 1], [0, -6]]) {
      ctx.beginPath();
      ctx.arc(ox, oy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (def.key === 'sunflower') {
      ctx.strokeStyle = '#2f7d32';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 10);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(0, -20, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(0, -20, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 3) {
    // Ripe: the crop itself, big and unmistakable, with a soft glow.
    const pulse = 1 + Math.sin(time * 4) * 0.05;
    ctx.save();
    ctx.scale(pulse, pulse);
    if (def.key === 'tomato') {
      ctx.fillStyle = def.leaf;
      for (const [ox, oy, r] of [[-14, 4, 11], [14, 4, 11], [0, -6, 12]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = def.color;
      for (const [ox, oy] of [[-11, 6], [11, 7], [0, 2]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff8a80';
      ctx.beginPath();
      ctx.arc(-13, 3, 2.5, 0, Math.PI * 2);
      ctx.arc(9, 4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (def.key === 'carrot') {
      ctx.strokeStyle = def.leaf;
      ctx.lineWidth = 4;
      for (const a of [-0.6, -0.2, 0.2, 0.6]) {
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.quadraticCurveTo(Math.sin(a) * 14, -22, Math.sin(a) * 18, -26);
        ctx.stroke();
      }
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.lineTo(8, -4);
      ctx.lineTo(0, 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, 2);
      ctx.lineTo(5, 2);
      ctx.moveTo(-3, 8);
      ctx.lineTo(3, 8);
      ctx.stroke();
    } else if (def.key === 'sunflower') {
      ctx.strokeStyle = '#2f7d32';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.lineTo(0, -18);
      ctx.stroke();
      ctx.fillStyle = def.leaf;
      ctx.beginPath();
      ctx.ellipse(-12, -2, 10, 5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(12, -2, 10, 5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 17, -22 + Math.sin(a) * 17, 7, 4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7a4a12';
      ctx.beginPath();
      ctx.arc(0, -22, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d3a0e';
      for (const [ox, oy] of [[-4, -25], [4, -19], [0, -24], [-3, -18]]) {
        ctx.beginPath();
        ctx.arc(ox, oy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Pumpkin: a fat ribbed fruit on a vine.
      ctx.strokeStyle = def.leaf;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-16, 8);
      ctx.quadraticCurveTo(0, -6, 18, 6);
      ctx.stroke();
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.ellipse(0, 4, 20, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = def.dark;
      ctx.lineWidth = 2;
      for (const ox of [-10, 0, 10]) {
        ctx.beginPath();
        ctx.ellipse(ox, 4, 5, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#2f7d32';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.quadraticCurveTo(2, -18, 8, -18);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Wilted: brown, drooping, clearly dead.
    ctx.strokeStyle = '#8a6b3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.quadraticCurveTo(-8, -2, -14, 2);
    ctx.moveTo(0, 8);
    ctx.quadraticCurveTo(8, -4, 14, 0);
    ctx.stroke();
    ctx.fillStyle = '#a9805a';
    ctx.beginPath();
    ctx.ellipse(-12, 2, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(12, 0, 6, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGardener(ctx, player, time) {
  const bob = player.moving ? Math.sin(time * 12) * 2 : Math.sin(time * 2) * 0.8;
  ctx.save();
  ctx.translate(player.x, player.y + bob * 0.4);
  ctx.scale(1.3, 1.3);
  const flip = player.facing < 0 ? -1 : 1;
  ctx.scale(flip, 1);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and overalls.
  ctx.fillStyle = '#3b6ea5';
  ctx.fillRect(-9, 2, 7, 14);
  ctx.fillRect(2, 2, 7, 14);
  ctx.fillStyle = '#2f7d32';
  ctx.beginPath();
  ctx.roundRect(-11, -12, 22, 16, 5);
  ctx.fill();
  // Arms: one holds the watering can out front.
  ctx.strokeStyle = '#f2c184';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.lineTo(-16, 2);
  ctx.moveTo(8, -8);
  ctx.lineTo(16, 0);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f2c184';
  ctx.beginPath();
  ctx.arc(0, -20, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.ellipse(0, -26, 15, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -27, 8, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(-8, -28, 16, 2.5);
  // The watering can, always in hand, tipped while watering.
  const tilt = player.watering > 0 ? -0.55 : -0.12;
  ctx.save();
  ctx.translate(20, 2);
  ctx.rotate(tilt);
  ctx.fillStyle = '#4a90d9';
  ctx.beginPath();
  ctx.roundRect(-8, -6, 16, 13, 3);
  ctx.fill();
  ctx.fillStyle = '#2f6fb2';
  ctx.fillRect(-8, -8, 16, 3);
  ctx.strokeStyle = '#2f6fb2';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.lineTo(17, -7);
  ctx.moveTo(-8, -2);
  ctx.arc(-11, -2, 4, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#7ec8e3';
  ctx.beginPath();
  ctx.arc(18, -8, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawPest(ctx, pest, time) {
  ctx.save();
  ctx.translate(pest.x, pest.y);
  const def = pest.type === 'aphid'
    ? { body: '#7a4a21', belly: '#a06a35', leg: '#5d3a17' }
    : { body: '#8e6cc8', belly: '#b39ddb', leg: '#6a4a9e' };
  const wiggle = Math.sin(time * 10 + pest.wobble) * 2;
  // A pulsing red ring so a pest is spotted at a glance.
  ctx.strokeStyle = `rgba(229,72,77,${0.5 + Math.sin(time * 5 + pest.wobble) * 0.3})`;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, pest.radius * 0.85, pest.radius + 6, 7, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(0, pest.radius * 0.8, pest.radius, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.leg;
  ctx.lineWidth = 2;
  for (const s of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 5, 2);
    ctx.lineTo(s * 8, 8 + wiggle);
    ctx.stroke();
  }
  ctx.fillStyle = def.body;
  ctx.beginPath();
  ctx.ellipse(0, 0, pest.radius, pest.radius * 0.75, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.belly;
  ctx.beginPath();
  ctx.ellipse(0, 2, pest.radius * 0.6, pest.radius * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  if (pest.type === 'aphid') {
    ctx.strokeStyle = def.leg;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-10, -14);
    ctx.moveTo(6, -8);
    ctx.lineTo(10, -14);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#e8d5a8';
    ctx.beginPath();
    ctx.arc(4, -7, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(-5, -4, 1.8, 0, Math.PI * 2);
  ctx.arc(5, -4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBee(ctx, bee, time) {
  ctx.save();
  ctx.translate(bee.x, bee.y);
  const flap = Math.sin(time * 40) * 0.5;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-3, -7, 6, 3, -0.6 + flap, 0, Math.PI * 2);
  ctx.ellipse(3, -7, 6, 3, 0.6 - flap, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e2e2e';
  ctx.fillRect(-2, -5, 3, 10);
  ctx.fillRect(3, -4, 2, 8);
  ctx.restore();
}

function drawHud(ctx, state) {
  const season = seasonOfDay(state.day);
  // Top bar.
  ctx.fillStyle = 'rgba(46,61,35,0.92)';
  ctx.fillRect(0, 0, CANVAS_W, HUD_TOP_H);
  ctx.fillStyle = season.color;
  ctx.fillRect(0, HUD_TOP_H - 4, CANVAS_W, 4);
  // Hearts, top-left.
  for (let i = 0; i < 3; i++) {
    const x = 26 + i * 30;
    const y = 26;
    ctx.font = '800 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = i < state.hearts ? '#ff5b6a' : 'rgba(255,255,255,0.25)';
    ctx.fillText('♥', x, y);
    if (i < state.hearts) {
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 1;
      ctx.strokeText('♥', x, y);
    }
  }
  text(ctx, 'LIVES', 26, 50, 10, 'rgba(255,255,255,0.65)', 'left', true);
  // Score, top-centre.
  text(ctx, `SCORE  ${state.score}`, CANVAS_W / 2, 24, 30, '#ffffff', 'center', true, true);
  text(ctx, `${state.coins} coins`, CANVAS_W / 2, 50, 13, PALETTE.gold, 'center', true);
  // Day and season, top-right.
  text(ctx, `DAY ${state.day} / ${SEASON_DAYS}`, CANVAS_W - 24, 20, 20, '#ffffff', 'right', true, true);
  text(ctx, `${season.name}  •  ${Math.ceil(state.timeLeft)}s left`, CANVAS_W - 24, 46, 13, season.color, 'right', true);
  // Day timer bar under the top bar.
  const frac = Math.max(0, state.timeLeft / state.dayLength);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(PANEL_LEFT_W, HUD_TOP_H - 4, CANVAS_W - PANEL_LEFT_W - PANEL_RIGHT_W, 4);
  ctx.fillStyle = frac > 0.25 ? '#7ed957' : '#e5484d';
  ctx.fillRect(PANEL_LEFT_W, HUD_TOP_H - 4, (CANVAS_W - PANEL_LEFT_W - PANEL_RIGHT_W) * frac, 4);
}

function drawSeedPanel(ctx, state) {
  const x0 = 0;
  const y0 = HUD_TOP_H;
  ctx.fillStyle = 'rgba(38,52,30,0.88)';
  ctx.fillRect(x0, y0, PANEL_LEFT_W, CANVAS_H - HUD_TOP_H - HINT_H);
  text(ctx, 'SEED BAG', 16, y0 + 22, 14, '#ffffff', 'left', true);
  text(ctx, 'keys 1–4 to pick', 16, y0 + 42, 11, 'rgba(255,255,255,0.6)', 'left');
  let y = y0 + 66;
  for (const key of CROP_ORDER) {
    const def = CROPS[key];
    const selected = state.selectedSeed === key;
    const count = state.seeds[key];
    if (selected) {
      ctx.fillStyle = 'rgba(255,201,60,0.28)';
      roundRect(ctx, 10, y - 16, PANEL_LEFT_W - 20, 34, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      roundRect(ctx, 10, y - 16, PANEL_LEFT_W - 20, 34, 8);
      ctx.stroke();
    }
    // Seed key chip.
    ctx.fillStyle = selected ? PALETTE.gold : 'rgba(255,255,255,0.25)';
    roundRect(ctx, 14, y - 11, 20, 20, 5);
    ctx.fill();
    text(ctx, def.seedKey, 24, y, 12, '#2e3d23', 'center', true);
    // Crop dot.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(50, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, def.name, 64, y - 1, 14, '#ffffff', 'left', true);
    text(ctx, `×${count}`, PANEL_LEFT_W - 16, y - 1, 14, count > 0 ? '#ffffff' : '#e5484d', 'right', true);
    text(ctx, `${def.value}c · ${def.growSeconds}s`, 64, y + 13, 10, 'rgba(255,255,255,0.55)', 'left');
    y += 44;
  }
  // Harvest inventory.
  const hy = y + 8;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(12, hy, PANEL_LEFT_W - 24, 1);
  text(ctx, 'HARVEST', 16, hy + 22, 14, '#ffffff', 'left', true);
  let yy = hy + 46;
  for (const key of CROP_ORDER) {
    const def = CROPS[key];
    const n = state.harvest[key];
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(24, yy, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, def.name, 38, yy, 13, '#ffffff', 'left');
    text(ctx, `×${n}`, PANEL_LEFT_W - 16, yy, 13, '#ffffff', 'right', true);
    yy += 26;
  }
  text(ctx, `Total picked: ${state.harvestedTotal}`, 16, yy + 10, 12, PALETTE.gold, 'left', true);
  if (state.combo > 1) {
    text(ctx, `COMBO ×${state.combo}!`, 16, yy + 36, 18, PALETTE.gold, 'left', true, true);
  }
}

function drawCalendarPanel(ctx, state) {
  const x0 = CANVAS_W - PANEL_RIGHT_W;
  const y0 = HUD_TOP_H;
  ctx.fillStyle = 'rgba(38,52,30,0.88)';
  ctx.fillRect(x0, y0, PANEL_RIGHT_W, CANVAS_H - HUD_TOP_H - HINT_H);
  const season = seasonOfDay(state.day);
  text(ctx, 'SEASON CALENDAR', x0 + 14, y0 + 22, 13, '#ffffff', 'left', true);
  text(ctx, `${season.name} — ${CROPS[season.crop].name} pays ×2`, x0 + 14, y0 + 42, 11, season.color, 'left', true);
  const cells = calendarCells(state.day);
  const cw = 50;
  const ch = 42;
  const gap = 6;
  const ox = x0 + 14;
  const oy = y0 + 62;
  cells.forEach((cell, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = ox + col * (cw + gap);
    const y = oy + row * (ch + gap);
    ctx.fillStyle = cell.isPast ? 'rgba(255,255,255,0.10)' : cell.color;
    ctx.globalAlpha = cell.isPast ? 0.45 : 1;
    roundRect(ctx, x, y, cw, ch, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (cell.isToday) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, x, y, cw, ch, 7);
      ctx.stroke();
      ctx.fillStyle = '#2e3d23';
      ctx.beginPath();
      ctx.arc(x + cw - 8, y + 8, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, `${cell.day}`, x + cw / 2, y + ch / 2 - 6, 15, cell.isPast ? 'rgba(255,255,255,0.8)' : '#2e3d23', 'center', true);
    text(ctx, cell.seasonName.slice(0, 3), x + cw / 2, y + ch / 2 + 11, 9, cell.isPast ? 'rgba(255,255,255,0.7)' : 'rgba(46,61,35,0.8)', 'center', true);
  });
  const ly = oy + 4 * (ch + gap) + 12;
  text(ctx, 'Pests steal ripe crops!', x0 + 14, ly, 12, '#ff8a80', 'left', true);
  text(ctx, 'Squash them or click', x0 + 14, ly + 20, 11, 'rgba(255,255,255,0.7)', 'left');
  text(ctx, 'them. Dry beds wilt —', x0 + 14, ly + 38, 11, 'rgba(255,255,255,0.7)', 'left');
  text(ctx, 'keep the can busy.', x0 + 14, ly + 56, 11, 'rgba(255,255,255,0.7)', 'left');
  text(ctx, 'Sunflowers call bees:', x0 + 14, ly + 84, 11, 'rgba(255,255,255,0.7)', 'left');
  text(ctx, `+${10} coins a visit.`, x0 + 14, ly + 102, 11, PALETTE.gold, 'left', true);
}

function drawHintBar(ctx, state) {
  ctx.fillStyle = 'rgba(46,61,35,0.92)';
  ctx.fillRect(0, CANVAS_H - HINT_H, CANVAS_W, HINT_H);
  let hint = 'WASD / arrows — walk   •   Click a bed — plant / water / harvest   •   Space — use tool   •   1–4 — pick seed   •   P — pause   •   M — mute';
  if (state.screen === 'play' && state.hoverBed) {
    const bed = state.hoverBed;
    if (!bed.crop) hint = `Empty bed — click to plant ${CROPS[state.selectedSeed].name} (you hold ×${state.seeds[state.selectedSeed]})`;
    else if (bed.crop.wilted) hint = 'Wilted crop — click to clear the bed';
    else if (bed.crop.growth >= 1) hint = `${CROPS[bed.crop.key].name} is ripe — click to harvest!`;
    else if (bed.moisture <= 20) hint = `${CROPS[bed.crop.key].name} is thirsty — click to water it`;
    else hint = `${CROPS[bed.crop.key].name} growing ${Math.floor(bed.crop.growth * 100)}% — water keeps it growing`;
  }
  if (state.toast) {
    text(ctx, state.toast, CANVAS_W / 2, CANVAS_H - HINT_H / 2, 15, PALETTE.gold, 'center', true, true);
  } else {
    text(ctx, hint, CANVAS_W / 2, CANVAS_H - HINT_H / 2, 13, 'rgba(255,255,255,0.85)', 'center');
  }
}

function drawGarden(ctx, state, input) {
  const time = state.time;
  // Grass with a mown checker and scattered blades.
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 14; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? PALETTE.grassLight : PALETTE.grassDark;
      ctx.fillRect(
        PANEL_LEFT_W + col * ((CANVAS_W - PANEL_LEFT_W - PANEL_RIGHT_W) / 14),
        HUD_TOP_H + row * ((CANVAS_H - HUD_TOP_H - HINT_H) / 8),
        (CANVAS_W - PANEL_LEFT_W - PANEL_RIGHT_W) / 14 + 1,
        (CANVAS_H - HUD_TOP_H - HINT_H) / 8 + 1,
      );
    }
  }
  // Flower dots sprinkled on the grass (deterministic positions).
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 26; i++) {
    const fx = PANEL_LEFT_W + 30 + ((i * 137) % 880);
    const fy = HUD_TOP_H + 24 + ((i * 89) % 560);
    ctx.beginPath();
    ctx.arc(fx, fy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Beds.
  for (const bed of state.beds) {
    const r = bedRect(bed.col, bed.row);
    const hovered = state.hoverBed === bed;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    roundRect(ctx, r.x + 2, r.y + 4, r.w, r.h, 12);
    ctx.fill();
    ctx.fillStyle = soilColor(bed.moisture);
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = hovered ? PALETTE.gold : PALETTE.soilEdge;
    ctx.lineWidth = hovered ? 3.5 : 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.stroke();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (const fy of [r.y + 30, r.y + 60, r.y + 90]) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, fy);
      ctx.lineTo(r.x + r.w - 10, fy);
      ctx.stroke();
    }
    // Moisture sheen on wet beds.
    if (bed.moisture > 60) {
      ctx.fillStyle = `rgba(93,185,232,${0.10 + bed.waterFlash * 0.25})`;
      roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 9);
      ctx.fill();
    }
    // The crop itself, centred in the bed.
    if (bed.crop) {
      const c = bedCenter(bed.col, bed.row);
      const stage = growthStage(bed.crop);
      drawCrop(ctx, CROPS[bed.crop.key], stage, c.x, c.y + 8, 1.15, time);
      // Ripe crops glow and bounce a little so the eye finds them.
      if (stage === 3) {
        ctx.strokeStyle = `rgba(255,201,60,${0.55 + Math.sin(time * 4) * 0.25})`;
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 10);
        ctx.stroke();
      }
      // Growth bar under the plant.
      if (stage < 3) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        roundRect(ctx, c.x - 26, r.y + r.h - 14, 52, 6, 3);
        ctx.fill();
        ctx.fillStyle = bed.crop.wilted ? '#a9805a' : '#7ed957';
        roundRect(ctx, c.x - 26, r.y + r.h - 14, 52 * bed.crop.growth, 6, 3);
        ctx.fill();
      }
      // Thirst warning: a blue droplet over the bed.
      if (!bed.crop.wilted && bed.moisture <= 20 && stage < 3) {
        const dx = c.x + 52;
        const dy = r.y + 16;
        ctx.fillStyle = '#5db9e8';
        ctx.beginPath();
        ctx.moveTo(dx, dy - 8);
        ctx.quadraticCurveTo(dx + 7, dy + 2, dx, dy + 8);
        ctx.quadraticCurveTo(dx - 7, dy + 2, dx, dy - 8);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }
  // Pests, bees, particles, floating texts.
  for (const pest of state.pests) drawPest(ctx, pest, time);
  for (const bee of state.bees) drawBee(ctx, bee, time);
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, f.big ? 22 : 15, f.color, 'center', true, true);
  }
  ctx.globalAlpha = 1;
  // The gardener, watering can in hand.
  if (state.screen !== 'title') drawGardener(ctx, state.player, time);
}

function dimScreen(ctx) {
  ctx.fillStyle = 'rgba(20,30,16,0.62)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(255,248,231,0.97)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#2e3d23';
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

function drawTitle(ctx, state) {
  dimScreen(ctx);
  panel(ctx, 300, 110, 680, 470);
  text(ctx, 'SPROUT RUSH', 640, 168, 52, '#2e7d32', 'center', true);
  text(ctx, 'A gardening arcade — plant fast, water often, squash the aphids.', 640, 214, 17, '#5d4a2f', 'center');
  text(ctx, 'Grow tomatoes, carrots, sunflowers and pumpkins through', 640, 252, 15, '#2e3d23', 'center');
  text(ctx, 'Spring, Summer, Autumn and Winter. Each season pays double', 640, 276, 15, '#2e3d23', 'center');
  text(ctx, 'for its favourite crop — check the calendar, plant ahead.', 640, 300, 15, '#2e3d23', 'center');
  text(ctx, 'WASD / arrows — walk      Click — plant · water · harvest', 640, 348, 15, '#2e3d23', 'center', true);
  text(ctx, '1–4 — pick a seed      Space — use tool      R — restart', 640, 374, 15, '#2e3d23', 'center', true);
  text(ctx, 'Lose a heart when a pest eats a ripe crop.', 640, 408, 14, '#b3271e', 'center', true);
  text(ctx, 'Survive all 12 days — or lose all 3 hearts.', 640, 432, 14, '#b3271e', 'center', true);
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) text(ctx, 'PRESS ENTER TO START', 640, 508, 22, '#2e7d32', 'center', true, true);
  if (state.bestScore > 0) text(ctx, `Best score so far: ${state.bestScore}`, 640, 548, 14, '#5d4a2f', 'center', true);
}

function drawDayEnd(ctx, state) {
  dimScreen(ctx);
  const s = state.daySummary;
  panel(ctx, 390, 170, 500, 330);
  text(ctx, `DAY ${s.day} DONE!`, 640, 222, 40, '#2e7d32', 'center', true);
  text(ctx, `Harvested ${s.harvested} crops  •  +${s.coins} coins`, 640, 282, 18, '#2e3d23', 'center', true);
  text(ctx, `Morning delivery: +${s.seeds} seeds in your bag`, 640, 316, 16, '#2e3d23', 'center');
  if (s.seasonChanged) {
    text(ctx, `${s.newSeason} arrives — ${s.bonusCrop} now pays ×2!`, 640, 352, 16, '#b3271e', 'center', true);
  }
  text(ctx, `Score: ${state.score}   •   Hearts: ${'♥'.repeat(state.hearts)}${'♡'.repeat(3 - state.hearts)}`, 640, 396, 17, '#2e3d23', 'center', true);
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) text(ctx, 'PRESS ENTER FOR THE NEXT DAY', 640, 452, 18, '#2e7d32', 'center', true, true);
}

function drawGameOver(ctx, state) {
  dimScreen(ctx);
  panel(ctx, 330, 120, 620, 460);
  if (state.overWin) {
    text(ctx, 'SEASON COMPLETE!', 640, 178, 40, '#2e7d32', 'center', true);
    text(ctx, 'Twelve days of mud, sun and very good pumpkins.', 640, 222, 16, '#5d4a2f', 'center');
  } else {
    text(ctx, 'GAME OVER', 640, 178, 46, '#b3271e', 'center', true);
    text(ctx, state.overReason, 640, 224, 17, '#2e3d23', 'center', true);
  }
  text(ctx, 'FINAL SCORE', 640, 276, 15, '#5d4a2f', 'center', true);
  text(ctx, `${state.score}`, 640, 322, 64, '#2e7d32', 'center', true, true);
  text(ctx, `Days tended: ${state.day}   •   Crops harvested: ${state.harvestedTotal}`, 640, 382, 16, '#2e3d23', 'center');
  text(ctx, `Best combo: ×${state.bestCombo}   •   Pests squashed: ${state.pestsSquashed}`, 640, 410, 16, '#2e3d23', 'center');
  text(ctx, `Coins banked: ${state.coins}`, 640, 438, 16, '#2e3d23', 'center');
  if (state.score > state.bestScore && state.score > 0) {
    text(ctx, '★ NEW BEST SCORE! ★', 640, 472, 18, '#d99a06', 'center', true, true);
  }
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) text(ctx, 'PRESS R TO PLAY AGAIN', 640, 528, 20, '#2e7d32', 'center', true, true);
}

function drawPaused(ctx, state) {
  dimScreen(ctx);
  panel(ctx, 440, 280, 400, 130);
  text(ctx, 'PAUSED', 640, 322, 36, '#2e3d23', 'center', true);
  text(ctx, 'Press P to keep gardening', 640, 362, 15, '#5d4a2f', 'center');
}

export function drawGame(ctx, state, input) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawGarden(ctx, state, input);
  drawHud(ctx, state);
  drawSeedPanel(ctx, state);
  drawCalendarPanel(ctx, state);
  drawHintBar(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'dayend') drawDayEnd(ctx, state);
  else if (state.screen === 'over') drawGameOver(ctx, state);
  else if (state.paused) drawPaused(ctx, state);
}
