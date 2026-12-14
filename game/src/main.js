// main.js — boot and glue. Owns the current run, routes keys into the rules
// (combat.js), redraws after every keyboard turn (render.js), and honours
// ?seed=N plus ?shot=encounter|quest|return|end for the screenshot scenes.

import { newGame } from './world.js';
import { move, choose, rest, wait, buildCairn } from './combat.js';
import { draw } from './render.js';
import { bindKeys } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
const shot = params.get('shot');

let game = shot ? stageShot(shot, seed) : newGame(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function frame() {
  draw(ctx, game);
  status.textContent = game.log[game.log.length - 1] || '';
}
frame();

bindKeys({
  move: (dx, dy) => { move(game, dx, dy); frame(); },
  choose: (n) => { choose(game, n); frame(); },
  wait: () => { wait(game); frame(); },
  restOrRetry: () => {
    if (game.phase === 'dead' || game.phase === 'won') game = newGame(game.seed);
    else rest(game);
    frame();
  },
  buildCairn: () => { buildCairn(game); frame(); },
  newSeed: () => { game = newGame(Math.floor(Math.random() * 90000) + 1); frame(); },
});
