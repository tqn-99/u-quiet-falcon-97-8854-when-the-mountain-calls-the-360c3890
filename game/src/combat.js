// combat.js — READ THE INTENT, SPEND THE GEAR.
// Every ordinary beast telegraphs its next blow: the tiles it will hit glow '!'
// one full turn before they land. Your turn is a real choice with numbers on it:
// strike and eat the blow, sidestep and earn an OPENING, brace behind your pack,
// or spend a gear charge to end the argument. Position and gear change the maths.

import { W, H, GEAR, BEASTS, PLAYER, HOME } from './config.js';
import { tileAt, setTile, walkable, neighbours, say } from './world.js';
import { applyReturnChanges } from './return.js';

const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export const regionOf = (g) => g.regions[g.region];
export const beastsHere = (g) => {
  const list = regionOf(g).beasts.filter((b) => b.hp > 0);
  if (g.hunter && g.hunter.hp > 0 && g.hunterRegion === g.region) list.push(g.hunter);
  return list;
};
export const intentBeast = (g) =>
  beastsHere(g).filter((b) => b.intent).sort((a, b) => dist(a.x, a.y, g.px, g.py) - dist(b.x, b.y, g.px, g.py))[0] || null;
export const inDanger = (g, x = g.px, y = g.py) =>
  beastsHere(g).some((b) => b.intent && b.intent.tiles.some(([tx, ty]) => tx === x && ty === y));

export function strikeDamage(g) {
  let dmg = PLAYER.strike + (g.opening ? PLAYER.openingBonus : 0);
  const here = tileAt(regionOf(g), g.px, g.py);
  if (here === '^') dmg += PLAYER.highGroundBonus;          // high ground pays
  if (here === ',') dmg -= 1;                               // scree footing costs
  if (g.gear.pick.held && here === '^') dmg += 2;           // pick bites on rock
  return dmg;
}

// The gear answer to this beast, if you carry it and it still has charges.
export function gearAnswer(g, beast) {
  const answers = {
    wolf:   ['firebrand', 'flare the firebrand — it flees 3 turns'],
    wraith: ['bell', 'ring the cairn bell — 6 dmg, its chill dies'],
    goat:   ['rope', 'rope-snare the charge — it stops dead, you strike free'],
    adder:  ['firebrand', 'smoke it out with the firebrand — it flees'],
  };
  const [id, label] = answers[beast.type] || [];
  if (id && g.gear[id].held && g.gear[id].charges > 0) return { id, label, charges: g.gear[id].charges };
  return null;
}

// The four choices, priced in numbers, for the encounter panel.
export function choices(g) {
  const beast = intentBeast(g);
  if (!beast) return null;
  const dmg = strikeDamage(g);
  const adjacent = dist(beast.x, beast.y, g.px, g.py) <= 1;
  const answer = gearAnswer(g, beast);
  return {
    beast,
    lines: [
      { key: '1', name: adjacent ? 'STRIKE' : 'ADVANCE + STRIKE',
        text: `${dmg} dmg${g.opening ? ' (OPENING!)' : ''} — ${beast.name} ${beast.hp} HP${dmg >= beast.hp ? ' → KILL, no blow lands' : inDanger(g) ? `, you eat ${beast.dmg}` : ''}` },
      { key: '2', name: 'SIDESTEP',
        text: `leave the '!' tiles — blow whiffs, gain OPENING (+${PLAYER.openingBonus} next strike)` },
      { key: '3', name: 'BRACE',
        text: `behind your pack: ${beast.dmg} dmg → 2, costs 1 supply (${g.supplies} left)` },
      answer
        ? { key: '4', name: `SPEND GEAR: ${GEAR[answer.id].name.toUpperCase()}`,
            text: `${answer.label} (${answer.charges} charges left)` }
        : { key: '4', name: 'SPEND GEAR', text: `nothing you carry answers a ${beast.name} — gear decides this` },
    ],
  };
}

function hurt(g, amount, why) {
  g.hp -= amount;
  say(g, `${why} −${amount} HP (${Math.max(0, g.hp)}/${g.maxHp}).`);
  if (g.hp <= 0) {
    g.hp = 0; g.phase = 'dead';
    g.outcome = { title: 'THE MOUNTAIN KEEPS YOU', line: `Died in Region ${g.region + 1}, ${regionOf(g).name}, on turn ${g.turn}. Death ends the run.` };
  }
}

