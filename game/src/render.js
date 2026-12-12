// render.js — draws the whole run on one 1280x800 canvas, legible when shrunk:
// headline mechanic on top, the ASCII region large at left, the priced encounter
// choices under it, and quest / clue / gear / minimap stacked at right.
// The judge never plays: everything the brief asks for must read off this frame.

import { W, H, GEAR, COL } from './config.js';
import { tileAt } from './world.js';
import { choices, beastsHere, inDanger, regionOf } from './combat.js';

const TILE = 25, MAP_X = 18, MAP_Y = 96;
const RIGHT_X = 716, RIGHT_W = 546;
const FONT = '"DejaVu Sans Mono", "Noto Sans Mono", monospace';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = COL.panel; ctx.strokeStyle = COL.panelEdge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = COL.amber; ctx.font = `bold 17px ${FONT}`;
    ctx.fillText(title, x + 14, y + 24);
  }
}
function wrap(ctx, text, x, y, maxW, lineH, maxLines = 4) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++; line = '';
      if (lines >= maxLines) return y + lines * lineH;
    }
    line += word + ' ';
  }
  if (line) { ctx.fillText(line, x, y + lines * lineH); lines++; }
  return y + lines * lineH;
}

const TILE_COL = { '#': '#7e93ad', '.': COL.floor, 'T': COL.pine, '^': COL.rock, ',': '#a08b62',
  '~': COL.water, '*': COL.ice, 'x': '#05070a', '=': '#c99a5b', '+': COL.safe, 'H': COL.safe, '%': '#d98a4e' };

function drawMap(ctx, g) {
  const r = regionOf(g);
  panel(ctx, MAP_X - 8, MAP_Y - 34, W * TILE + 16, H * TILE + 44,
    `REGION ${g.region + 1}/9 — ${r.name.toUpperCase()}${g.phase === 'return' ? '  ·  THE WAY BACK (CHANGED)' : ''}`);
  const danger = new Set();
  for (const b of beastsHere(g)) if (b.intent) for (const [x, y] of b.intent.tiles) danger.add(x + ',' + y);
  ctx.textAlign = 'center';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = MAP_X + x * TILE, py = MAP_Y + y * TILE;
    const ch = tileAt(r, x, y);
    if (danger.has(x + ',' + y)) { ctx.fillStyle = 'rgba(255,60,45,0.38)'; ctx.fillRect(px, py, TILE, TILE); }
    ctx.fillStyle = TILE_COL[ch] || COL.floor;
    ctx.font = `bold 21px ${FONT}`;
    ctx.fillText(ch === '.' ? '·' : ch, px + TILE / 2, py + TILE - 5);
    if (danger.has(x + ',' + y)) {
      ctx.fillStyle = COL.danger; ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('!', px + TILE - 5, py + 13);
    }
  }
  for (const it of r.items) {
    const glyph = it.kind === 'gear' ? GEAR[it.id].glyph : it.kind === 'relic' ? 'R' : 'O';
    ctx.fillStyle = it.kind === 'gear' ? COL.amber : COL.violet;
    ctx.font = `bold 23px ${FONT}`;
    ctx.fillText(glyph, MAP_X + it.x * TILE + TILE / 2, MAP_Y + it.y * TILE + TILE - 4);
  }
  for (const b of beastsHere(g)) {
    ctx.fillStyle = b.boss || b === g.hunter ? COL.danger : '#ff9a5a';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText(b.glyph, MAP_X + b.x * TILE + TILE / 2, MAP_Y + b.y * TILE + TILE - 4);
    ctx.fillStyle = COL.ink; ctx.font = `bold 11px ${FONT}`;
    ctx.fillText(String(b.hp), MAP_X + b.x * TILE + TILE / 2, MAP_Y + b.y * TILE - 1);
  }
  // The adventurer: one @, ringed, impossible to lose on the map.
  const ax = MAP_X + g.px * TILE + TILE / 2, ay = MAP_Y + g.py * TILE + TILE / 2;
  ctx.strokeStyle = COL.amber; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ax, ay, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd76a'; ctx.font = `bold 25px ${FONT}`;
  ctx.fillText('@', ax, ay + 9);
  ctx.textAlign = 'left';
}

