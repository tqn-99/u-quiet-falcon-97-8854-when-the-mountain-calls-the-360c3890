// input.js — keyboard turns only, as the brief demands.
// Arrows/WASD/vi-keys move (or bump-strike), 1-6 answer a telegraphed intent, B builds a cairn,
// '.' waits, R rests (or retries a finished run), N deals a new seed.

export function bindKeys(handlers) {
  window.addEventListener('keydown', (event) => {
    const k = event.key.toLowerCase();
    const moves = {
      arrowup: [0, -1], w: [0, -1], k: [0, -1],
      arrowdown: [0, 1], s: [0, 1], j: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], h: [-1, 0],
      arrowright: [1, 0], d: [1, 0], l: [1, 0],
    };
    if (moves[k]) { event.preventDefault(); handlers.move(...moves[k]); }
    else if (['1', '2', '3', '4', '5', '6'].includes(k)) handlers.choose(Number(k));
    else if (k === '.' || k === ' ') { event.preventDefault(); handlers.wait(); }
    else if (k === 'r') handlers.restOrRetry();
    else if (k === 'b') handlers.buildCairn();
    else if (k === 'n') handlers.newSeed();
  });
}
