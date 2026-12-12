// world.js — builds the seeded pass: nine connected regions in a 3x3 knot,
// each a legible ASCII room with exits, terrain that matters, gear, and beasts.
// Two roads lead to the quest: east over ice (crampons) or south over the chasm (rope).
// The gear you found decides which road is yours.

import { W, H, REGIONS, HOME, QUEST_REGION, REGION_NAMES, GEAR, BEASTS, REGION_BEASTS, PLAYER } from './config.js';
import { Dice } from './random.js';
import { rollQuest } from './quest.js';

export const tileAt = (r, x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : r.tiles[y][x]);
export function setTile(r, x, y, ch) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  r.tiles[y] = r.tiles[y].substring(0, x) + ch + r.tiles[y].substring(x + 1);
}
export const walkable = (ch) => '.,^*+H=~'.includes(ch) && ch !== '~';
export const neighbours = (i) => ({
  north: i >= 3 ? i - 3 : -1, south: i < 6 ? i + 3 : -1,
  west: i % 3 > 0 ? i - 1 : -1, east: i % 3 < 2 ? i + 1 : -1,
});

function blankRegion(dice, index) {
  const row = Math.floor(index / 3);
  const tiles = [];
  for (let y = 0; y < H; y++) {
    let line = '';
    for (let x = 0; x < W; x++) {
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) { line += '#'; continue; }
      const roll = dice.next();
      if (row === 0) line += roll < 0.10 ? 'T' : roll < 0.15 ? '^' : roll < 0.19 ? ',' : '.';
      else if (row === 1) line += roll < 0.06 ? 'T' : roll < 0.14 ? '^' : roll < 0.22 ? ',' : '.';
      else line += roll < 0.10 ? '^' : roll < 0.16 ? ',' : roll < 0.20 ? '*' : '.';
    }
    tiles.push(line);
  }
  const r = { index, name: REGION_NAMES[index], tiles, beasts: [], items: [], seen: false };
  const nb = neighbours(index);
  const midX = Math.floor(W / 2), midY = Math.floor(H / 2);
  if (nb.north >= 0) setTile(r, midX, 0, '+');
  if (nb.south >= 0) setTile(r, midX, H - 1, '+');
  if (nb.west >= 0) setTile(r, 0, midY, '+');
  if (nb.east >= 0) setTile(r, W - 1, midY, '+');
  // Keep the crossroads clear so every region reads at a glance and always connects.
  for (let x = 1; x < W - 1; x++) if ('T#'.includes(tileAt(r, x, midY))) setTile(r, x, midY, '.');
  for (let y = 1; y < H - 1; y++) if ('T#'.includes(tileAt(r, midX, y))) setTile(r, midX, y, '.');
  return r;
}

function freeFloor(dice, r, avoid) {
  for (let tries = 0; tries < 200; tries++) {
    const x = dice.range(2, W - 3), y = dice.range(2, H - 3);
    if (tileAt(r, x, y) !== '.') continue;
    if (avoid.some(([ax, ay]) => Math.abs(ax - x) + Math.abs(ay - y) < 4)) continue;
    if (r.items.some((it) => it.x === x && it.y === y)) continue;
    return [x, y];
  }
  return [3, 3];
}

export function newGame(seed) {
  const dice = new Dice(seed);
  const quest = rollQuest(dice);
  const regions = [];
  for (let i = 0; i < REGIONS; i++) regions.push(blankRegion(dice, i));

  // The two gated roads to Region 9.
  const ice = regions[5];                       // east road: an icefall across the south exit
  for (let y = H - 4; y < H - 1; y++)
    for (let x = Math.floor(W / 2) - 3; x <= Math.floor(W / 2) + 3; x++) setTile(ice, x, y, '*');
  const bridge = regions[7];                    // south road: a chasm before the east exit
  for (let y = 1; y < H - 1; y++) { setTile(bridge, W - 5, y, 'x'); setTile(bridge, W - 4, y, 'x'); }
  setTile(bridge, W - 5, Math.floor(H / 2), '='); // one rotten plank: rope makes it a bridge
  setTile(bridge, W - 4, Math.floor(H / 2), 'x');

  // A river in the home region: pretty now, a problem on the way back.
  const home = regions[HOME];
  for (let y = 1; y < H - 1; y++) if (y !== Math.floor(H / 2)) setTile(home, 20, y, '~');
  setTile(home, 20, Math.floor(H / 2), '=');
  setTile(home, 2, Math.floor(H / 2), 'H');

  // Gear, one piece per region, each before the danger it answers.
  for (const [id, def] of Object.entries(GEAR)) {
    const r = regions[def.foundIn];
    const [x, y] = freeFloor(dice, r, [[Math.floor(W / 2), Math.floor(H / 2)]]);
    r.items.push({ kind: 'gear', id, x, y });
  }

  // The quest itself, deep in Region 9.
  const summit = regions[QUEST_REGION];
  if (quest.kind === 'relic') summit.items.push({ kind: 'relic', id: 'relic', x: W - 4, y: 3 });
  if (quest.kind === 'curse') summit.items.push({ kind: 'seal', id: 'seal', x: W - 4, y: 3 });
  setTile(summit, W - 4, 3, '.');

  // Beasts: ordinary ones on the road, the named one if the seed asks for it.
  for (let i = 0; i < REGIONS; i++) {
    for (const type of REGION_BEASTS[i]) {
      const [x, y] = freeFloor(dice, regions[i], [[Math.floor(W / 2), Math.floor(H / 2)], [2, 6]]);
      regions[i].beasts.push(makeBeast(type, x, y));
    }
  }
  if (quest.kind === 'beast') {
    const boss = makeBeast('wolf', W - 5, 3);
    boss.name = quest.name; boss.glyph = 'B'; boss.hp = boss.maxHp = 30; boss.dmg = 9; boss.boss = true;
    summit.beasts.push(boss);
  }

  const g = {
    seed, quest, regions, region: HOME, px: 3, py: Math.floor(H / 2),
    hp: PLAYER.maxHp, maxHp: PLAYER.maxHp, supplies: PLAYER.supplies,
    gear: {}, opening: 0, braced: false, turn: 0, phase: 'out',
    log: [], outcome: null, hunter: null, storm: 0, kills: 0, gearFound: 0,
  };
  for (const id of Object.keys(GEAR)) g.gear[id] = { held: false, charges: 0 };
  regions[HOME].seen = true;
  say(g, `Seed ${seed}. ${quest.title}.`);
  say(g, quest.clue);
  return g;
}

export function makeBeast(type, x, y) {
  const def = BEASTS[type];
  return { type, name: def.name, glyph: def.glyph, x, y, hp: def.hp, maxHp: def.hp,
           dmg: def.dmg, intent: null, flee: 0, snared: 0, boss: false };
}

export function say(g, line) {
  g.log.push(line);
  if (g.log.length > 40) g.log.shift();
}
