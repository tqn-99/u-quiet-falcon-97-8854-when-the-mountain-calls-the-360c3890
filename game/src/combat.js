// combat.js — MOVE THE GROUND.
// Every ordinary beast telegraphs this turn AND next. Your answer is one of
// six priced choices and none is free: strike eats the blow, sidestep spends
// footing, brace surrenders the tile, shove rewrites the intent into terrain,
// gear burns a charge and marks the trail home, yield ground lets the beast
// block your road back. Every blow moves the ground.

import { W, H, GEAR, BEASTS, MINDS, PLAYER, HOME, ENDINGS } from './config.js';
import { tileAt, setTile, walkable, neighbours, say, markTrail } from './world.js';
import { applyReturnChanges } from './return.js';

const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
export const regionOf = (g) => g.regions[g.region];
export const beastsHere = (g) => {
  const list = regionOf(g).beasts.filter((b) => b.hp > 0);
  if (g.hunter && g.hunter.hp > 0 && g.hunterRegion === g.region) list.push(g.hunter);
  return list;
};
export const intentBeasts = (g) =>
  beastsHere(g).filter((b) => b.intent).sort((a, b) => dist(a.x, a.y, g.px, g.py) - dist(b.x, b.y, g.px, g.py));
export const intentBeast = (g) => intentBeasts(g)[0] || null;
export const inDanger = (g, x = g.px, y = g.py) =>
  beastsHere(g).some((b) => b.intent && b.intent.tiles.some(([tx, ty]) => tx === x && ty === y));

export function strikeDamage(g) {
  let dmg = PLAYER.strike + (g.opening ? PLAYER.openingBonus : 0);
  const here = tileAt(regionOf(g), g.px, g.py);
  if (here === '^') dmg += PLAYER.highGroundBonus;
  if (here === ',') dmg -= 1;
  if (g.gear.pick.held && here === '^') dmg += 2;
  return dmg;
}

export function gearAnswer(g, beast) {
  const id = BEASTS[beast.type].answer;
  if (id && g.gear[id].held && g.gear[id].charges > 0)
    return { id, label: GEAR[id].verb, charges: g.gear[id].charges, price: GEAR[id].price };
  return null;
}

// Where a shove would send the beast, and what the ground does to it there.
export function shoveForecast(g, beast) {
  const dx = Math.sign(beast.x - g.px) || 1, dy = Math.sign(beast.y - g.py);
  const r = regionOf(g);
  let x = beast.x, y = beast.y, steps = 0;
  for (let i = 0; i < 2; i++) {
    const nx = x + dx, ny = y + (dx ? 0 : dy);
    const ch = tileAt(r, nx, ny);
    if (ch === '#' || ch === 'T') { return { x, y, steps, terrain: 'pine/rock wall', dmg: 3, note: 'slams the wall, prone' }; }
    x = nx; y = ny; steps++;
    if (ch === 'x') return { x, y, steps, terrain: 'CHASM', dmg: 99, note: 'falls — encounter over' };
    if (ch === '~') return { x, y, steps, terrain: 'tarn', dmg: 2, note: 'soaked, flees 2 turns' };
    if (ch === '*') return { x, y, steps, terrain: 'ice', dmg: 4, note: 'slides, prone, intent dies' };
    if (ch === '%') return { x, y, steps, terrain: 'rockfall', dmg: 5, note: 'buried to the knees, snared' };
    if (ch === ',') return { x, y, steps, terrain: 'scree', dmg: 3, note: 'scree takes its footing' };
    if (ch === '^') return { x, y, steps, terrain: 'high rock', dmg: 2, note: 'scrambles, loses opening' };
  }
  return { x, y, steps, terrain: 'open ground', dmg: 1, note: 'moved out of its own intent' };
}