function killBeast(g, beast) {
  beast.hp = 0; beast.intent = null; g.kills++;
  say(g, `${beast.name} is driven off! (${g.kills} beasts settled)`);
  if (beast.boss && !g.quest.done) settleQuest(g);
  if (beast === g.hunter) say(g, 'The Hunter will not follow anyone again.');
}

function settleQuest(g) {
  g.quest.done = true;
  applyReturnChanges(g);
}

// ---- player actions -------------------------------------------------------

export function move(g, dx, dy) {
  if (g.phase === 'dead' || g.phase === 'won') return;
  const r = regionOf(g);
  const nx = g.px + dx, ny = g.py + dy;
  const beast = beastsHere(g).find((b) => b.x === nx && b.y === ny);
  if (beast) return doStrike(g, beast);                     // bump = strike
  const ch = tileAt(r, nx, ny);
  if (ch === '+') return crossRegion(g, nx, ny);
  if (ch === 'x') {
    if (g.gear.rope.held) {
      setTile(r, nx, ny, '='); say(g, 'Rope bridge: you plank the chasm. The south road is yours.');
      g.px = nx; g.py = ny; return endTurn(g);
    }
    say(g, 'A chasm. Climbing rope (Region 7) would bridge it — or take the ice road east.');
    return;
  }
  if (ch === '%') {
    if (g.gear.pick.held && g.gear.pick.charges > 0) {
      g.gear.pick.charges--; setTile(r, nx, ny, '.');
      say(g, `Ice pick clears the rockfall (${g.gear.pick.charges} charges left).`);
      g.px = nx; g.py = ny; return endTurn(g);
    }
    say(g, 'Rockfall. An ice pick (Region 6) clears it — or detour around.');
    return;
  }
  if (!walkable(ch) && ch !== '*') { say(g, ch === '~' ? 'The river is too fast here. Find the ford (=).' : 'Cliff. No way through.'); return; }
  g.px = nx; g.py = ny;
  if (ch === '*' && !g.gear.crampons.held) {
    hurt(g, 2, 'Ice! Without crampons you slide and crack a rib.');
    const sx = nx + dx, sy = ny + dy;
    if (walkable(tileAt(r, sx, sy))) { g.px = sx; g.py = sy; }
  } else if (ch === '*') say(g, 'Crampons bite. The ice holds you.');
  if (ch === '^') say(g, `High ground: +${PLAYER.highGroundBonus} strike from here.`);
  pickUp(g);
  endTurn(g);
}

function crossRegion(g, nx, ny) {
  const nb = neighbours(g.region);
  let next = -1, px = g.px, py = g.py;
  if (ny === 0) { next = nb.north; py = H - 2; px = nx; }
  if (ny === H - 1) { next = nb.south; py = 1; px = nx; }
  if (nx === 0) { next = nb.west; px = W - 2; py = ny; }
  if (nx === W - 1) { next = nb.east; px = 1; py = ny; }
  if (next < 0) return;
  g.region = next; g.px = px; g.py = py;
  const r = regionOf(g); r.seen = true;
  say(g, `Region ${next + 1}/9 — ${r.name}.`);
  for (const it of r.items) if (it.kind === 'gear')
    say(g, `You see: ${GEAR[it.id].name} (${GEAR[it.id].glyph}) — ${GEAR[it.id].opens}.`);
  pickUp(g);
  endTurn(g);
}

function pickUp(g) {
  const r = regionOf(g);
  const i = r.items.findIndex((it) => it.x === g.px && it.y === g.py);
  if (i < 0) return;
  const it = r.items[i];
  if (it.kind === 'gear') {
    r.items.splice(i, 1);
    g.gear[it.id] = { held: true, charges: GEAR[it.id].charges };
    g.gearFound++;
    say(g, `GEAR: ${GEAR[it.id].name}${GEAR[it.id].charges ? ` (${GEAR[it.id].charges} charges)` : ''} — ${GEAR[it.id].opens}.`);
  } else if (it.kind === 'relic') {
    r.items.splice(i, 1);
    say(g, `You lift ${g.quest.name}. It is heavier than it looks.`);
    settleQuest(g);
  } else if (it.kind === 'seal') {
    if (g.gear.bell.held) { r.items.splice(i, 1); say(g, 'The cairn bell speaks. The curse folds like a tent.'); settleQuest(g); }
    else say(g, 'The seal hums. Only the Cairn Bell (Region 5) breaks it — the clue was true.');
  }
  if (g.phase === 'return' && g.region === HOME && tileAt(r, g.px, g.py) === 'H') winRun(g);
}

