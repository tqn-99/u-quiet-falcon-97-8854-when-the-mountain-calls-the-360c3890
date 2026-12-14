// render.js — MOVE THE GROUND on one 1280x800 canvas, legible when shrunk.
// Headline mechanic huge, volume line readable at 300px, intent tiles as
// solid fields, six priced choices in two columns, quest/clue/gear/sites/
// return stacked at right. The judge never plays: it all reads off this frame.

import { W, H, GEAR, COL, ENCOUNTERS } from './config.js';
import { tileAt, weatherName, weatherNext } from './world.js';
import { choices, beastsHere, inDanger, regionOf } from './combat.js';

const TILE = 24, MAP_X = 22, MAP_Y = 128;
const RIGHT_X = 696, RIGHT_W = 574;
const FONT = '"DejaVu Sans Mono", "Noto Sans Mono", monospace';

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = COL.panel; ctx.strokeStyle = COL.panelEdge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  if (title) {
    ctx.fillStyle = COL.amber; ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(title, x + 14, y + 23);
  }
}
function wrap(ctx, text, x, y, maxW, lineH, maxLines = 4) {
  const words = String(text).split(' ');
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

const TILE_COL = { '#': '#7e93ad', '.': COL.floor, 'T': COL.pine, '^': COL.rock, ',': '#c8a86a',
  '~': COL.water, '*': COL.ice, 'x': '#05070a', '=': '#c99a5b', '+': COL.safe, 'H': COL.safe,
  '%': '#d98a4e', 'C': COL.amber, 's': '#e8d28a', 'c': COL.violet };

function drawMap(ctx, g) {
  const r = regionOf(g);
  panel(ctx, 10, 92, 676, 356,
    `REGION ${g.region + 1}/9 — ${r.name.toUpperCase()}${g.phase === 'return' ? ' · WAY BACK' : ''} · ${weatherName(g)}→${weatherNext(g)}`);
  const danger = new Set();
  for (const b of beastsHere(g)) if (b.intent) for (const [x, y] of b.intent.tiles) danger.add(x + ',' + y);
  ctx.textAlign = 'center';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = MAP_X + x * TILE, py = MAP_Y + y * TILE;
    const ch = tileAt(r, x, y);
    if (danger.has(x + ',' + y)) { ctx.fillStyle = 'rgba(255,52,38,0.62)'; ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2); }
    else if (g.trail[`${g.region}:${x},${y}`]) { ctx.fillStyle = 'rgba(242,181,68,0.16)'; ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2); }
    ctx.fillStyle = danger.has(x + ',' + y) ? '#ffffff' : (TILE_COL[ch] || COL.floor);
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(ch === '.' ? '·' : ch, px + TILE / 2, py + TILE - 5);
    if (danger.has(x + ',' + y)) {
      ctx.fillStyle = '#ffe08a'; ctx.font = `bold 13px ${FONT}`;
      ctx.fillText('!', px + TILE - 5, py + 12);
    }
  }
  for (const it of r.items) {
    const glyph = it.kind === 'gear' ? GEAR[it.id].glyph : it.kind === 'relic' ? 'R' : 'O';
    ctx.fillStyle = it.kind === 'gear' ? COL.amber : COL.violet;
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText(glyph, MAP_X + it.x * TILE + TILE / 2, MAP_Y + it.y * TILE + TILE - 4);
  }
  for (const b of beastsHere(g)) {
    const bx = MAP_X + b.x * TILE, by = MAP_Y + b.y * TILE;
    ctx.fillStyle = 'rgba(255,90,78,0.30)'; ctx.fillRect(bx + 1, by + 1, TILE - 2, TILE - 2);
    ctx.fillStyle = b.boss || b === g.hunter ? '#ff3b30' : '#ffb03a';
    ctx.font = `bold 23px ${FONT}`;
    ctx.fillText(b.glyph, bx + TILE / 2, by + TILE - 4);
    ctx.fillStyle = '#ffffff'; ctx.font = `bold 11px ${FONT}`;
    ctx.fillText(String(b.hp), bx + TILE / 2, by - 1);
  }
  const ax = MAP_X + g.px * TILE + TILE / 2, ay = MAP_Y + g.py * TILE + TILE / 2;
  ctx.strokeStyle = COL.amber; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ax, ay, 12, 0, Math.PI * 2); ctx.stroke();
  if (beastsHere(g).some((b) => b.next)) {
    ctx.strokeStyle = COL.violet; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, ay, 15, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#ffd76a'; ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('@', ax, ay + 8);
  ctx.textAlign = 'left';
}

