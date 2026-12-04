// One run of Dovetail: the chain of words, the letter supply, the score, and when it ends.
import { isWord, listOpeningWords, wordsStartingWith } from './dictionary.js';
import { createRandom, pickFrom } from './random.js';
import { CLEAN_FINISH_BONUS, FRESH_WORD_COST, MAX_WORD_LENGTH, START_SUPPLY, findOverlap, findOverlapWhileTyping, judgeMove, tailsOf } from './rules.js';

export const ENDING = Object.freeze({ CLEAN: 'clean', STRANDED: 'stranded', STOPPED: 'stopped' });

/** Start a run: a seeded opening word, a full supply, nothing typed. */
export function createRun(seed) {
  const random = createRandom(seed);
  const opening = pickFrom(listOpeningWords(), random);
  return {
    random,
    chain: [{ word: opening, shared: 0, points: 0, fresh: true }],
    used: new Set([opening]),
    supply: START_SUPPLY,
    score: 0,
    bonus: 0,
    typed: '',
    over: false,
    ending: null,
  };
}

export function lastWordOf(run) {
  return run.chain[run.chain.length - 1].word;
}

/** The unused listed words that can join the last word from `tail` within the supply. */
export function countWordsThatFit(run, tail) {
  let count = 0;
  for (const word of wordsStartingWith(tail)) {
    if (!run.used.has(word) && word.length - tail.length <= run.supply) count += 1;
  }
  return count;
}

/** Each usable ending of the last word with how many words fit it, longest ending first. */
export function listTailChoices(run) {
  return tailsOf(lastWordOf(run))
    .map((tail) => ({ tail, fits: countWordsThatFit(run, tail) }))
    .reverse();
}

export function hasAnyMove(run) {
  return tailsOf(lastWordOf(run)).some((tail) => countWordsThatFit(run, tail) > 0);
}

export function canTakeFreshWord(run) {
  return !run.over && run.supply > FRESH_WORD_COST;
}

/** What the typed letters would do right now: the verdict, and where they line up under the last word. */
export function previewTyped(run) {
  const previous = lastWordOf(run);
  const verdict = judgeMove({ previous, word: run.typed, used: run.used, supply: run.supply, isWord });
  const aligned = verdict.ok ? verdict.shared : findOverlapWhileTyping(previous, run.typed);
  return { ...verdict, aligned, previous, typed: run.typed };
}

export function typeLetter(run, letter) {
  if (run.over || run.typed.length >= MAX_WORD_LENGTH) return false;
  run.typed += letter;
  return true;
}

export function eraseLetter(run) {
  if (run.over || run.typed === '') return false;
  run.typed = run.typed.slice(0, -1);
  return true;
}

/** Type the letters of `tail` in place of whatever is typed (a click on an ending chip). */
export function typeTail(run, tail) {
  if (run.over) return false;
  run.typed = tail;
  return true;
}

/** Enter: join the typed word to the chain if the rules allow it. Returns the verdict. */
export function submitTyped(run) {
  const verdict = previewTyped(run);
  if (run.over || !verdict.ok) return verdict;
  run.chain.push({ word: run.typed, shared: verdict.shared, points: verdict.points, fresh: false });
  run.used.add(run.typed);
  run.supply -= verdict.cost;
  run.score += verdict.points;
  run.typed = '';
  settleRun(run);
  return verdict;
}

/** Tab: pay letters to break the chain and continue from a new word. */
export function takeFreshWord(run) {
  if (!canTakeFreshWord(run)) return null;
  const choices = listOpeningWords().filter((word) => !run.used.has(word));
  const word = pickFrom(choices, run.random);
  run.chain.push({ word, shared: 0, points: 0, fresh: true });
  run.used.add(word);
  run.supply -= FRESH_WORD_COST;
  run.typed = '';
  settleRun(run);
  return word;
}

/** Esc: the player ends the run with letters still in hand. */
export function stopRun(run) {
  if (run.over) return;
  run.over = true;
  run.ending = ENDING.STOPPED;
  run.typed = '';
}

/** After every change: an empty supply is a clean finish; no possible move ends the run stranded. */
function settleRun(run) {
  if (run.supply === 0) {
    run.over = true;
    run.ending = ENDING.CLEAN;
    run.bonus = CLEAN_FINISH_BONUS;
    run.score += CLEAN_FINISH_BONUS;
  } else if (!hasAnyMove(run) && !canTakeFreshWord(run)) {
    run.over = true;
    run.ending = ENDING.STRANDED;
  }
}

/** Figures for the end-of-run summary. */
export function summarizeRun(run) {
  const joins = run.chain.filter((link) => !link.fresh);
  let deepest = null;
  run.chain.forEach((link, index) => {
    if (!link.fresh && (deepest === null || link.shared > deepest.shared)) deepest = { ...link, previous: run.chain[index - 1].word };
  });
  return {
    score: run.score,
    bonus: run.bonus,
    ending: run.ending,
    wordsJoined: joins.length,
    lettersShared: joins.reduce((sum, link) => sum + link.shared, 0),
    lettersLeft: run.supply,
    deepest,
  };
}

/**
 * The whole run welded into one string of letters: each word adds only its new letters, and the
 * letters two words share are marked. Returns [{ letter, shared, breakBefore }].
 */
export function weldChain(chain) {
  const train = [];
  for (const link of chain) {
    if (link.fresh) {
      [...link.word].forEach((letter, index) => train.push({ letter, shared: false, breakBefore: index === 0 && train.length > 0 }));
      continue;
    }
    for (let back = 1; back <= link.shared; back += 1) train[train.length - back].shared = true;
    [...link.word.slice(link.shared)].forEach((letter) => train.push({ letter, shared: false, breakBefore: false }));
  }
  return train;
}

export { findOverlap };