function winRun(g) {
  g.phase = 'won';
  g.outcome = { title: 'YOU CAME DOWN ALIVE',
    line: `${g.quest.title.split(' — ')[0]} settled, the changed pass crossed, home on turn ${g.turn} with ${g.hp}/${g.maxHp} HP.` };
}

export function doStrike(g, beast) {
  const dmg = strikeDamage(g);
  g.opening = 0;
  beast.hp -= dmg;
  say(g, `Strike: ${dmg} dmg to ${beast.name} (${Math.max(0, beast.hp)}/${beast.maxHp} HP).`);
  if (beast.hp <= 0) killBeast(g, beast);
  endTurn(g);
}

export function choose(g, n) {
  const panel = choices(g);
  if (!panel || g.phase === 'dead' || g.phase === 'won') return;
  const beast = panel.beast;
  if (n === 1) {
    if (dist(beast.x, beast.y, g.px, g.py) > 1) {   // advance one tile toward it, then strike weaker
      const dx = Math.sign(beast.x - g.px), dy = Math.sign(beast.y - g.py);
      if (walkable(tileAt(regionOf(g), g.px + dx, g.py))) g.px += dx;
      else if (walkable(tileAt(regionOf(g), g.px, g.py + dy))) g.py += dy;
    }
    return doStrike(g, beast);
  }
  if (n === 2) {                                     // sidestep to the best safe tile
    const r = regionOf(g);
    const options = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      .map(([dx, dy]) => [g.px + dx, g.py + dy])
      .filter(([x, y]) => walkable(tileAt(r, x, y)) && !inDanger(g, x, y)
        && !beastsHere(g).some((b) => b.x === x && b.y === y))
      .sort((a, b) => (tileAt(r, b[0], b[1]) === '^') - (tileAt(r, a[0], a[1]) === '^'));
    if (options.length) { [g.px, g.py] = options[0]; g.opening = 1; say(g, 'Sidestep! The blow will whiff. OPENING earned.'); }
    else say(g, 'Nowhere safe to step — brace or spend gear.');
    pickUp(g);
    return endTurn(g);
  }
  if (n === 3) {
    if (g.supplies > 0) { g.supplies--; g.braced = true; say(g, `Braced behind your pack (−1 supply, ${g.supplies} left).`); }
    else { g.braced = true; say(g, 'Braced bare-handed. It will still hurt less.'); }
    return endTurn(g);
  }
  if (n === 4) {
    const answer = gearAnswer(g, beast);
    if (!answer) { say(g, 'No gear you carry answers this beast. Read the intent instead.'); return; }
    g.gear[answer.id].charges--;
    if (answer.id === 'bell') {
      beast.hp -= 6; beast.intent = null;
      say(g, `The bell rings: 6 dmg, ${beast.name}'s chill dies (${g.gear.bell.charges} charges left).`);
      if (beast.hp <= 0) killBeast(g, beast);
    } else if (answer.id === 'rope') {
      beast.snared = 2; beast.intent = null;
      say(g, `Rope-snare! ${beast.name} is tangled for 2 turns — strike free (${g.gear.rope.charges} charges left).`);
    } else {
      beast.flee = 3; beast.intent = null;
      say(g, `Firebrand flare! ${beast.name} flees for 3 turns (${g.gear.firebrand.charges} charges left).`);
    }
    return endTurn(g);
  }
}

export function rest(g) {
  if (intentBeast(g)) { say(g, 'No resting while a beast telegraphs a blow.'); return; }
  if (g.supplies <= 0) { say(g, 'No supplies left to rest on.'); return; }
  g.supplies--; g.hp = Math.min(g.maxHp, g.hp + 6);
  say(g, `You rest and eat (+6 HP → ${g.hp}/${g.maxHp}, ${g.supplies} supplies left).`);
  endTurn(g);
}

// ---- beast turns: execute the telegraphed blow, move, telegraph the next ---

