// world.js — builds the seeded pass: nine connected regions, 54 named
// sites, dense named terrain, gear, and beasts with minds. Two roads lead
// to the quest: east over ice (crampons) or south over the chasm (rope).
// Every price you pay out here is written into the ground you come home on.

import { W, H, REGIONS, HOME, QUEST_REGION, REGION_NAMES, GEAR, BEASTS, MINDS, REGION_BEASTS, PLAYER, SITES, SITE_KINDS, ENCOUNTERS, WEATHERS } from './config.js';
import { Dice } from './random.js';
import { rollQuest } from './quest.js';

export const tileAt = (r, x, y) => (x < 0 || y < 0 || x >= W || y >= H ? '#' : r.tiles[y][x]);
export function setTile(r, x, y, ch) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  r.tiles[y] = r.tiles[y].substring(0, x) + ch + r.tiles[y].substring(x + 1);
}
// Walkable ground: path, scree, rock, ice, bridge, exit, home, sites.
export const walkable = (ch) => '.,^*+=HCcs'.includes(ch);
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
      // Dense named terrain: pine, rock, scree, ice, tarn — never a field of dots.
      if (row === 0) line += roll < 0.20 ? 'T' : roll < 0.34 ? '^' : roll < 0.48 ? ',' : roll < 0.53 ? '~' : '.';
      else if (row === 1) line += roll < 0.14 ? 'T' : roll < 0.32 ? '^' : roll < 0.50 ? ',' : roll < 0.62 ? '*' : '.';
      else line += roll < 0.24 ? '^' : roll < 0.42 ? ',' : roll < 0.62 ? '*' : roll < 0.67 ? '~' : '.';
    }
    tiles.push(line);
  }
  const r = { index, name: REGION_NAMES[index], tiles, beasts: [], items: [], sites: [], seen: false };
  const nb = neighbours(index);
  const midX = Math.floor(W / 2), midY = Math.floor(H / 2);
  if (nb.north >= 0) setTile(r, midX, 0, '+');
  if (nb.south >= 0) setTile(r, midX, H - 1, '+');
  if (nb.west >= 0) setTile(r, 0, midY, '+');
  if (nb.east >= 0) setTile(r, W - 1, midY, '+');
  for (let x = 1; x < W - 1; x++) if ('T#~'.includes(tileAt(r, x, midY))) setTile(r, x, midY, '.');
  for (let y = 1; y < H - 1; y++) if ('T#~'.includes(tileAt(r, midX, y))) setTile(r, midX, y, '.');
  // Six named sites per region, spread so the map reads as a place.
  const spots = [[4, 2], [21, 2], [4, 10], [21, 10], [13, 3], [13, 9]];
  SITES[index].forEach((name, i) => {
    const [x, y] = spots[i];
    const kind = SITE_KINDS[i];
    r.sites.push({ name, kind, x, y, used: false });
    setTile(r, x, y, kind === 'cairn' ? 'C' : kind === 'cache' ? 's' : kind === 'shrine' ? 'c' : '.');
  });
  return r;
}

function freeFloor(dice, r, avoid) {
  for (let tries = 0; tries < 300; tries++) {
    const x = dice.range(2, W - 3), y = dice.range(2, H - 3);
    if (tileAt(r, x, y) !== '.') continue;
    if (avoid.some(([ax, ay]) => Math.abs(ax - x) + Math.abs(ay - y) < 4)) continue;
    if (r.items.some((it) => it.x === x && it.y === y)) continue;
    if (r.sites.some((s) => s.x === x && s.y === y)) continue;
    return [x, y];
  }
  return [3, 3];
}