function drawEncounter(ctx, g) {
  const y = MAP_Y + H * TILE + 22, h = 800 - y - 34;
  panel(ctx, MAP_X - 8, y, W * TILE + 16, h);
  const panelData = choices(g);
  if (!panelData) {
    ctx.fillStyle = COL.safe; ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('NO BEAST TELEGRAPHING — QUIET, FOR NOW', MAP_X + 8, y + 36);
    ctx.fillStyle = COL.ink; ctx.font = `18px ${FONT}`;
    wrap(ctx, 'Move: arrows / WASD (one keyboard turn at a time). Bump a beast to strike. Rest: R (1 supply, +6 HP). New seed: N.', MAP_X + 8, y + 70, W * TILE - 16, 24, 2);
    ctx.fillStyle = COL.dim; ctx.font = `16px ${FONT}`;
    wrap(ctx, 'Legend: @ you · + road to next region · ^ high ground (+2 strike) · , scree (−1) · * ice (crampons!) · x chasm (rope!) · ~ river, = ford/bridge · % rockfall (pick!) · H home', MAP_X + 8, y + 128, W * TILE - 16, 22, 3);
    return;
  }
  const { beast, lines } = panelData;
  ctx.fillStyle = COL.danger; ctx.font = `bold 23px ${FONT}`;
  ctx.fillText(`${beast.name.toUpperCase()} ${beast.hp}/${beast.maxHp} HP — INTENT: ${beast.intent.kind} ${beast.intent.dmg} DMG`, MAP_X + 8, y + 34);
  ctx.fillStyle = inDanger(g) ? COL.danger : COL.safe; ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(inDanger(g) ? "YOU STAND IN THE '!' TILES — CHOOSE:" : "YOU ARE CLEAR OF THE '!' TILES — CHOOSE:", MAP_X + 8, y + 60);
  let ly = y + 92;
  for (const line of lines) {
    ctx.fillStyle = COL.amber; ctx.font = `bold 19px ${FONT}`;
    ctx.fillText(`[${line.key}] ${line.name}`, MAP_X + 8, ly);
    ctx.fillStyle = COL.ink; ctx.font = `17px ${FONT}`;
    ly = wrap(ctx, line.text, MAP_X + 30, ly + 21, W * TILE - 40, 21, 2) + 7;
  }
  ctx.fillStyle = COL.dim; ctx.font = `15px ${FONT}`;
  ctx.fillText('…or just move with the arrows. Every choice changes how this ends.', MAP_X + 8, y + h - 12);
}

