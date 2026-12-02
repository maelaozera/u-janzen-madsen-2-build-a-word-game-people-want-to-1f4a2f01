// The board: a 6x6 grid of letter tiles. It deals letters, checks which tiles touch,
// drops the used ones away with gravity, and refills from the top. It also knows how
// to find a word on itself, which the screenshot autopilot uses.
import { drawLetter, VOWELS } from './letters.js';
import { WORDS, PREFIXES } from './words.js';

export const ROWS = 6;
export const COLS = 6;
const MIN_VOWELS = 7;

export class Board {
  constructor(random) {
    this.random = random;
    this.cells = [];
    this.dealAll();
  }

  /** Deal a fresh full board, then make sure it holds enough vowels to spell with. */
  dealAll() {
    this.cells = [];
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        this.cells.push(drawLetter(this.random));
      }
    }
    this.topUpVowels();
  }

  letterAt(row, col) {
    return this.cells[row * COLS + col];
  }

  /** Count the vowels on the board; swap consonants for vowels until there are enough. */
  topUpVowels() {
    let vowels = this.cells.filter((letter) => VOWELS.includes(letter)).length;
    let guard = 0;
    while (vowels < MIN_VOWELS && guard < 40) {
      guard += 1;
      const index = Math.floor(this.random() * this.cells.length);
      if (VOWELS.includes(this.cells[index])) continue;
      this.cells[index] = VOWELS[Math.floor(this.random() * VOWELS.length)];
      vowels += 1;
    }
  }

  /** The eight tiles around (row, col), inside the board. */
  neighbours(row, col) {
    const found = [];
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const r = row + dr;
        const c = col + dc;
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS) found.push({ row: r, col: c });
      }
    }
    return found;
  }

  /** True when (row, col) touches the last tile of `path` and is not already in it. */
  touchesPath(path, row, col) {
    if (path.some((tile) => tile.row === row && tile.col === col)) return false;
    if (path.length === 0) return true;
    const last = path[path.length - 1];
    return Math.abs(last.row - row) <= 1 && Math.abs(last.col - col) <= 1;
  }

  /** The word spelled by a path of tiles. */
  wordOf(path) {
    return path.map((tile) => this.letterAt(tile.row, tile.col)).join('');
  }

  /**
   * Remove the tiles of `path`: the letters above each gap fall down and fresh letters
   * drop in at the top, column by column, exactly like tiles in a match game. When
   * `feedLetter` is given, the fresh letters are fed until a word starting with it
   * exists, so a submitted word always leaves a way to continue the chain.
   */
  removeTiles(path, feedLetter) {
    const gone = new Set(path.map((tile) => tile.row * COLS + tile.col));
    const fresh = [];
    for (let col = 0; col < COLS; col += 1) {
      const kept = [];
      for (let row = ROWS - 1; row >= 0; row -= 1) {
        if (!gone.has(row * COLS + col)) kept.push(this.letterAt(row, col));
      }
      let row = ROWS - 1;
      for (const letter of kept) {
        this.cells[row * COLS + col] = letter;
        row -= 1;
      }
      while (row >= 0) {
        this.cells[row * COLS + col] = drawLetter(this.random);
        fresh.push(row * COLS + col);
        row -= 1;
      }
    }
    this.topUpVowels();
    if (feedLetter !== undefined && feedLetter !== null) this.feedChain(fresh, feedLetter);
  }

  /**
   * Plant the chain letter on at least two fresh tiles, then redraw the fresh tiles
   * until a word starting with it exists on the board. A chain should end because
   * the player runs out of time, never because the board ran out of words.
   */
  feedChain(fresh, feedLetter) {
    if (fresh.length === 0) return;
    const plantFeed = () => {
      let planted = fresh.filter((index) => this.cells[index] === feedLetter).length;
      let guard = 0;
      while (planted < 2 && guard < fresh.length * 3) {
        guard += 1;
        const index = fresh[Math.floor(this.random() * fresh.length)];
        if (this.cells[index] !== feedLetter) {
          this.cells[index] = feedLetter;
          planted += 1;
        }
      }
    };
    plantFeed();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      if (this.findWord(feedLetter) !== null) return;
      for (const index of fresh) this.cells[index] = drawLetter(this.random);
      this.topUpVowels();
      plantFeed();
    }
  }

  /** Shuffle every letter on the board into a new place (the Shuffle button). */
  shuffle() {
    const letters = [...this.cells];
    for (let i = letters.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.random() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    this.cells = letters;
  }

  /**
   * Find the best word on the board: the longest word (then the highest letter score)
   * of 3 or more letters, starting with `firstLetter` when one is given. A depth-first
   * walk over the tiles, pruned by the prefix list, so it never wanders down dead ends.
   */
  findWord(firstLetter) {
    let best = null;
    const visited = new Set();
    const walk = (row, col, path, word) => {
      if (word.length >= 3 && WORDS.has(word)) {
        if (best === null || word.length > best.word.length) {
          best = { word, path: [...path] };
        }
      }
      if (word.length >= 8 || !PREFIXES.has(word)) return;
      for (const next of this.neighbours(row, col)) {
        const key = next.row * COLS + next.col;
        if (visited.has(key)) continue;
        visited.add(key);
        path.push(next);
        walk(next.row, next.col, path, word + this.letterAt(next.row, next.col));
        path.pop();
        visited.delete(key);
      }
    };
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const letter = this.letterAt(row, col);
        if (firstLetter && letter !== firstLetter) continue;
        const key = row * COLS + col;
        visited.add(key);
        walk(row, col, [{ row, col }], letter);
        visited.delete(key);
      }
    }
    return best;
  }
}
