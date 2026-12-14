// return.js — the pass changes behind you. The seed arms six of fifteen
// return mutations the moment the quest settles: bridge, rockfall, river,
// snow, hunter, storm, ice, scree, tarn, pine, fog, wolves, cairn, ford,
// echo. Getting there was half the run; the return is a different mountain,
// and every price you paid on the way out is written into it.

import { W, H, RETURN_MUTATIONS } from './config.js';
import { setTile, tileAt, say, makeBeast } from './world.js';
import { Dice } from './random.js';

export function applyReturnChanges(g) {
  g.phase = 'return';
  const dice = new Dice(g.seed * 31 + 7);
  const armed = dice.shuffle([...RETURN_MUTATIONS.keys()]).slice(0, 6).sort((a, b) => a - b);
  // The hunter always comes: it is the return journey's clock.
  if (!armed.includes(4)) armed[5] = 4;
  const changes = armed.map((i) => RETURN_MUTATIONS[i]);

  for (const i of armed) {
    if (i === 0) { // bridge down
      const bridge = g.regions[7];
      for (let y = 1; y < H - 1; y++) { setTile(bridge, W - 6, y, 'x'); setTile(bridge, W - 5, y, 'x'); setTile(bridge, W - 4, y, 'x'); }
    } else if (i === 1) { // rockfall west road
      const cairn = g.regions[4];
      for (let y = Math.floor(H / 2) - 1; y <= Math.floor(H / 2) + 1; y++) setTile(cairn, 2, y, '%');
    } else if (i === 2) { // river rose
      const home = g.regions[0];
      setTile(home, 20, Math.floor(H / 2), '~');
      setTile(home, 20, 2, '=');
    } else if (i === 3) { // snow east road
      const ledge = g.regions[5];
      for (let x = 4; x < W - 4; x += 2) if (tileAt(ledge, x, 3) === '.') setTile(ledge, x, 3, '*');
    } else if (i === 5) { // storm
      g.storm = 1; g.weather = 3;
    } else if (i === 6) { // ice cracks
      const ice = g.regions[2];
      for (let x = 6; x < W - 6; x += 3) if (tileAt(ice, x, 6) === '.') setTile(ice, x, 6, '*');
    } else if (i === 7) { // scree slides
      const gully = g.regions[6];
      for (let x = 5; x < W - 5; x += 2) if (tileAt(gully, x, 6) === '.') setTile(gully, x, 6, ',');
    } else if (i === 8) { // tarn floods
      const hollow = g.regions[3];
      for (let y = 3; y < H - 3; y++) if (tileAt(hollow, 18, y) === '.') setTile(hollow, 18, y, '~');
      setTile(hollow, 18, Math.floor(H / 2), '=');
    } else if (i === 9) { // pines fall
      const shelf = g.regions[1];
      for (let x = 6; x < W - 6; x += 4) if (tileAt(shelf, x, 6) === '.') setTile(shelf, x, 6, 'T');
    } else if (i === 11) { // wolves den on footprints
      const home = g.regions[0];
      const wolf = makeBeast('wolf', 16, 4); wolf.mind = 'cunning';
      home.beasts.push(wolf);
    } else if (i === 12) { // cairn topples
      const cairn = g.regions[4].sites.find((s) => s.kind === 'cairn' && !s.used);
      if (cairn) { cairn.used = true; setTile(g.regions[4], cairn.x, cairn.y, '%'); }
    } else if (i === 13) { // ford skins with ice
      setTile(g.regions[0], 20, Math.floor(H / 2), '*');
    }
    // 10 fog, 14 echo: forecast/minimap pressure, named in the panel.
  }

  g.hunter = makeBeast('wolf', 2, 2);
  g.hunter.name = 'The Hunter'; g.hunter.glyph = 'X'; g.hunter.hp = g.hunter.maxHp = 22; g.hunter.dmg = 8;
  g.hunter.mind = 'cunning'; g.hunter.encounter = 'homeward hunt';
  g.hunterRegion = 8;
  g.returnChanges = changes;
  say(g, 'QUEST SETTLED. THE PASS HAS CHANGED BEHIND YOU (6 of 15 mutations armed):');
  for (const c of changes) say(g, '  · ' + c);
  say(g, 'Get home to Region 1 (H). Death still ends the run.');
}