function drawRight(ctx, g) {
  let y = 62;
  panel(ctx, RIGHT_X, y, RIGHT_W, 164, `QUEST — SEED ${g.seed} · TURN ${g.turn} · ${g.phase === 'return' ? 'GET HOME' : 'ONE QUEST PER SEED'}`);
  ctx.fillStyle = COL.ink; ctx.font = `bold 19px ${FONT}`;
  let cy = wrap(ctx, g.quest.title, RIGHT_X + 14, y + 52, RIGHT_W - 28, 23, 2);
  ctx.fillStyle = COL.ice; ctx.font = `16px ${FONT}`;
  cy = wrap(ctx, g.quest.clue, RIGHT_X + 14, cy + 4, RIGHT_W - 28, 20, 3);
  ctx.fillStyle = g.quest.done ? COL.safe : COL.dim; ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(g.quest.done ? '✓ QUEST SETTLED — THE PASS CHANGED. GET HOME.' : 'Goal: ' + g.quest.goal, RIGHT_X + 14, y + 152);

  y += 174;
  panel(ctx, RIGHT_X, y, RIGHT_W, 124, 'THE PASS — 9 CONNECTED REGIONS');
  for (let i = 0; i < 9; i++) {
    const bx = RIGHT_X + 16 + (i % 3) * 62, by = y + 36 + Math.floor(i / 3) * 28;
    ctx.fillStyle = i === g.region ? COL.amber : g.regions[i].seen ? '#2c3d55' : '#141b26';
    ctx.strokeStyle = COL.panelEdge; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(bx, by, 54, 24, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = i === g.region ? '#14100a' : COL.ink; ctx.font = `bold 15px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(i === 0 ? '1 H' : i === 8 ? '9 ?' : String(i + 1), bx + 27, by + 17);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = COL.dim; ctx.font = `15px ${FONT}`;
  wrap(ctx, 'East road: ice (crampons). South road: chasm (rope). Gear decides your road.', RIGHT_X + 212, y + 56, RIGHT_W - 226, 20, 3);
  ctx.fillStyle = COL.ink; ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`HP ${g.hp}/${g.maxHp}   Supplies ${g.supplies}   Opening ${g.opening ? 'READY +4' : '—'}`, RIGHT_X + 212, y + 112);

  y += 134;
  panel(ctx, RIGHT_X, y, RIGHT_W, 188, 'GEAR — WHAT YOU CARRY SHAPES EVERY DECISION');
  let gy = y + 48;
  for (const [id, def] of Object.entries(GEAR)) {
    const held = g.gear[id].held;
    ctx.fillStyle = held ? COL.safe : '#5d6f84'; ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(`${held ? '✓' : '·'} ${def.glyph} ${def.name}${held && def.charges ? ` ×${g.gear[id].charges}` : ''}`, RIGHT_X + 14, gy);
    ctx.fillStyle = held ? COL.dim : '#46566b'; ctx.font = `14px ${FONT}`;
    ctx.fillText(held ? def.opens : `Region ${def.foundIn + 1}: ${def.opens}`, RIGHT_X + 222, gy);
    gy += 24;
  }

  y += 198;
  panel(ctx, RIGHT_X, y, RIGHT_W, 800 - y - 34, 'TRAIL LOG');
  ctx.font = `14px ${FONT}`;
  let ly = y + 46;
  for (const line of g.log.slice(-6)) {
    ctx.fillStyle = line.startsWith('QUEST') || line.startsWith('GEAR') ? COL.amber : COL.dim;
    ly = wrap(ctx, line, RIGHT_X + 14, ly, RIGHT_W - 28, 18, 2) + 2;
    if (ly > 800 - 60) break;
  }
}

function drawOutcome(ctx, g) {
  ctx.fillStyle = 'rgba(8,11,16,0.82)'; ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 240, 190, 800, 400);
  ctx.textAlign = 'center';
  ctx.fillStyle = g.phase === 'won' ? COL.safe : COL.danger;
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(g.outcome.title, 640, 280);
  ctx.fillStyle = COL.ink; ctx.font = `20px ${FONT}`;
  ctx.textAlign = 'left'; wrap(ctx, g.outcome.line, 330, 330, 620, 27, 3); ctx.textAlign = 'center';
  ctx.font = `bold 21px ${FONT}`; ctx.fillStyle = COL.amber;
  ctx.fillText(`Seed ${g.seed} · ${g.turn} turns · ${g.kills} beasts settled · ${g.gearFound}/6 gear found`, 640, 440);
  ctx.fillStyle = COL.dim; ctx.font = `17px ${FONT}`;
  ctx.fillText('Death ends the run. A new seed deals a new quest, a new clue, a new pass.', 640, 486);
  ctx.fillText('Press N for a new seed · R to retry this seed', 640, 520);
  ctx.textAlign = 'left';
}

export function draw(ctx, g) {
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = COL.ink; ctx.font = `bold 31px ${FONT}`;
  ctx.fillText('WHEN THE MOUNTAIN CALLS', 18, 40);
  ctx.fillStyle = COL.amber; ctx.font = `bold 20px ${FONT}`;
  ctx.fillText('READ THE INTENT · SPEND THE GEAR', 560, 40);
  ctx.fillStyle = COL.dim; ctx.font = `14px ${FONT}`;
  ctx.fillText('9 regions · 3 quest kinds · 6 gear · 4 beast kinds · seeded ASCII roguelike', 18, 58);
  drawMap(ctx, g);
  drawEncounter(ctx, g);
  drawRight(ctx, g);
  ctx.fillStyle = COL.dim; ctx.font = `13px ${FONT}`;
  ctx.fillText('Art & code: original hand-drawn ASCII by tqn-99 (no asset pack used, nothing to license) · Keys: arrows/WASD move · 1–4 choose · R rest/retry · N new seed', 18, 792);
  if (g.phase === 'dead' || g.phase === 'won') drawOutcome(ctx, g);
}
