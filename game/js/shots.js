// The screenshot scenes behind ?shot=start|play|end. Each one plays the real game
// forward with the board's own word finder, so every frame is what a short game
// really looks like and the same seed always gives the same frame.
import { Game } from './game.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

// How many words the play scene has already banked, and how much time it has left.
const PLAY_WORDS = 5;
const PLAY_TIME_LEFT = 87;
// A word "costs" this many seconds of round time in the end scene's fast-forward.
const SECONDS_PER_WORD = 7;

/**
 * Play words on `game` until `stop` says enough: find the best word that continues
 * the chain (any word when the chain is fresh), submit it, and charge the clock.
 * Returns how many words were played.
 */
function autoPlay(game, stop) {
  let played = 0;
  let guard = 0;
  while (!game.over && !stop(game, played) && guard < 60) {
    guard += 1;
    const found = game.board.findWord(game.chainLetter);
    if (found === null) {
      if (!game.shuffle()) break;
      continue;
    }
    for (const tile of found.path) game.select(tile.row, tile.col);
    game.submit();
    game.tick(SECONDS_PER_WORD);
    played += 1;
  }
  return played;
}

/**
 * Set `game` to the named scene (start, play or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    autoPlay(game, (_game, played) => played >= PLAY_WORDS);
    game.timeLeft = PLAY_TIME_LEFT;
    // Leave a word half-spelled, so the shot shows a word being built.
    const next = game.board.findWord(game.chainLetter);
    if (next !== null) {
      for (const tile of next.path.slice(0, 3)) game.select(tile.row, tile.col);
    }
    return { screen: SCREEN_PLAY };
  }
  autoPlay(game, (staged) => staged.over);
  game.tick(game.timeLeft);
  return { screen: SCREEN_OVER };
}