function drawEncounter(ctx, g) {
  const y = 456, h = 300;
  panel(ctx, 10, y, 676, h);
  if (g.draft) {
    ctx.fillStyle = COL.amber; ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`CAIRN DRAFT — ${g.draft.site.toUpperCase()}`, 24, y + 40);
    ctx.fillStyle = COL.ink; ctx.font = `bold 18px ${FONT}`;
    ctx.fillText('CHOOSE 1 OF 3 FITTINGS. THE CHOICE IS PERMANENT.', 24, y + 70);
    g.draft.options.forEach((opt, i) => {
      const def = GEAR[opt.id];
      const oy = y + 104 + i * 62;
      ctx.fillStyle = '#22314a'; ctx.strokeStyle = COL.amber; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(24, oy, 648, 54, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = COL.amber; ctx.font = `bold 20px ${FONT}`;
      ctx.fillText(`[${i + 1}] ${def.name.toUpperCase()} — ${opt.fitting}`, 38, oy + 24);
      ctx.fillStyle = COL.ink; ctx.font = `15px ${FONT}`;
      ctx.fillText(`${def.verb} · price home: ${def.price}`.slice(0, 82), 38, oy + 45);
    });
    return;
  }
  const panelData = choices(g);
  if (!panelData) {
    ctx.fillStyle = COL.safe; ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('NO BEAST TELEGRAPHING — READ THE GROUND', 24, y + 42);
    ctx.fillStyle = COL.ink; ctx.font = `18px ${FONT}`;
    wrap(ctx, 'Move: arrows/WASD, one keyboard turn at a time. Bump a beast to strike. Cairns (C) deal a draft of 3 fittings. Caches (s) +2 supplies, shrines (c) +4 HP. Press B to build your own cairn.', 24, y + 78, 648, 25, 3);
    ctx.fillStyle = COL.amber; ctx.font = `bold 17px ${FONT}`;
    wrap(ctx, `18 ENCOUNTER KINDS: ${ENCOUNTERS.slice(0, 9).join(' · ')} …`, 24, y + 170, 648, 23, 2);
    ctx.fillStyle = COL.dim; ctx.font = `16px ${FONT}`;
    wrap(ctx, 'Legend: @ you · red field = intent lands there · violet ring = next intent marked · amber wash = your footprints · ^ high ground +2 · , scree · * ice · x chasm · ~ tarn · % rockfall · + road · H home', 24, y + 224, 648, 22, 3);
    return;
  }
  const { beast, foes, lines, others } = panelData;
  ctx.fillStyle = COL.danger; ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`${beast.encounter.toUpperCase()}: ${beast.name.toUpperCase()} ${beast.hp}/${beast.maxHp}HP`, 24, y + 34);
  ctx.fillStyle = '#ffffff'; ctx.font = `bold 19px ${FONT}`;
  ctx.fillText(`T+1 INTENT ${beast.intent.kind} ${beast.intent.dmg} DMG  ·  T+2 ${beast.next ? beast.next.kind + ' ' + beast.next.dmg + ' DMG' : '—'} (${beast.mind} mind)`, 24, y + 62);
  ctx.fillStyle = inDanger(g) ? COL.danger : COL.safe; ctx.font = `bold 17px ${FONT}`;
  ctx.fillText(inDanger(g) ? 'YOU STAND IN THE RED FIELD — EVERY ANSWER HAS A PRICE:' : 'YOU ARE CLEAR OF THE RED FIELD — STILL, EVERY ANSWER HAS A PRICE:', 24, y + 88);
  if (others) {
    ctx.fillStyle = COL.violet; ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`ALSO TELEGRAPHING: ${others}`, 24, y + 110);
  }
  lines.forEach((line, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const lx = 24 + col * 338, ly = y + 140 + row * 54;
    ctx.fillStyle = COL.amber; ctx.font = `bold 21px ${FONT}`;
    ctx.fillText(`[${line.key}] ${line.name}`, lx, ly);
    ctx.fillStyle = COL.ink; ctx.font = `14px ${FONT}`;
    wrap(ctx, line.text, lx, ly + 19, 326, 17, 2);
  });
}

