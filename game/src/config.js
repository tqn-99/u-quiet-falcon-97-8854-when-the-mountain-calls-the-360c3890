// config.js — every constant the pass is built from: region names, gear, beasts, colours.
// One job: the tables. No logic lives here, so tuning the game never means hunting through rules.

export const W = 27;              // tiles across one region
export const H = 13;              // tiles down one region
export const REGIONS = 9;         // the pass is a 3x3 knot of regions
export const HOME = 0;            // region 1: the village edge you leave from and return to
export const QUEST_REGION = 8;    // region 9: where the seed's one quest waits

export const REGION_NAMES = [
  'Village Edge', 'Pine Shelf', 'Icefall Steps',
  'Oilskin Hollow', 'The Listening Cairn', 'Whiteout Ledge',
  'Ropewalk Gully', 'The Broken Bridge', 'Summit Hollow',
];

// Gear is the decision engine: each piece opens one danger and answers one beast.
// `opens` is printed in the gear panel so the player (and any screenshot) reads the trade.
export const GEAR = {
  firebrand: { glyph: 'f', name: 'Firebrand', charges: 2, opens: 'wolves & wraiths flinch', foundIn: 1 },
  crampons:  { glyph: 'c', name: 'Crampons',  charges: 0, opens: 'ice holds: east road opens', foundIn: 2 },
  oilskin:   { glyph: 'o', name: 'Oilskin',   charges: 0, opens: 'storm wind cannot push you', foundIn: 3 },
  bell:      { glyph: 'b', name: 'Cairn Bell', charges: 3, opens: 'breaks curses; wraiths hate it', foundIn: 4 },
  pick:      { glyph: 'p', name: 'Ice Pick',  charges: 2, opens: 'clears rockfall; +2 on rock', foundIn: 5 },
  rope:      { glyph: 'r', name: 'Climbing Rope', charges: 2, opens: 'bridges chasm: south road', foundIn: 6 },
};

// Ordinary beasts. Each telegraphs a different INTENT (the tiles it will hit next turn),
// so an ordinary encounter is a reading problem, not a damage race.
export const BEASTS = {
  wolf:   { glyph: 'w', name: 'Ridge Wolf',   hp: 11, dmg: 7, intent: 'LUNGE',  reach: 2 },
  goat:   { glyph: 'g', name: 'Scree Goat',   hp: 13, dmg: 6, intent: 'CHARGE', reach: 4 },
  wraith: { glyph: 'W', name: 'Stone Wraith', hp: 10, dmg: 5, intent: 'CHILL',  reach: 3 },
  adder:  { glyph: 'a', name: 'Ice Adder',    hp: 7,  dmg: 4, intent: 'SPIT',   reach: 3 },
};

// Which beast hunts which region on the way out (seed shuffles within the row).
export const REGION_BEASTS = [
  [], ['wolf'], ['adder'],
  ['goat'], ['wraith'], ['wolf', 'adder'],
  ['goat'], ['wolf'], ['wraith', 'wolf'],
];

export const PLAYER = { maxHp: 26, strike: 5, openingBonus: 4, highGroundBonus: 2, supplies: 4 };

export const COL = {
  bg: '#10151d', panel: '#18202c', panelEdge: '#3d5069', ink: '#ece4cf', dim: '#9db0c4',
  amber: '#f2b544', danger: '#ff5a4e', safe: '#7fd08a', ice: '#9fd8ef', violet: '#c39bd8',
  pine: '#5da46a', rock: '#b8c4d4', water: '#4e9fd8', floor: '#5b6b7d',
};