export function newGame(seed) {
  const dice = new Dice(seed);
  const quest = rollQuest(dice);
  const regions = [];
  for (let i = 0; i < REGIONS; i++) regions.push(blankRegion(dice, i));

  const ice = regions[5];
  for (let y = H - 4; y < H - 1; y++)
    for (let x = Math.floor(W / 2) - 3; x <= Math.floor(W / 2) + 3; x++) setTile(ice, x, y, '*');
  const bridge = regions[7];
  for (let y = 1; y < H - 1; y++) { setTile(bridge, W - 5, y, 'x'); setTile(bridge, W - 4, y, 'x'); }
  setTile(bridge, W - 5, Math.floor(H / 2), '=');
  setTile(bridge, W - 4, Math.floor(H / 2), 'x');

  const home = regions[HOME];
  for (let y = 1; y < H - 1; y++) if (y !== Math.floor(H / 2)) setTile(home, 20, y, '~');
  setTile(home, 20, Math.floor(H / 2), '=');
  setTile(home, 2, Math.floor(H / 2), 'H');

  for (const [id, def] of Object.entries(GEAR)) {
    const r = regions[def.foundIn];
    const [x, y] = freeFloor(dice, r, [[Math.floor(W / 2), Math.floor(H / 2)]]);
    r.items.push({ kind: 'gear', id, x, y });
  }

  const summit = regions[QUEST_REGION];
  if (quest.kind === 'relic') summit.items.push({ kind: 'relic', id: 'relic', x: W - 4, y: 3 });
  if (quest.kind === 'curse') summit.items.push({ kind: 'seal', id: 'seal', x: W - 4, y: 3 });
  setTile(summit, W - 4, 3, '.');

  const minds = Object.keys(MINDS);
  for (let i = 0; i < REGIONS; i++) {
    for (const type of REGION_BEASTS[i]) {
      const [x, y] = freeFloor(dice, regions[i], [[Math.floor(W / 2), Math.floor(H / 2)], [2, 6]]);
      const beast = makeBeast(type, x, y);
      beast.mind = minds[dice.int(3)];
      beast.encounter = ENCOUNTERS[dice.int(ENCOUNTERS.length)];
      regions[i].beasts.push(beast);
    }
  }
  if (quest.kind === 'beast') {
    const boss = makeBeast('bear', W - 5, 3);
    boss.name = quest.name; boss.glyph = 'B'; boss.hp = boss.maxHp = 30; boss.dmg = 9; boss.boss = true;
    summit.beasts.push(boss);
  }

  const g = {
    seed, quest, regions, region: HOME, px: 3, py: Math.floor(H / 2),
    hp: PLAYER.maxHp, maxHp: PLAYER.maxHp, supplies: PLAYER.supplies,
    footing: PLAYER.footing, gear: {}, opening: 0, braced: false, turn: 0, phase: 'out',
    log: [], outcome: null, hunter: null, hunterRegion: -1, storm: 0, kills: 0, gearFound: 0,
    trail: {}, cairnsBuilt: 0, blockedRoutes: 0, draft: null, weather: 0,
    returnChanges: [], yieldCount: 0, shoveCount: 0,
  };
  for (const id of Object.keys(GEAR)) g.gear[id] = { held: false, charges: 0, fitting: null };
  regions[HOME].seen = true;
  markTrail(g);
  say(g, `Seed ${seed}. ${quest.title}.`);
  say(g, quest.clue);
  say(g, 'Every blow moves the ground; every price changes the way home.');
  return g;
}

export function markTrail(g) {
  const key = `${g.region}:${g.px},${g.py}`;
  g.trail[key] = (g.trail[key] || 0) + 1;
}
export const weatherName = (g) => WEATHERS[g.weather % WEATHERS.length];
export const weatherNext = (g) => WEATHERS[(g.weather + 1) % WEATHERS.length];

export function makeBeast(type, x, y) {
  const def = BEASTS[type];
  return { type, name: def.name, glyph: def.glyph, x, y, hp: def.hp, maxHp: def.hp,
           dmg: def.dmg, intent: null, next: null, mind: 'bold', encounter: 'ordinary encounter',
           flee: 0, snared: 0, prone: 0, boss: false };
}

export function say(g, line) {
  g.log.push(line);
  if (g.log.length > 40) g.log.shift();
}
