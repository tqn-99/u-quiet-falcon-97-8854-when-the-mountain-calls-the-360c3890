// return.js — the pass changes behind you. The moment the quest is settled,
// the mountain rearranges the road home: the bridge goes, rock falls, the river
// rises, a storm walks in, and something starts hunting you. Getting there was
// only half the run; the return is a different mountain.

import { W, H } from './config.js';
import { setTile, tileAt, say, makeBeast } from './world.js';

export function applyReturnChanges(g) {
  g.phase = 'return';
  const changes = [];

  // 1. The broken bridge finishes breaking: the rotten plank is gone,
  //    the chasm is wider, and only a rope (spent slowly) crosses it now.
  const bridge = g.regions[7];
  for (let y = 1; y < H - 1; y++) { setTile(bridge, W - 6, y, 'x'); setTile(bridge, W - 5, y, 'x'); setTile(bridge, W - 4, y, 'x'); }
  changes.push('the bridge is DOWN — chasm wider, rope or nothing');

  // 2. Rockfall seals the cairn's west road. An ice pick clears it; without one, detour.
  const cairn = g.regions[4];
  for (let y = Math.floor(H / 2) - 1; y <= Math.floor(H / 2) + 1; y++) setTile(cairn, 2, y, '%');
  changes.push('rockfall seals Region 5 west road (pick clears it)');

  // 3. The home river rises over its plank: wading costs blood, the ford moved north.
  const home = g.regions[0];
  setTile(home, 20, Math.floor(H / 2), '~');
  setTile(home, 20, 2, '=');
  changes.push('the home river rose — the ford moved north');

  // 4. Snow spreads over the east road: ice where the path was dry.
  const ledge = g.regions[5];
  for (let x = 4; x < W - 4; x += 2) if (tileAt(ledge, x, 3) === '.') setTile(ledge, x, 3, '*');
  changes.push('fresh snow on the east road');

  // 5. A hunter picks up your trail in Region 9 and follows across regions.
  g.hunter = makeBeast('wolf', 2, 2);
  g.hunter.name = 'The Hunter'; g.hunter.glyph = 'X'; g.hunter.hp = g.hunter.maxHp = 22; g.hunter.dmg = 8;
  g.hunterRegion = 8;
  changes.push('something is HUNTING you — it crosses regions');

  g.storm = 1;
  g.returnChanges = changes;
  say(g, 'QUEST SETTLED. THE PASS HAS CHANGED BEHIND YOU:');
  for (const c of changes) say(g, '  · ' + c);
  say(g, 'Get home to Region 1 (H). Death still ends the run.');
}
