// A development check, not part of the game: plays many seeded runs with a simple greedy
// player through the real rules and prints how runs go (length, score, endings).
//   node tools/simulate-runs.mjs
import { WORDS, isWord, listOpeningWords, wordsStartingWith } from '../game/src/dictionary.js';
import { createRun, lastWordOf, submitTyped, summarizeRun, takeFreshWord, canTakeFreshWord, stopRun } from '../game/src/game-state.js';
import { tailsOf } from '../game/src/rules.js';

console.log(`words: ${WORDS.length}, opening words: ${listOpeningWords().length}`);
for (const probe of ['WALKED', 'BAKING', 'STOPPED', 'BERRIES', 'BOXES', 'ANTLERS', 'XQZ', 'TING', 'SED']) console.log(probe, isWord(probe));

/** Every legal move from the run's last word. */
function listMoves(run) {
  const moves = [];
  for (const tail of tailsOf(lastWordOf(run))) {
    for (const word of wordsStartingWith(tail)) {
      const cost = word.length - tail.length;
      if (!run.used.has(word) && cost <= run.supply) moves.push({ word, shared: tail.length, cost });
    }
  }
  return moves;
}

const endings = {};
const scores = [];
const lengths = [];
for (let seed = 1; seed <= 300; seed += 1) {
  const run = createRun(seed);
  while (!run.over) {
    const moves = listMoves(run);
    if (moves.length === 0) {
      if (canTakeFreshWord(run)) takeFreshWord(run);
      else stopRun(run);
      continue;
    }
    // A casual player: mostly the first decent join that comes to mind.
    const pick = moves[(seed * 7 + run.chain.length * 13) % moves.length];
    run.typed = pick.word;
    submitTyped(run);
  }
  const summary = summarizeRun(run);
  endings[summary.ending] = (endings[summary.ending] ?? 0) + 1;
  scores.push(summary.score);
  lengths.push(run.chain.length);
}
scores.sort((a, b) => a - b);
const at = (share) => scores[Math.floor(share * (scores.length - 1))];
console.log('endings', endings);
console.log('score p10/p50/p90/max', at(0.1), at(0.5), at(0.9), at(1));
console.log('mean chain length', (lengths.reduce((a, b) => a + b, 0) / lengths.length).toFixed(1));
