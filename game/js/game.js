// The game: one 120-second round of CHAINSPELL. It owns the score, the chain, the
// timer and the word log, and it answers every move: select a tile, submit a word,
// shuffle the board. The board itself lives in board.js; the screen in render.js.
import { Board } from './board.js';
import { WORDS } from './words.js';
import { letterPoints } from './letters.js';

export const ROUND_SECONDS = 120;
export const MIN_WORD = 3;
export const MAX_SHUFFLES = 3;
export const MAX_MULTIPLIER = 3;
const LONG_WORD_BONUS = 15;
const LONG_WORD_AT = 6;

/** Points for a word at a given chain length, before the multiplier is applied. */
export function basePoints(word) {
  let points = letterPoints(word);
  if (word.length >= LONG_WORD_AT) points += LONG_WORD_BONUS;
  else if (word.length === 5) points += 5;
  return points;
}

/** The chain multiplier: x1 for the first word, +0.25 per linked word, capped at x3. */
export function chainMultiplier(chain) {
  return Math.min(MAX_MULTIPLIER, 1 + 0.25 * Math.max(0, chain - 1));
}

export class Game {
  constructor(random) {
    this.board = new Board(random);
    this.reset();
  }

  reset() {
    this.board.dealAll();
    this.score = 0;
    this.chain = 0;
    this.chainLetter = null;
    this.timeLeft = ROUND_SECONDS;
    this.shufflesLeft = MAX_SHUFFLES;
    this.selection = [];
    this.wordsFound = [];
    this.message = 'Spell your first word — any word, 3 letters or more.';
    this.messageKind = 'info';
    this.over = false;
    this.bestWord = null;
    this.longestWord = '';
  }

  /** The word the selected tiles spell right now. */
  currentWord() {
    return this.board.wordOf(this.selection);
  }

  /** Can (row, col) join the selection? It must touch the last tile and be unused. */
  canSelect(row, col) {
    return this.board.touchesPath(this.selection, row, col);
  }

  /** Add a tile to the selection; returns false when it cannot join. */
  select(row, col) {
    if (!this.canSelect(row, col)) return false;
    this.selection.push({ row, col });
    return true;
  }

  /** Take the last tile back off the selection. */
  undoTile() {
    this.selection.pop();
  }

  /** Clear the whole selection. */
  clearSelection() {
    this.selection = [];
  }

  /** Is (row, col) the last tile selected? Tapping it again takes it back off. */
  isLastSelected(row, col) {
    const last = this.selection[this.selection.length - 1];
    return last !== undefined && last.row === row && last.col === col;
  }

  /** Check a word against the rules and say why it fails, or null when it passes. */
  checkWord(word) {
    if (word.length < MIN_WORD) return `Too short — words need ${MIN_WORD} letters or more.`;
    if (!WORDS.has(word)) return `${word} is not in the word list. Try another.`;
    if (this.chainLetter !== null && word[0] !== this.chainLetter) {
      return `The chain needs a word starting with ${this.chainLetter}.`;
    }
    return null;
  }

  /**
   * Submit the selected word. On success the tiles vanish, the letters fall, the
   * chain grows and the score rises; on failure the message says why, and the
   * selection stays so the player can fix it.
   */
  submit() {
    const word = this.currentWord();
    const problem = this.checkWord(word);
    if (problem !== null) {
      this.message = problem;
      this.messageKind = 'bad';
      return { ok: false, word, problem };
    }
    this.chain += 1;
    const multiplier = chainMultiplier(this.chain);
    const points = Math.floor(basePoints(word) * multiplier);
    this.score += points;
    this.chainLetter = word[word.length - 1];
    // The fresh letters feed the new chain letter, so a next word is always there.
    this.board.removeTiles(this.selection, this.chainLetter);
    this.selection = [];
    const entry = { word, points, multiplier, chain: this.chain };
    this.wordsFound.push(entry);
    if (this.bestWord === null || points > this.bestWord.points) this.bestWord = entry;
    if (word.length > this.longestWord.length) this.longestWord = word;
    this.message = `${word} — ${points} points${this.chain > 1 ? `, chain x${multiplier.toFixed(2).replace(/0$/, '')}` : ''}! Next word must start with ${this.chainLetter}.`;
    this.messageKind = 'good';
    return { ok: true, ...entry };
  }

  /** Shuffle the board when no word can continue the chain; it restarts the chain. */
  shuffle() {
    if (this.shufflesLeft <= 0) {
      this.message = 'No shuffles left — spell what you can from this board.';
      this.messageKind = 'bad';
      return false;
    }
    this.shufflesLeft -= 1;
    this.board.shuffle();
    this.chain = 0;
    this.chainLetter = null;
    this.clearSelection();
    this.message = 'Board shuffled — a fresh chain starts with any word.';
    this.messageKind = 'info';
    return true;
  }

  /** Advance the clock; the round ends at zero. */
  tick(seconds) {
    if (this.over) return;
    this.timeLeft = Math.max(0, this.timeLeft - seconds);
    if (this.timeLeft === 0) {
      this.over = true;
      this.clearSelection();
    }
  }

  /** Words found, best first, for the end screen. */
  topWords(count) {
    return [...this.wordsFound].sort((a, b) => b.points - a.points).slice(0, count);
  }
}
