// The rules of Dovetail as pure functions: how two words overlap, what a join scores,
// what it costs, and why a word is refused.

export const START_SUPPLY = 30;
export const FRESH_WORD_COST = 3;
export const CLEAN_FINISH_BONUS = 25;
export const DEEP_JOINT = 3;
export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 10;

export const REFUSAL = Object.freeze({
  SHORT: 'short',
  NO_JOINT: 'no-joint',
  UNKNOWN: 'unknown',
  WHOLE_WORD: 'whole-word',
  USED: 'used',
  SUPPLY: 'supply',
});

/** The endings of `word` a next word may start from, shortest first (never the whole word). */
export function tailsOf(word) {
  const tails = [];
  for (let length = 1; length < word.length; length += 1) tails.push(word.slice(-length));
  return tails;
}

/**
 * How many letters the end of `previous` shares with the start of `next`: the longest such
 * overlap that still leaves a letter of each word outside it, or 0.
 */
export function findOverlap(previous, next) {
  for (let shared = Math.min(previous.length, next.length) - 1; shared >= 1; shared -= 1) {
    if (previous.endsWith(next.slice(0, shared))) return shared;
  }
  return 0;
}

/** While a word is still being typed: the longest ending of `previous` the letters so far agree with. */
export function findOverlapWhileTyping(previous, typed) {
  if (typed === '') return 0;
  for (let shared = previous.length - 1; shared >= 1; shared -= 1) {
    const tail = previous.slice(-shared);
    if (tail.startsWith(typed) || typed.startsWith(tail)) return shared;
  }
  return 0;
}

/** Points for a join: word length times shared letters, doubled for a deep joint. */
export function pointsFor(word, shared) {
  const points = word.length * shared;
  return shared >= DEEP_JOINT ? points * 2 : points;
}

/** New letters a join takes from the supply. */
export function costFor(word, shared) {
  return word.length - shared;
}

/**
 * Judge `word` as the next word after `previous`. Returns { ok, refusal, shared, cost, points }.
 * `isWord` is the dictionary test; `used` holds the words already played this run.
 */
export function judgeMove({ previous, word, used, supply, isWord }) {
  const shared = findOverlap(previous, word);
  const cost = costFor(word, shared);
  const refuse = (refusal) => ({ ok: false, refusal, shared, cost, points: 0 });
  if (word.length < MIN_WORD_LENGTH) return refuse(REFUSAL.SHORT);
  if (shared === 0 && findOverlapWhileTyping(previous, word) === 0) return refuse(REFUSAL.NO_JOINT);
  if (!isWord(word)) return refuse(REFUSAL.UNKNOWN);
  if (shared === 0) return refuse(REFUSAL.WHOLE_WORD);
  if (used.has(word)) return refuse(REFUSAL.USED);
  if (cost > supply) return refuse(REFUSAL.SUPPLY);
  return { ok: true, refusal: null, shared, cost, points: pointsFor(word, shared) };
}
