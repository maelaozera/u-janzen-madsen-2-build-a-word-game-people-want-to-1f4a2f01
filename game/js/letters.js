// Letters: what each letter is worth, how often each one appears, and the seeded
// random source every draw comes from (one seed = one board, every time).

// Scrabble-style values: rare letters pay more, so a chain through Q or Z is a prize.
export const LETTER_POINTS = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

export const VOWELS = 'AEIOU';

// How many copies of each letter go in the bag: vowels are common, Q/Z/X/J rare.
const LETTER_COUNTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1, K: 1, L: 4, M: 2,
  N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6, U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

export const LETTER_BAG = Object.entries(LETTER_COUNTS)
  .flatMap(([letter, count]) => Array(count).fill(letter))
  .join('');

/** A small deterministic generator (mulberry32): the same seed deals the same letters. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Draw one letter from the bag with the given random source. */
export function drawLetter(random) {
  return LETTER_BAG[Math.floor(random() * LETTER_BAG.length)];
}

/** How many points a word's letters are worth before length bonus and multiplier. */
export function letterPoints(word) {
  let total = 0;
  for (const letter of word) total += LETTER_POINTS[letter] ?? 0;
  return total;
}
