// Word lookups built once from the embedded list: is this a word, which words start with
// these letters, and which words make a good opening word for a run.
import { WORD_TEXT } from './words.js';

export const WORDS = [...new Set(WORD_TEXT.toUpperCase().split(/\s+/).filter((word) => word.length >= 3 && word.length <= 8))];

const WORD_SET = new Set(WORDS);
const WORDS_BY_PREFIX = buildPrefixIndex(WORDS);

/** Every proper prefix of every word, mapped to the words that start with it. */
function buildPrefixIndex(words) {
  const index = new Map();
  for (const word of words) {
    for (let length = 1; length < word.length; length += 1) {
      const prefix = word.slice(0, length);
      const bucket = index.get(prefix);
      if (bucket) bucket.push(word);
      else index.set(prefix, [word]);
    }
  }
  return index;
}

/** The listed words a plural, -ED or -ING form could come from (WALKED: WALK; BAKING: BAKE; STOPPED: STOP). */
function baseFormsOf(word) {
  const bases = [];
  const stems = (stem) => {
    if (!stem.endsWith('E')) bases.push(stem);
    bases.push(`${stem}E`);
    if (stem.length > 3 && stem.at(-1) === stem.at(-2)) bases.push(stem.slice(0, -1));
  };
  if (word.endsWith('IES') || word.endsWith('IED')) bases.push(`${word.slice(0, -3)}Y`);
  if (word.endsWith('ES') && /(S|X|Z|CH|SH|O)$/.test(word.slice(0, -2))) bases.push(word.slice(0, -2));
  if (word.endsWith('S') && !/(S|X|Z|CH|SH)$/.test(word.slice(0, -1))) bases.push(word.slice(0, -1));
  if (word.endsWith('ED')) stems(word.slice(0, -2));
  if (word.endsWith('ING')) stems(word.slice(0, -3));
  return bases;
}

/** True for a listed word and for its plain plural, -ED and -ING forms. */
export function isWord(word) {
  if (WORD_SET.has(word)) return true;
  return baseFormsOf(word).some((base) => base.length >= 3 && WORD_SET.has(base));
}

/** The listed words that begin with `prefix` and are longer than it. */
export function wordsStartingWith(prefix) {
  return WORDS_BY_PREFIX.get(prefix) ?? [];
}

/** How many listed words could join `word` sharing at least `minShared` letters. */
function countJoins(word, minShared) {
  let count = 0;
  for (let shared = minShared; shared < word.length; shared += 1) count += wordsStartingWith(word.slice(-shared)).length;
  return count;
}

let openingWords = null;

/** Words that make a generous first word: plenty of two-letter joins and a few deep ones. */
export function listOpeningWords() {
  openingWords ??= WORDS.filter((word) => word.length >= 5 && word.length <= 7 && countJoins(word, 2) >= 8 && countJoins(word, 3) >= 2);
  return openingWords;
}
