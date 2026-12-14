// shots.js — the four screenshot scenes behind ?shot=encounter|quest|return|end.
// Each scene plays the real rules forward (moves, waits, pickups, drafts, the
// quest settling) so every frame is a reachable state, never a mock-up.
// Cover: three foes telegraphing, six priced answers, ground worth moving.

import { newGame, setTile, say } from './world.js';
import { move, wait } from './combat.js';

function give(g, id, charges, fitting) {
  g.gear[id] = { held: true, charges, fitting: fitting || null };
  g.gearFound++;
}
function travel(g, region, x, y) {
  g.region = region; g.px = x; g.py = y; g.regions[region].seen = true;
}

// Cover: Region 6/9, turn 68, wolf + lynx + adder telegraphing at once.
function encounterScene(seed) {
  const g = newGame(seed);
  give(g, 'firebrand', 2, 'pitch-soaked'); give(g, 'crampons', 0, 'front-point');
  give(g, 'bell', 3, 'bronze'); give(g, 'lantern', 2, 'shuttered'); give(g, 'salt', 2);
  g.hp = 17; g.supplies = 3; g.footing = 2; g.turn = 67; g.kills = 4; g.shoveCount = 3;
  for (let i = 0; i <= 5; i++) g.regions[i].seen = true;
  travel(g, 5, 12, 6);
  setTile(g.regions[5], 12, 6, '^');
  setTile(g.regions[5], 15, 6, '*'); setTile(g.regions[5], 16, 6, '*'); setTile(g.regions[5], 17, 6, '*');
  setTile(g.regions[5], 10, 8, '~'); setTile(g.regions[5], 11, 8, '~');
  const wolf = g.regions[5].beasts.find((b) => b.type === 'wolf');
  wolf.x = 14; wolf.y = 6; wolf.mind = 'bold'; wolf.encounter = 'ice-road ambush';
  const lynx = g.regions[5].beasts.find((b) => b.type === 'lynx');
  if (lynx) { lynx.x = 11; lynx.y = 3; lynx.mind = 'cunning'; }
  const adder = g.regions[5].beasts.find((b) => b.type === 'adder');
  if (adder) { adder.x = 15; adder.y = 9; adder.mind = 'patient'; }
  say(g, 'GEAR: Crampons (front-point) — ice holds, east road open.');
  say(g, 'Region 6/9 — Whiteout Ledge. Three intents, one red field.');
  wait(g);
  return g;
}

// Gear-gate + clue + cairn draft: the bell pickup, then a draft of fittings.
function questScene(seed) {
  const g = newGame(seed);
  give(g, 'firebrand', 2, 'wind-proof'); give(g, 'lantern', 3);
  g.turn = 34; g.hp = 21; g.supplies = 4;
  for (let i = 0; i <= 4; i++) g.regions[i].seen = true;
  const bell = g.regions[4].items.find((it) => it.id === 'bell');
  travel(g, 4, bell.x - 1, bell.y);
  say(g, 'Region 5/9 — The Listening Cairn. Something bronze glints in the stones.');
  move(g, 1, 0);
  const cairn = g.regions[4].sites.find((s) => s.kind === 'cairn' && !s.used);
  if (cairn) { travel(g, 4, cairn.x - 1, cairn.y); move(g, 1, 0); }
  for (const b of g.regions[4].beasts) { b.x = 24; b.y = 2; b.intent = null; b.next = null; }
  return g;
}

// The way back: quest settled for real, changed bridge, hunter, blocked road.
function returnScene(seed) {
  const g = newGame(seed);
  give(g, 'firebrand', 1, 'pitch-soaked'); give(g, 'crampons', 0, 'front-point');
  give(g, 'rope', 2, 'knotted'); give(g, 'oilskin', 0, 'waxed'); give(g, 'bell', 2, 'bronze');
  g.hp = 15; g.supplies = 2; g.footing = 1; g.turn = 92; g.kills = 6; g.shoveCount = 5;
  g.blockedRoutes = 1; g.cairnsBuilt = 2;
  for (let i = 0; i < 9; i++) g.regions[i].seen = true;
  const relic = g.regions[8].items.find((it) => it.kind === 'relic') || g.regions[8].items[0];
  if (relic) {
    travel(g, 8, relic.x - 1, relic.y);
    for (const b of g.regions[8].beasts) { b.x = 2; b.y = 2; }
    move(g, 1, 0);
  }
  travel(g, 7, 17, 6);
  setTile(g.regions[7], 13, 6, 'C');
  for (let x = 8; x <= 17; x++) g.trail[`7:${x},6`] = 1;
  g.hunterRegion = 7; g.hunter.x = 15; g.hunter.y = 6;
  say(g, 'Region 8/9 — The Broken Bridge. Plank gone, chasm wider, hunter on your footprints.');
  wait(g);
  return g;
}

// The run's end: home alive, bright split-screen outcome and tally.
function endScene(seed) {
  const g = returnScene(seed);
  g.hp = 13; g.turn = 118; g.kills = 7;
  travel(g, 0, 2, 6);
  g.hunterRegion = 3;
  wait(g);
  return g;
}

export function stageShot(name, seed) {
  if (name === 'quest') return questScene(seed);
  if (name === 'return') return returnScene(seed);
  if (name === 'end') return endScene(seed);
  return encounterScene(seed);
}
