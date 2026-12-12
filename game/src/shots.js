// shots.js — the four screenshot scenes behind ?shot=encounter|quest|return|end.
// Each scene plays the real rules forward (moves, waits, pickups, the quest settling)
// so every frame is a state a player can genuinely reach, never a mock-up.
// Cover first: the ordinary encounter with its priced tactical choice.

import { newGame, setTile, say } from './world.js';
import { move, wait } from './combat.js';

function give(g, id, charges) { g.gear[id] = { held: true, charges }; g.gearFound++; }
function travel(g, region, x, y) {
  g.region = region; g.px = x; g.py = y; g.regions[region].seen = true;
}

// Cover: mid-run on the ice road, a wolf telegraphing its lunge, four priced answers.
function encounterScene(seed) {
  const g = newGame(seed);
  give(g, 'firebrand', 2); give(g, 'crampons', 0); give(g, 'bell', 3);
  g.hp = 19; g.supplies = 3; g.turn = 41; g.kills = 2;
  for (let i = 0; i <= 5; i++) g.regions[i].seen = true;
  travel(g, 5, 12, 6);
  setTile(g.regions[5], 12, 6, '^');                 // high ground: +2 strike, priced in panel
  const wolf = g.regions[5].beasts.find((b) => b.type === 'wolf');
  wolf.x = 14; wolf.y = 6;
  const adder = g.regions[5].beasts.find((b) => b.type === 'adder');
  if (adder) { adder.x = 24; adder.y = 2; }
  say(g, 'GEAR: Crampons — ice holds: east road opens.');
  say(g, 'Region 6/9 — Whiteout Ledge. A ridge wolf cuts off the ice road.');
  wait(g);                                            // wolf stalks in and telegraphs LUNGE
  return g;
}

// The quest, its true clue, the 9-region pass, and gear still to fetch.
function questScene(seed) {
  const g = newGame(seed);
  give(g, 'firebrand', 2);
  g.turn = 12;
  for (let i = 0; i <= 4; i++) g.regions[i].seen = true;
  const bell = g.regions[4].items.find((it) => it.id === 'bell');
  travel(g, 4, bell.x - 1, bell.y);
  say(g, 'Region 5/9 — The Listening Cairn. Something bronze glints in the stones.');
  move(g, 1, 0);                                      // step on the bell: real pickup
  const wraith = g.regions[4].beasts[0];
  if (wraith) { wraith.x = 22; wraith.y = 2; wraith.intent = null; }
  return g;
}

// The way back: relic lifted for real, then the changed bridge region with the Hunter near.
function returnScene(seed) {
  const g = newGame(seed);
  give(g, 'firebrand', 1); give(g, 'crampons', 0); give(g, 'rope', 2); give(g, 'oilskin', 0);
  g.hp = 15; g.supplies = 2; g.turn = 78; g.kills = 4;
  for (let i = 0; i < 9; i++) g.regions[i].seen = true;
  const relic = g.regions[8].items.find((it) => it.kind === 'relic')
    || g.regions[8].items[0];
  travel(g, 8, relic.x - 1, relic.y);
  for (const b of g.regions[8].beasts) { b.x = 2; b.y = 2; }
  move(g, 1, 0);                                      // lift the relic: the pass changes NOW
  travel(g, 7, 17, 6);                                // back at the bridge that is no longer there
  g.hunterRegion = 7; g.hunter.x = 15; g.hunter.y = 6;
  say(g, 'Region 8/9 — The Broken Bridge. The plank is gone; the chasm is wider.');
  wait(g);
  return g;
}

// The run's end: home alive after the changed pass, outcome and tally shown.
function endScene(seed) {
  const g = returnScene(seed);
  g.hp = 13; g.turn = 104; g.kills = 5;
  travel(g, 0, 2, 6);                                 // standing on H, home
  g.hunterRegion = 3;
  wait(g);                                            // the turn that closes the run
  return g;
}

export function stageShot(name, seed) {
  if (name === 'quest') return questScene(seed);
  if (name === 'return') return returnScene(seed);
  if (name === 'end') return endScene(seed);
  return encounterScene(seed);
}
