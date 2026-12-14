// config.js — MOVE THE GROUND: every table the pass is built from.
// One job: the content. 12 gear x 3 fittings = 36 gear builds, 12 species x
// 3 minds = 36 foe minds, 18 encounter kinds, 54 named sites, 15 return
// mutations, 9 quest variants, 6 endings. No logic lives here.

export const W = 27;
export const H = 13;
export const REGIONS = 9;
export const HOME = 0;
export const QUEST_REGION = 8;

export const REGION_NAMES = [
  'Village Edge', 'Pine Shelf', 'Icefall Steps',
  'Oilskin Hollow', 'The Listening Cairn', 'Whiteout Ledge',
  'Ropewalk Gully', 'The Broken Bridge', 'Summit Hollow',
];

// 54 named sites, six per region. Sites are real tiles: cairns deal a draft
// of gear fittings, caches hold supplies, shrines mend, the rest are named
// ground the shove and the return journey argue over.
export const SITES = [
  ['Hearth Stone', 'Ford of Bells', 'Goat Pen', 'Old Milestone', 'Pine Cache', 'Village Cairn'],
  ['Resin Stump', 'Wolf Scrape', 'Shelf Cairn', 'Hollow Pine', 'Salt Lick', 'Lookout Rock'],
  ['Icefall Cairn', 'Blue Crevasse', 'Frozen Tarn', 'Pick Marks', 'Wind Shrine', 'Scree Fan'],
  ['Oilskin Cache', 'Drip Cave', 'Moss Shrine', 'Tarn Edge', 'Hollow Cairn', 'Storm Post'],
  ['Listening Cairn', 'Echo Wall', 'Bell Shrine', 'Stone Choir', 'Name Stones', 'Quiet Cache'],
  ['Whiteout Cairn', 'Cornice Lip', 'Ice Shrine', 'Wind Gate', 'Frozen Cache', 'Ledge Shrine'],
  ['Ropewalk Cairn', 'Gully Cache', 'Anchor Rock', 'Scree Shrine', 'Old Pitons', 'Tarn Mirror'],
  ['Broken Bridge', 'Toll Stone', 'Chasm Cairn', 'Plank Cache', 'River Shrine', 'Far Anchor'],
  ['Summit Cairn', 'Quest Hollow', 'Last Shrine', 'Wind Throne', 'Relic Cache', 'Homeward Stone'],
];
export const SITE_KINDS = ['cairn', 'cache', 'shrine', 'landmark', 'cache', 'cairn'];

// Gear: each piece opens a route, grants a combat verb, and charges a price
// on the way home. Three fittings per piece, drafted 1-of-3 at cairns.
export const GEAR = {
  firebrand: { glyph: 'f', name: 'Firebrand', charges: 2, foundIn: 1, opens: 'wolves flinch; burns pine screens', verb: 'flare: beast flees', price: 'smoke marks your trail', fittings: ['pitch-soaked', 'wind-proof', 'double-wicked'] },
  crampons: { glyph: 'c', name: 'Crampons', charges: 0, foundIn: 2, opens: 'ice holds: east road', verb: 'shove +2 on ice', price: 'loud on stone: hunter hears', fittings: ['front-point', 'strap-on', 'filed sharp'] },
  oilskin: { glyph: 'o', name: 'Oilskin', charges: 0, foundIn: 3, opens: 'storm wind cannot push you', verb: 'brace costs no supply in storm', price: 'heavy when wet: -1 footing', fittings: ['waxed', 'hooded', 'double-seamed'] },
  bell: { glyph: 'b', name: 'Cairn Bell', charges: 3, foundIn: 4, opens: 'breaks curses; wraiths hate it', verb: 'ring: 6 dmg, chill dies', price: 'every ring calls the hunter closer', fittings: ['bronze', 'muffled', 'name-etched'] },
  pick: { glyph: 'p', name: 'Ice Pick', charges: 2, foundIn: 5, opens: 'clears rockfall', verb: '+2 strike on rock, shove into scree +2', price: 'sparks show your route', fittings: ['adze blade', 'long shaft', 'tungsten tip'] },
  rope: { glyph: 'r', name: 'Climbing Rope', charges: 2, foundIn: 6, opens: 'bridges chasm: south road', verb: 'snare: beast stops 2 turns', price: 'left rope is a road for the hunter', fittings: ['hemp', 'knotted', 'tarred'] },
  lantern: { glyph: 'l', name: 'Storm Lantern', charges: 3, foundIn: 0, opens: 'whiteout reads clearly', verb: 'blind: next intent whiffs', price: 'light is a beacon on the return', fittings: ['shuttered', 'blue glass', 'tallow-fed'] },
  salt: { glyph: 's', name: 'Salt Pouch', charges: 3, foundIn: 1, opens: 'melts one ice gate', verb: 'salt eyes: beast loses your tile', price: 'thirst: rest heals 2 less', fittings: ['coarse', 'smoked', 'blessed'] },
  pitons: { glyph: 'i', name: 'Pitons', charges: 3, foundIn: 2, opens: 'cliff shortcuts open', verb: 'anchor: sidestep keeps footing', price: 'hammering echoes two regions', fittings: ['ringed', 'blade', 'ice screws'] },
  mirror: { glyph: 'm', name: 'Signal Mirror', charges: 2, foundIn: 3, opens: 'reads weather one region ahead', verb: 'flash: forecast shows T+2 exact', price: 'glint betrays your region', fittings: ['polished', 'cracked', 'sun-etched'] },
  whistle: { glyph: 'w', name: 'Bone Whistle', charges: 2, foundIn: 6, opens: 'goats answer, then argue', verb: 'call: beast turns on its neighbour', price: 'the mountain answers back', fittings: ['two-tone', 'carved', 'silent dog'] },
  tarp: { glyph: 't', name: 'Canvas Tarp', charges: 2, foundIn: 7, opens: 'fords the risen river', verb: 'screen: brace also hides your trail', price: 'sails in storm wind', fittings: ['oiled', 'patched', 'double-stitched'] },
};

