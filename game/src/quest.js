// quest.js — the seed's single quest, nine variants, one true clue.
// The clue is generated FROM the placed quest, so it can never lie: it names
// the region, the landmark, and the gear the danger demands.

import { QUEST_REGION, REGION_NAMES } from './config.js';

const RELICS = [
  'the Sun-Cup of the First Shepherd', 'a bronze astrolabe that points uphill',
  'the Ninth Bell-Clapper',
];
const CURSES = [
  'the Hollow Choir', 'the Frost That Counts Names', 'the Echo That Answers First',
];
const BEAST_NAMES = [
  'Old White-Mane', 'the Toll-Keeper', 'Mother of Scree',
];

export function rollQuest(dice) {
  const kind = dice.pick(['relic', 'curse', 'beast']);
  const where = `Region ${QUEST_REGION + 1}, ${REGION_NAMES[QUEST_REGION]}`;
  if (kind === 'relic') {
    const name = dice.pick(RELICS);
    return {
      kind, name, done: false, variant: RELICS.indexOf(name) + 1,
      title: `RECOVER THE RELIC — ${name}`,
      clue: `True clue: it sleeps in ${where}, past ice or chasm. Gear decides your road.`,
      goal: 'Take the relic (R), then get home to Region 1.',
    };
  }
  if (kind === 'curse') {
    const name = dice.pick(CURSES);
    return {
      kind, name, done: false, variant: CURSES.indexOf(name) + 1,
      title: `BREAK THE CURSE — ${name}`,
      clue: `True clue: its seal (O) waits in ${where}. Only the Cairn Bell (Region 5) breaks it.`,
      goal: 'Ring the Cairn Bell at the seal (O), then get home.',
    };
  }
  const name = dice.pick(BEAST_NAMES);
  return {
    kind, name, done: false, variant: BEAST_NAMES.indexOf(name) + 1,
    title: `DRIVE OUT THE BEAST — ${name}`,
    clue: `True clue: ${name} (B) dens in ${where}. It telegraphs every blow — move the ground.`,
    goal: 'Drive out the beast (B), then get home to Region 1.',
  };
}