function telegraph(g, beast) {
  const def = BEASTS[beast.type];
  const dx = Math.sign(g.px - beast.x), dy = Math.sign(g.py - beast.y);
  let tiles = [];
  if (beast.type === 'wolf') {                        // LUNGE: two tiles toward you
    for (let i = 1; i <= def.reach; i++) tiles.push([beast.x + dx * i, beast.y + (dx ? 0 : dy * i)]);
    if (dx && dy) tiles = [[beast.x + dx, beast.y + dy], [beast.x + dx * 2, beast.y + dy * 2]];
  } else if (beast.type === 'goat') {                 // CHARGE: a straight lane
    const horiz = Math.abs(g.px - beast.x) >= Math.abs(g.py - beast.y);
    for (let i = 1; i <= def.reach; i++)
      tiles.push(horiz ? [beast.x + dx * i, beast.y] : [beast.x, beast.y + dy * i]);
  } else if (beast.type === 'wraith') {               // CHILL: the ring around it + your tile
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) tiles.push([beast.x + ox, beast.y + oy]);
    tiles.push([g.px, g.py]);
  } else {                                            // SPIT: exactly where you stand
    tiles = [[g.px, g.py]];
  }
  beast.intent = { kind: def.intent, tiles, dmg: beast.dmg };
}

function endTurn(g) {
  if (g.phase === 'dead' || g.phase === 'won') return;
  g.turn++;
  const r = regionOf(g);

  // Storm wind on the return: every 6 turns it shoves you east unless oilskin.
  if (g.phase === 'return' && g.turn % 6 === 0) {
    if (g.gear.oilskin.held) say(g, 'Storm gust — your oilskin sheds it. You hold your line.');
    else if (walkable(tileAt(r, g.px + 1, g.py))) { g.px++; say(g, 'Storm gust shoves you east! (Oilskin would have held.)'); }
  }

  for (const beast of beastsHere(g)) {
    if (beast.intent) {                               // the telegraphed blow lands
      if (inDanger(g) && beast.intent.tiles.some(([x, y]) => x === g.px && y === g.py)) {
        hurt(g, g.braced ? 2 : beast.intent.dmg,
          g.braced ? `${beast.name}'s ${beast.intent.kind} thuds into your pack.` : `${beast.name}'s ${beast.intent.kind} lands!`);
        if (g.phase === 'dead') return;
      } else if (beast.intent) say(g, `${beast.name}'s ${beast.intent.kind} whiffs past the '!' tiles.`);
      beast.intent = null;
    }
    if (beast.flee > 0) { beast.flee--; beast.x += Math.sign(beast.x - g.px) || 1; continue; }
    if (beast.snared > 0) { beast.snared--; continue; }
    const d = dist(beast.x, beast.y, g.px, g.py);
    if (d > 1 && d <= 7) {                            // stalk closer
      const dx = Math.sign(g.px - beast.x), dy = Math.sign(g.py - beast.y);
      const tries = Math.abs(g.px - beast.x) >= Math.abs(g.py - beast.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const [mx, my] of tries) {
        const nx = beast.x + mx, ny = beast.y + my;
        if (walkable(tileAt(r, nx, ny)) && !(nx === g.px && ny === g.py)
          && !beastsHere(g).some((b) => b !== beast && b.x === nx && b.y === ny)) { beast.x = nx; beast.y = ny; break; }
      }
    }
    if (dist(beast.x, beast.y, g.px, g.py) <= BEASTS[beast.type].reach + 1) telegraph(g, beast);
  }
  g.braced = false;

  // The Hunter crosses regions toward you, one region every few turns.
  if (g.hunter && g.hunter.hp > 0 && g.phase === 'return' && g.hunterRegion !== g.region && g.turn % 4 === 0) {
    const from = g.hunterRegion, to = g.region;
    g.hunterRegion = from + Math.sign(to - from) * (Math.floor(from / 3) === Math.floor(to / 3) ? 1 : 3);
    if (g.hunterRegion === g.region) { g.hunter.x = 1; g.hunter.y = 1; say(g, 'THE HUNTER IS IN THIS REGION.'); }
  }
  if (g.phase === 'return' && g.region === HOME && tileAt(r, g.px, g.py) === 'H') winRun(g);
}

// Waiting is a real turn: beasts stalk and telegraph while you hold your ground.
export function wait(g) {
  if (g.phase === 'dead' || g.phase === 'won') return;
  say(g, 'You hold your ground and read the mountain.');
  endTurn(g);
}