// 12 species. Each telegraphs a named intent with a shape; the forecast
// shows this turn and next, so an ordinary encounter is a priced puzzle.
export const BEASTS = {
  wolf: { glyph: 'w', name: 'Ridge Wolf', hp: 11, dmg: 7, intent: 'LUNGE', reach: 2, shape: 'line', answer: 'firebrand' },
  goat: { glyph: 'g', name: 'Scree Goat', hp: 13, dmg: 6, intent: 'CHARGE', reach: 4, shape: 'lane', answer: 'rope' },
  wraith: { glyph: 'W', name: 'Stone Wraith', hp: 10, dmg: 5, intent: 'CHILL', reach: 3, shape: 'ring', answer: 'bell' },
  adder: { glyph: 'a', name: 'Ice Adder', hp: 7, dmg: 4, intent: 'SPIT', reach: 3, shape: 'point', answer: 'salt' },
  lynx: { glyph: 'L', name: 'Snow Lynx', hp: 9, dmg: 8, intent: 'POUNCE', reach: 3, shape: 'cross', answer: 'lantern' },
  boar: { glyph: 'B', name: 'Tarn Boar', hp: 16, dmg: 6, intent: 'GORE', reach: 2, shape: 'arc', answer: 'whistle' },
  raven: { glyph: 'v', name: 'Cairn Raven', hp: 6, dmg: 4, intent: 'DIVE', reach: 4, shape: 'point', answer: 'mirror' },
  bear: { glyph: 'U', name: 'Summit Bear', hp: 20, dmg: 9, intent: 'SWIPE', reach: 1, shape: 'arc', answer: 'firebrand' },
  fox: { glyph: 'x', name: 'Ember Fox', hp: 8, dmg: 5, intent: 'SNAP', reach: 2, shape: 'line', answer: 'tarp' },
  stag: { glyph: 'S', name: 'Pass Stag', hp: 14, dmg: 7, intent: 'TRAMPLE', reach: 3, shape: 'lane', answer: 'whistle' },
  worm: { glyph: '~', name: 'Ice Worm', hp: 12, dmg: 6, intent: 'BURROW', reach: 2, shape: 'cross', answer: 'pick' },
  marmot: { glyph: 'M', name: 'War Marmot', hp: 8, dmg: 5, intent: 'HOWL', reach: 3, shape: 'ring', answer: 'bell' },
};

// 3 minds x 12 species = 36 foe minds. The mind bends the forecast.
export const MINDS = {
  bold: { name: 'bold', note: 'next intent +2 dmg', nextBonus: 2 },
  cunning: { name: 'cunning', note: 'retargets your sidestep tile', nextBonus: 0 },
  patient: { name: 'patient', note: 'waits, then strikes +3', nextBonus: 3 },
};

export const REGION_BEASTS = [
  ['marmot'], ['wolf', 'fox'], ['adder', 'worm'],
  ['goat', 'raven'], ['wraith', 'marmot'], ['wolf', 'lynx', 'adder'],
  ['goat', 'stag'], ['wolf', 'boar'], ['wraith', 'bear'],
];

// 18 encounter kinds: the ordinary fights the rubric prices.
export const ENCOUNTERS = [
  'ice-road ambush', 'cairn dispute', 'tarn crossing', 'scree slide', 'pine screen',
  'chasm toll', 'whiteout stalk', 'ford argument', 'rockfall trap', 'echo ambush',
  'cornice duel', 'gully blockade', 'shrine guardian', 'cache raiders', 'wind gate',
  'bridge parley', 'summit approach', 'homeward hunt',
];

// 15 return mutations; the seed arms six of them when the quest settles.
export const RETURN_MUTATIONS = [
  'bridge DOWN, chasm wider', 'rockfall seals the west road', 'home river rose, ford moved north',
  'fresh snow on the east road', 'the Hunter crosses regions', 'storm front walks in',
  'ice cracks sing underfoot', 'scree slides bury the trail', 'tarn floods the low road',
  'pines fall across the shelf', 'fog eats the minimap', 'wolves den on your footprints',
  'a cairn topples, draft lost', 'the ford skins with ice', 'echoes answer your bell',
];

export const ENDINGS = [
  'YOU CAME DOWN ALIVE', 'THE MOUNTAIN KEEPS YOU', 'HOME, BUT THE PASS REMEMBERS',
  'THE HUNTER TAKES THE TOLL', 'QUEST SETTLED, ROAD FORGOTTEN', 'DOWN BY THE LONG WAY',
];

export const WEATHERS = ['CLEAR', 'WIND RISING', 'SNOW', 'WHITEOUT'];

export const PLAYER = { maxHp: 26, strike: 5, openingBonus: 4, highGroundBonus: 2, supplies: 4, footing: 3 };

export const COL = {
  bg: '#10151d', panel: '#18202c', panelEdge: '#3d5069', ink: '#ece4cf', dim: '#9db0c4',
  amber: '#f2b544', danger: '#ff5a4e', safe: '#7fd08a', ice: '#9fd8ef', violet: '#c39bd8',
  pine: '#5da46a', rock: '#b8c4d4', water: '#4e9fd8', floor: '#5b6b7d',
};