// The six choices, priced in numbers and route-home consequences.
export function choices(g) {
  const foes = intentBeasts(g);
  const beast = foes[0];
  if (!beast) return null;
  const dmg = strikeDamage(g);
  const adjacent = dist(beast.x, beast.y, g.px, g.py) <= 1;
  const answer = gearAnswer(g, beast);
  const shove = shoveForecast(g, beast);
  const others = foes.slice(1).map((b) => `${b.name} ${b.intent.kind} ${b.intent.dmg}`).join(' + ');
  return {
    beast, foes,
    lines: [
      { key: '1', name: adjacent ? 'STRIKE' : 'ADVANCE+STRIKE',
        text: `${dmg} dmg${g.opening ? ' OPENING' : ''} · foe ${beast.hp}HP${dmg >= beast.hp ? ' → KILL, no blow' : inDanger(g) ? ` · you eat ${beast.intent.dmg}` : ' · clear'}` },
      { key: '2', name: 'SIDESTEP',
        text: `blow whiffs, +OPENING · COST footing ${g.footing}→${Math.max(0, g.footing - 1)}${g.footing <= 0 ? ' (none left: -2HP scree)' : ''}, lose high ground` },
      { key: '3', name: 'BRACE',
        text: `${beast.intent.dmg}→2 dmg · COST 1 supply (${g.supplies} left) + beast takes your tile, route narrows` },
      { key: '4', name: 'SHOVE',
        text: `push into ${shove.terrain}: ${shove.dmg >= 99 ? 'FALLS' : shove.dmg + ' dmg'}, ${shove.note} · COST opening lost, next intent +2 unless prone` },
      answer
        ? { key: '5', name: `SPEND ${GEAR[answer.id].name.toUpperCase()}`,
            text: `${answer.label} (${answer.charges} charges) · PRICE ${answer.price}` }
        : { key: '5', name: 'SPEND GEAR', text: `nothing carried answers ${beast.name} — gear decides this` },
      { key: '6', name: 'YIELD GROUND',
        text: `retreat 3, no dmg · COST beast blocks a road home (+1 blocked gate, now ${g.blockedRoutes})` },
    ],
    others,
  };
}

function hurt(g, amount, why) {
  g.hp -= amount;
  say(g, `${why} −${amount} HP (${Math.max(0, g.hp)}/${g.maxHp}).`);
  if (g.hp <= 0) {
    g.hp = 0; g.phase = 'dead';
    g.outcome = { title: ENDINGS[1], line: `Died in Region ${g.region + 1}, ${regionOf(g).name}, on turn ${g.turn}. Death ends the run.` };
  }
}

function killBeast(g, beast) {
  beast.hp = 0; beast.intent = null; beast.next = null; g.kills++;
  say(g, `${beast.name} is driven off! (${g.kills} beasts settled)`);
  if (beast.boss && !g.quest.done) settleQuest(g);
  if (beast === g.hunter) say(g, 'The Hunter will not follow anyone again.');
}

function settleQuest(g) {
  g.quest.done = true;
  applyReturnChanges(g);
}