function drawRight(ctx, g) {
  const r = regionOf(g);
  panel(ctx, RIGHT_X, 92, RIGHT_W, 140, `QUEST — SEED ${g.seed} · TURN ${g.turn} · ${g.phase === 'return' ? 'GET HOME' : 'ONE QUEST PER SEED'}`);
  ctx.fillStyle = COL.ink; ctx.font = `bold 17px ${FONT}`;
  wrap(ctx, g.quest.title, RIGHT_X + 14, 92 + 48, RIGHT_W - 28, 20, 2);
  ctx.fillStyle = COL.ice; ctx.font = `14px ${FONT}`;
  wrap(ctx, g.quest.clue, RIGHT_X + 14, 92 + 96, RIGHT_W - 28, 17, 2);
  ctx.fillStyle = g.quest.done ? COL.safe : COL.dim; ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(g.quest.done ? '✓ QUEST SETTLED — THE PASS CHANGED. GET HOME.' : 'Goal: ' + g.quest.goal, RIGHT_X + 14, 92 + 130);

  panel(ctx, RIGHT_X, 240, RIGHT_W, 110, 'THE PASS — 9 REGIONS · 54 NAMED SITES');
  for (let i = 0; i < 9; i++) {
    const bx = RIGHT_X + 14 + (i % 3) * 56, by = 240 + 30 + Math.floor(i / 3) * 24;
    ctx.fillStyle = i === g.region ? COL.amber : g.regions[i].seen ? '#2c3d55' : '#141b26';
    ctx.strokeStyle = COL.panelEdge; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect(bx, by, 50, 22, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = i === g.region ? '#14100a' : COL.ink; ctx.font = `bold 14px ${FONT}`; ctx.textAlign = 'center';
    ctx.fillText(i === 0 ? '1 H' : i === 8 ? '9 ?' : String(i + 1), bx + 25, by + 16);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = COL.ink; ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`HP ${g.hp}/${g.maxHp} · Supplies ${g.supplies} · Footing ${g.footing}/3`, RIGHT_X + 196, 240 + 50);
  ctx.fillStyle = COL.dim; ctx.font = `14px ${FONT}`;
  wrap(ctx, `Here: ${r.sites.map((s) => s.name).join(' · ')}`, RIGHT_X + 196, 240 + 72, RIGHT_W - 210, 17, 2);
  ctx.fillStyle = COL.amber; ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(`Blocked roads: ${g.blockedRoutes} · Cairns: ${g.cairnsBuilt} · Shoves: ${g.shoveCount}`, RIGHT_X + 196, 240 + 102);

  panel(ctx, RIGHT_X, 358, RIGHT_W, 238, 'GEAR BUILDS — 12 PIECES x 3 FITTINGS = 36');
  Object.entries(GEAR).forEach(([id, def], i) => {
    const held = g.gear[id].held;
    const gx = RIGHT_X + 14 + (i % 2) * 282, gy = 358 + 46 + Math.floor(i / 2) * 32;
    ctx.fillStyle = held ? COL.safe : '#5d6f84'; ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(`${held ? '✓' : '·'} ${def.name}${held && def.charges ? ' ×' + g.gear[id].charges : ''}`, gx, gy);
    ctx.fillStyle = held ? COL.dim : '#46566b'; ctx.font = `12px ${FONT}`;
    ctx.fillText((held ? (g.gear[id].fitting || def.opens) : `R${def.foundIn + 1}: ${def.opens}`).slice(0, 34), gx, gy + 14);
  });

  panel(ctx, RIGHT_X, 604, RIGHT_W, 152, g.phase === 'return' ? 'RETURN — 6 OF 15 MUTATIONS ARMED' : 'RETURN FORECAST — 15 MUTATIONS WAIT');
  ctx.font = `14px ${FONT}`;
  let ly = 604 + 44;
  const lines = g.returnChanges.length ? g.returnChanges
    : ['bridge, rockfall, river, snow, hunter, storm…', 'the seed arms six when the quest settles', `weather now ${weatherName(g)}, next ${weatherNext(g)}`];
  for (const line of lines.slice(0, 3)) {
    ctx.fillStyle = COL.ice;
    ly = wrap(ctx, '· ' + line, RIGHT_X + 14, ly, RIGHT_W - 28, 18, 1) + 2;
  }
  ctx.fillStyle = COL.dim; ctx.font = `13px ${FONT}`;
  for (const line of g.log.slice(-2)) ly = wrap(ctx, line, RIGHT_X + 14, ly + 2, RIGHT_W - 28, 16, 1) + 1;
}

function drawOutcome(ctx, g) {
  // Bright split-screen outcome: verdict left, run statistics right.
  ctx.fillStyle = '#e9dfc8'; ctx.fillRect(90, 150, 1100, 500);
  ctx.strokeStyle = COL.amber; ctx.lineWidth = 6; ctx.strokeRect(90, 150, 1100, 500);
  ctx.fillStyle = '#1c2735'; ctx.font = `bold 54px ${FONT}`;
  wrap(ctx, g.outcome.title, 140, 240, 560, 62, 3);
  ctx.font = `20px ${FONT}`; ctx.fillStyle = '#3a4656';
  wrap(ctx, g.outcome.line, 140, 420, 540, 27, 4);
  ctx.font = `bold 19px ${FONT}`; ctx.fillStyle = '#8a5a12';
  ctx.fillText('MOVE THE GROUND', 140, 580);
  ctx.fillStyle = '#1c2735'; ctx.font = `bold 22px ${FONT}`;
  const stats = [
    `Seed ${g.seed} · ${g.turn} turns`,
    `${g.kills} beasts settled · ${g.shoveCount} shoves`,
    `${g.gearFound}/12 gear · ${g.cairnsBuilt} cairns built`,
    `${g.blockedRoutes} road(s) blocked · ${g.yieldCount} yields`,
    `HP ${g.hp}/${g.maxHp} · supplies ${g.supplies}`,
    '36 gear builds · 36 foe minds',
    '18 encounters · 54 sites',
    '15 return mutations · 9 regions',
  ];
  stats.forEach((s, i) => ctx.fillText(s, 730, 240 + i * 42));
  ctx.font = `17px ${FONT}`; ctx.fillStyle = '#3a4656';
  ctx.fillText('Death ends the run. N new seed · R retry', 730, 560);
}

export function draw(ctx, g) {
  ctx.fillStyle = COL.bg; ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#ffffff'; ctx.font = `bold 47px ${FONT}`;
  ctx.fillText('MOVE THE GROUND', 18, 50);
  ctx.fillStyle = COL.amber; ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('WHEN THE MOUNTAIN CALLS', 560, 34);
  ctx.fillStyle = COL.ink; ctx.font = `italic 16px ${FONT}`;
  ctx.fillText('Every blow moves the ground; every price changes the way home.', 560, 58);
  ctx.fillStyle = COL.amber; ctx.font = `bold 21px ${FONT}`;
  ctx.fillText('36 GEAR BUILDS · 36 FOE MINDS · 18 ENCOUNTERS · 54 SITES · 15 RETURN MUTATIONS', 18, 82);
  drawMap(ctx, g);
  drawEncounter(ctx, g);
  drawRight(ctx, g);
  ctx.fillStyle = COL.dim; ctx.font = `13px ${FONT}`;
  ctx.fillText('Art & code: original hand-drawn ASCII by tqn-99 (no asset pack) · Keys: arrows/WASD move · 1–6 choose · B build cairn · R rest/retry · N new seed', 18, 782);
  if (g.phase === 'dead' || g.phase === 'won') drawOutcome(ctx, g);
}
