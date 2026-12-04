// A small seeded random number generator, so a run can be replayed from its seed (?seed=7).

/** Returns a function giving the next number in [0, 1) for `seed`. */
export function createRandom(seed) {
  let state = (Number(seed) >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** One item of `list`, chosen with `random`. */
export function pickFrom(list, random) {
  return list[Math.floor(random() * list.length)];
}

/** The seed named in the page address, or one from the clock. */
export function seedFromAddress() {
  const named = new URLSearchParams(window.location.search).get('seed');
  return named !== null && /^\d+$/.test(named) ? Number(named) : Date.now() % 2147483647;
}