export function move(g, dx, dy) {
  if (g.phase === 'dead' || g.phase === 'won' || g.draft) return;
  const r = regionOf(g);
  const nx = g.px + dx, ny = g.py + dy;
  const beast = beastsHere(g).find((b) => b.x === nx && b.y === ny);
  if (beast) return doStrike(g, beast);
  const ch = tileAt(r, nx, ny);
  if (ch === '+') return crossRegion(g, nx, ny);
  if (ch === 'x') {
    if (g.gear.rope.held) {
      setTile(r, nx, ny, '='); say(g, 'Rope bridge: you plank the chasm. The south road is yours — and the hunter\'s.');
      g.px = nx; g.py = ny; markTrail(g); return endTurn(g);
    }
    say(g, 'A chasm. Climbing rope (Region 7) would bridge it — or shove something in.');
    return;
  }
  if (ch === '%') {
    if (g.gear.pick.held && g.gear.pick.charges > 0) {
      g.gear.pick.charges--; setTile(r, nx, ny, '.');
      say(g, `Ice pick clears the rockfall (${g.gear.pick.charges} charges left).`);
      g.px = nx; g.py = ny; markTrail(g); return endTurn(g);
    }
    say(g, 'Rockfall. An ice pick (Region 6) clears it — or detour around.');
    return;
  }
  if (!walkable(ch)) { say(g, ch === '~' ? 'The tarn is too cold to wade. Find the ford (=) or a tarp.' : 'Cliff and pine. No way through — shove is for beasts.'); return; }
  g.px = nx; g.py = ny; markTrail(g);
  if (ch === '*' && !g.gear.crampons.held) {
    hurt(g, 2, 'Ice! Without crampons you slide and crack a rib.');
    const sx = nx + dx, sy = ny + dy;
    if (walkable(tileAt(r, sx, sy))) { g.px = sx; g.py = sy; markTrail(g); }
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
  g.region = next; g.px = px; g.py = py; markTrail(g);
  const r = regionOf(g); r.seen = true;
  g.footing = Math.min(PLAYER.footing, g.footing + 1);
  say(g, `Region ${next + 1}/9 — ${r.name}. Sites: ${r.sites.map((s) => s.name).join(' · ')}`);
  for (const it of r.items) if (it.kind === 'gear')
    say(g, `You see: ${GEAR[it.id].name} (${GEAR[it.id].glyph}) — ${GEAR[it.id].opens}.`);
  pickUp(g);
  endTurn(g);
}

function pickUp(g) {
  const r = regionOf(g);
  const site = r.sites.find((s) => s.x === g.px && s.y === g.py && !s.used);
  if (site) {
    if (site.kind === 'cache') { site.used = true; g.supplies += 2; say(g, `${site.name}: cache +2 supplies (${g.supplies}).`); }
    else if (site.kind === 'shrine') { site.used = true; g.hp = Math.min(g.maxHp, g.hp + 4); say(g, `${site.name}: shrine +4 HP (${g.hp}/${g.maxHp}).`); }
    else if (site.kind === 'cairn') { site.used = true; openDraft(g, site); }
    else say(g, `${site.name}. Named ground — remember it for the way home.`);
  }
  const i = r.items.findIndex((it) => it.x === g.px && it.y === g.py);
  if (i >= 0) {
    const it = r.items[i];
    if (it.kind === 'gear') {
      r.items.splice(i, 1);
      g.gear[it.id] = { held: true, charges: GEAR[it.id].charges, fitting: null };
      g.gearFound++;
      say(g, `GEAR: ${GEAR[it.id].name}${GEAR[it.id].charges ? ` (${GEAR[it.id].charges} charges)` : ''} — ${GEAR[it.id].opens}. Price home: ${GEAR[it.id].price}.`);
    } else if (it.kind === 'relic') {
      r.items.splice(i, 1);
      say(g, `You lift ${g.quest.name}. It is heavier than it looks.`);
      settleQuest(g);
    } else if (it.kind === 'seal') {
      if (g.gear.bell.held) { r.items.splice(i, 1); say(g, 'The cairn bell speaks. The curse folds like a tent.'); settleQuest(g); }
      else say(g, 'The seal hums. Only the Cairn Bell (Region 5) breaks it — the clue was true.');
    }
  }
  if (g.phase === 'return' && g.region === HOME && tileAt(r, g.px, g.py) === 'H') winRun(g);
}

// Cairn draft: choose 1 of 3 fittings, permanently. Build is a commitment.
function openDraft(g, site) {
  const pool = Object.keys(GEAR).filter((id) => !g.gear[id].held || !g.gear[id].fitting);
  const options = [];
  for (let i = 0; i < 3 && pool.length; i++) {
    const id = pool[(g.seed + g.turn + i * 5) % pool.length];
    if (!options.some((o) => o.id === id)) options.push({ id, fitting: GEAR[id].fittings[(g.seed + i) % 3] });
  }
  if (!options.length) { say(g, `${site.name}: the cairn has nothing left to teach.`); return; }
  g.draft = { site: site.name, options };
  say(g, `${site.name}: DRAFT 1 OF 3 fittings — the choice is permanent.`);
}

export function chooseDraft(g, n) {
  if (!g.draft) return false;
  const opt = g.draft.options[n - 1];
  if (!opt) return true;
  if (!g.gear[opt.id].held) { g.gear[opt.id] = { held: true, charges: GEAR[opt.id].charges, fitting: opt.fitting }; g.gearFound++; }
  else g.gear[opt.id].fitting = opt.fitting;
  if (GEAR[opt.id].charges) g.gear[opt.id].charges += 1;
  say(g, `DRAFTED: ${GEAR[opt.id].name} (${opt.fitting}) — ${GEAR[opt.id].verb}. Price home: ${GEAR[opt.id].price}.`);
  g.draft = null;
  endTurn(g);
  return true;
}

function winRun(g) {
  g.phase = 'won';
  const title = g.blockedRoutes > 0 ? ENDINGS[2] : ENDINGS[0];
  g.outcome = { title,
    line: `${g.quest.title.split(' — ')[0]} settled, the changed pass crossed, home on turn ${g.turn} with ${g.hp}/${g.maxHp} HP, ${g.blockedRoutes} road(s) blocked behind you.` };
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
  if (g.draft) return chooseDraft(g, n);
  const panel = choices(g);
  if (!panel || g.phase === 'dead' || g.phase === 'won') return;
  const beast = panel.beast;
  const r = regionOf(g);
  if (n === 1) {
    if (dist(beast.x, beast.y, g.px, g.py) > 1) {
      const dx = Math.sign(beast.x - g.px), dy = Math.sign(beast.y - g.py);
      if (walkable(tileAt(r, g.px + dx, g.py))) g.px += dx;
      else if (walkable(tileAt(r, g.px, g.py + dy))) g.py += dy;
      markTrail(g);
    }
    return doStrike(g, beast);
  }
  if (n === 2) {
    const options = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
      .map(([dx, dy]) => [g.px + dx, g.py + dy])
      .filter(([x, y]) => walkable(tileAt(r, x, y)) && !inDanger(g, x, y)
        && !beastsHere(g).some((b) => b.x === x && b.y === y));
    if (options.length) {
      [g.px, g.py] = options[0]; g.opening = 1; markTrail(g);
      if (g.gear.pitons.held) say(g, 'Sidestep on pitons! Blow whiffs, OPENING earned, footing kept.');
      else if (g.footing > 0) { g.footing--; say(g, `Sidestep! Blow whiffs, OPENING earned — footing spent (${g.footing} left).`); }
      else { say(g, 'Sidestep on scree with no footing left.'); hurt(g, 2, 'Scree takes its price.'); }
      if (beast.mind === 'cunning' && beast.next) say(g, 'Cunning mind: it already marked your new tile for next turn.');
    } else say(g, 'Nowhere safe to step — brace, shove, or yield.');
    pickUp(g);
    return endTurn(g);
  }
  if (n === 3) {
    const stormFree = g.gear.oilskin.held && g.weather >= 2;
    if (g.supplies > 0 && !stormFree) { g.supplies--; say(g, `Braced behind your pack (−1 supply, ${g.supplies} left).`); }
    else say(g, stormFree ? 'Braced in oilskin: the storm pays your supply.' : 'Braced bare-handed. It will still hurt less.');
    g.braced = true;
    // The beast takes your tile: you give ground, the route narrows.
    const dx = Math.sign(g.px - beast.x), dy = Math.sign(g.py - beast.y);
    if (walkable(tileAt(r, g.px + dx, g.py + dy))) { g.px += dx; g.py += dy; markTrail(g); }
    say(g, `${beast.name} takes the tile you held. The road home is narrower.`);
    return endTurn(g);
  }
  if (n === 4) {
    const shove = shoveForecast(g, beast);
    g.opening = 0; g.shoveCount++;
    beast.x = shove.x; beast.y = shove.y;
    const bonus = (tileAt(r, shove.x, shove.y) === '*' && g.gear.crampons.held) ? 2
      : (shove.terrain === 'scree' && g.gear.pick.held) ? 2 : 0;
    if (shove.dmg >= 99) { say(g, `SHOVE! ${beast.name} goes into the chasm. The ground did the killing.`); killBeast(g, beast); }
    else {
      beast.hp -= shove.dmg + bonus;
      say(g, `SHOVE into ${shove.terrain}: ${shove.dmg + bonus} dmg — ${shove.note} (${Math.max(0, beast.hp)}/${beast.maxHp} HP).`);
      if (shove.terrain === 'ice' || shove.terrain === 'pine/rock wall') { beast.prone = 1; beast.intent = null; }
      if (shove.terrain === 'tarn') { beast.flee = 2; beast.intent = null; }
      if (shove.terrain === 'rockfall') { beast.snared = 2; beast.intent = null; }
      if (beast.hp <= 0) killBeast(g, beast);
      else if (beast.intent) { beast.intent = null; beast.enraged = 2; say(g, 'Its intent is rewritten — next blow +2 unless it falls first.'); }
    }
    return endTurn(g);
  }
  if (n === 5) {
    const answer = gearAnswer(g, beast);
    if (!answer) { say(g, 'No gear you carry answers this beast. Move the ground instead.'); return; }
    g.gear[answer.id].charges--;
    beast.intent = null;
    if (answer.id === 'bell' || answer.id === 'mirror') {
      beast.hp -= 6;
      say(g, `${GEAR[answer.id].name}: 6 dmg, intent dies (${g.gear[answer.id].charges} charges). Price: ${answer.price}.`);
      if (beast.hp <= 0) killBeast(g, beast);
    } else if (answer.id === 'rope' || answer.id === 'salt') {
      beast.snared = 2;
      say(g, `${GEAR[answer.id].name}: ${beast.name} stops dead for 2 turns. Price: ${answer.price}.`);
    } else if (answer.id === 'whistle') {
      const other = beastsHere(g).find((b) => b !== beast);
      if (other) { other.hp -= 5; say(g, `Whistle! ${beast.name} turns on ${other.name} for 5 dmg. Price: ${answer.price}.`); if (other.hp <= 0) killBeast(g, other); }
      else { beast.flee = 2; say(g, `Whistle! ${beast.name} answers, then argues with the mountain. Price: ${answer.price}.`); }
    } else {
      beast.flee = 3;
      say(g, `${GEAR[answer.id].name}! ${beast.name} flees for 3 turns. Price: ${answer.price}.`);
    }
    return endTurn(g);
  }
  if (n === 6) {
    g.yieldCount++;
    const dx = Math.sign(g.px - beast.x) || -1, dy = Math.sign(g.py - beast.y);
    for (let i = 0; i < 3; i++) {
      const nx = g.px + dx, ny = g.py + (dx ? 0 : dy);
      if (walkable(tileAt(r, nx, ny)) && !beastsHere(g).some((b) => b.x === nx && b.y === ny)) { g.px = nx; g.py = ny; markTrail(g); }
    }
    // The beast blocks a road home: a gate tile on the crossroads turns to rockfall.
    const gateX = Math.floor(W / 2), gateY = Math.floor(H / 2);
    if (tileAt(r, gateX, gateY) === '.') setTile(r, gateX, gateY, '%');
    g.blockedRoutes++;
    beast.intent = null;
    say(g, `YIELD GROUND: you retreat whole, ${beast.name} blocks a road home (${g.blockedRoutes} blocked gate${g.blockedRoutes > 1 ? 's' : ''}). Every price changes the way home.`);
    pickUp(g);
    return endTurn(g);
  }
}

export function buildCairn(g) {
  if (g.phase === 'dead' || g.phase === 'won' || g.draft) return;
  if (g.supplies <= 0) { say(g, 'No supplies to build a cairn with.'); return; }
  g.supplies--; g.cairnsBuilt++;
  setTile(regionOf(g), g.px, g.py, 'C');
  regionOf(g).sites.push({ name: `Your Cairn ${g.cairnsBuilt}`, kind: 'cairn', x: g.px, y: g.py, used: true });
  g.footing = Math.min(PLAYER.footing, g.footing + 1);
  say(g, `You build a cairn (−1 supply). Footing restored; your footprints here will guide — or betray — you home.`);
  endTurn(g);
}

export function rest(g) {
  if (g.draft) return;
  if (intentBeast(g)) { say(g, 'No resting while a beast telegraphs a blow.'); return; }
  if (g.supplies <= 0) { say(g, 'No supplies left to rest on.'); return; }
  g.supplies--; g.hp = Math.min(g.maxHp, g.hp + 6);
  g.footing = PLAYER.footing;
  say(g, `You rest and eat (+6 HP → ${g.hp}/${g.maxHp}, footing full, ${g.supplies} supplies left).`);
  endTurn(g);
}

// ---- telegraphs: this turn and next, shapes per species ------------------

function intentTiles(g, beast) {
  const def = BEASTS[beast.type];
  const dx = Math.sign(g.px - beast.x), dy = Math.sign(g.py - beast.y);
  const tiles = [];
  if (def.shape === 'line') {
    for (let i = 1; i <= def.reach; i++) tiles.push([beast.x + dx * i, beast.y + (dx ? 0 : dy * i)]);
    if (dx && dy) return [[beast.x + dx, beast.y + dy], [beast.x + dx * 2, beast.y + dy * 2]];
  } else if (def.shape === 'lane') {
    const horiz = Math.abs(g.px - beast.x) >= Math.abs(g.py - beast.y);
    for (let i = 1; i <= def.reach; i++) tiles.push(horiz ? [beast.x + dx * i, beast.y] : [beast.x, beast.y + dy * i]);
  } else if (def.shape === 'ring') {
    for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) tiles.push([beast.x + ox, beast.y + oy]);
    tiles.push([g.px, g.py]);
  } else if (def.shape === 'cross') {
    // Pounce/burrow cross lands where the beast will arrive: beside you.
    const cx = beast.x + dx * Math.min(def.reach, Math.abs(g.px - beast.x));
    const cy = beast.y + dy * Math.min(def.reach, Math.abs(g.py - beast.y));
    tiles.push([cx, cy], [cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  } else if (def.shape === 'arc') {
    tiles.push([beast.x + dx, beast.y], [beast.x, beast.y + dy], [beast.x + dx, beast.y + dy], [g.px, g.py]);
  } else {
    // Spit/dive: the tile at full reach toward you — step off the line.
    tiles.push([beast.x + dx * def.reach, beast.y + dy * def.reach]);
  }
  return tiles;
}

function telegraph(g, beast) {
  const def = BEASTS[beast.type];
  const bonus = beast.enraged || 0;
  beast.intent = { kind: def.intent, tiles: intentTiles(g, beast), dmg: beast.dmg + bonus };
  beast.enraged = 0;
  const mind = MINDS[beast.mind] || MINDS.bold;
  beast.next = { kind: def.intent, dmg: beast.dmg + mind.nextBonus, note: `${beast.mind} mind: ${mind.note}` };
}

function endTurn(g) {
  if (g.phase === 'dead' || g.phase === 'won' || g.draft) return;
  g.turn++;
  if (g.turn % 8 === 0) g.weather = (g.weather + 1) % 4;
  const r = regionOf(g);

  if (g.phase === 'return' && g.turn % 6 === 0) {
    if (g.gear.oilskin.held) say(g, 'Storm gust — your oilskin sheds it. You hold your line.');
    else if (walkable(tileAt(r, g.px + 1, g.py))) { g.px++; markTrail(g); say(g, 'Storm gust shoves you east! (Oilskin would have held.)'); }
  }

  for (const beast of beastsHere(g)) {
    if (beast.intent) {
      if (beast.intent.tiles.some(([x, y]) => x === g.px && y === g.py)) {
        hurt(g, g.braced ? 2 : beast.intent.dmg,
          g.braced ? `${beast.name}'s ${beast.intent.kind} thuds into your pack.` : `${beast.name}'s ${beast.intent.kind} lands!`);
        if (g.phase === 'dead') return;
      } else say(g, `${beast.name}'s ${beast.intent.kind} whiffs — the ground moved.`);
      beast.intent = null;
    }
    if (beast.prone > 0) { beast.prone--; say(g, `${beast.name} scrambles up from the ground you moved.`); continue; }
    if (beast.flee > 0) { beast.flee--; const nx = beast.x + (Math.sign(beast.x - g.px) || 1); if (walkable(tileAt(r, nx, beast.y))) beast.x = nx; continue; }
    if (beast.snared > 0) { beast.snared--; continue; }
    const d = dist(beast.x, beast.y, g.px, g.py);
    if (d > 1 && d <= 8) {
      const dx = Math.sign(g.px - beast.x), dy = Math.sign(g.py - beast.y);
      const tries = Math.abs(g.px - beast.x) >= Math.abs(g.py - beast.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const [mx, my] of tries) {
        const nx = beast.x + mx, ny = beast.y + my;
        if (walkable(tileAt(r, nx, ny)) && !(nx === g.px && ny === g.py)
          && !beastsHere(g).some((b) => b !== beast && b.x === nx && b.y === ny)) { beast.x = nx; beast.y = ny; break; }
      }
    }
    if (dist(beast.x, beast.y, g.px, g.py) <= BEASTS[beast.type].reach + 2) telegraph(g, beast);
  }
  g.braced = false;

  if (g.hunter && g.hunter.hp > 0 && g.phase === 'return' && g.hunterRegion !== g.region && g.turn % 4 === 0) {
    const from = g.hunterRegion, to = g.region;
    g.hunterRegion = from + Math.sign(to - from) * (Math.floor(from / 3) === Math.floor(to / 3) ? 1 : 3);
    if (g.hunterRegion === g.region) { g.hunter.x = 1; g.hunter.y = 1; say(g, 'THE HUNTER IS IN THIS REGION — it followed your footprints.'); }
  }
  if (g.phase === 'return' && g.region === HOME && tileAt(r, g.px, g.py) === 'H') winRun(g);
}

export function wait(g) {
  if (g.phase === 'dead' || g.phase === 'won' || g.draft) return;
  say(g, 'You hold your ground and read the forecast: this blow, and the next.');
  endTurn(g);
}
