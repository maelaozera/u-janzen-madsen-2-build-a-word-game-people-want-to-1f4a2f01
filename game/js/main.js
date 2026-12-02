// Boot and the one loop: mouse and keyboard input, the round timer, and the move
// between the title, play and game-over screens.
//
// ?seed=N fixes the dealt letters. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { Game, ROUND_SECONDS } from './game.js';
import { createRandom } from './letters.js';
import { ROWS, COLS } from './board.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'chainspell-best';
const TICK_MS = 100;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = new Game(createRandom(seed));
const renderer = createRenderer(game);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  const best = Math.max(readBest(), game.score);
  let painted = 0;
  function paint() {
    renderer.drawAll(scene.screen, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let best = readBest();
  let dragging = false;
  let focusCell = { row: 0, col: 0 };

  function show(screenName) {
    screen = screenName;
    renderer.drawAll(screen, best);
  }

  function startGame() {
    game.reset();
    focusCell = { row: 0, col: 0 };
    show(SCREEN_PLAY);
    renderer.announce(`Playing. ${ROUND_SECONDS} seconds. Spell any word to start the chain.`);
  }

  function endGame() {
    if (game.score > best) {
      best = game.score;
      saveBest(best);
    }
    show(SCREEN_OVER);
    renderer.announce(`Time up. Final score ${game.score}. Best ${best}.`);
  }

  function sayBad(message) {
    game.message = message;
    game.messageKind = 'bad';
    renderer.drawHud();
  }

  function tapTile(row, col) {
    if (screen !== SCREEN_PLAY || game.over) return;
    if (game.isLastSelected(row, col)) {
      game.undoTile();
    } else if (game.canSelect(row, col)) {
      game.select(row, col);
    } else if (game.selection.length > 0) {
      sayBad('Tiles must touch the last letter you picked.');
      return;
    } else {
      game.select(row, col);
    }
    renderer.drawGrid();
    renderer.drawHud();
  }

  function submitWord() {
    if (screen !== SCREEN_PLAY || game.over) return;
    const result = game.submit();
    if (!result.ok) renderer.announce(result.problem);
    else renderer.announce(`${result.word} for ${result.points} points.`);
    renderer.drawAll(SCREEN_PLAY, best);
  }

  function focusTile(row, col) {
    focusCell = { row, col };
    renderer.tiles[row * COLS + col].focus();
  }

  // Mouse: click a tile to add it (or tap the last one to take it back), and drag
  // across tiles to spell in one sweep.
  for (const tile of renderer.tiles) {
    const row = Number(tile.dataset.row);
    const col = Number(tile.dataset.col);
    tile.addEventListener('mousedown', (event) => {
      event.preventDefault();
      dragging = true;
      tapTile(row, col);
    });
    tile.addEventListener('mouseenter', () => {
      if (dragging) tapTile(row, col);
    });
  }
  document.addEventListener('mouseup', () => {
    dragging = false;
  });

  // Keyboard: arrows move between tiles, Space picks a tile, Enter submits the
  // word, Backspace takes the last tile back, Esc clears, S shuffles the board.
  document.addEventListener('keydown', (event) => {
    if (screen === SCREEN_TITLE && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      startGame();
      return;
    }
    if (screen === SCREEN_OVER && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown' || event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const next = { ...focusCell };
      if (event.key === 'ArrowUp') next.row = Math.max(0, next.row - 1);
      if (event.key === 'ArrowDown') next.row = Math.min(ROWS - 1, next.row + 1);
      if (event.key === 'ArrowLeft') next.col = Math.max(0, next.col - 1);
      if (event.key === 'ArrowRight') next.col = Math.min(COLS - 1, next.col + 1);
      focusTile(next.row, next.col);
    } else if (event.key === ' ') {
      event.preventDefault();
      tapTile(focusCell.row, focusCell.col);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      submitWord();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      game.undoTile();
      renderer.drawGrid();
      renderer.drawHud();
    } else if (event.key === 'Escape') {
      game.clearSelection();
      renderer.drawGrid();
      renderer.drawHud();
    } else if (event.key === 's' || event.key === 'S') {
      game.shuffle();
      renderer.drawAll(SCREEN_PLAY, best);
    }
  });

  document.getElementById('btn-start').addEventListener('click', startGame);
  document.getElementById('btn-again').addEventListener('click', startGame);
  document.getElementById('btn-submit').addEventListener('click', submitWord);
  document.getElementById('btn-clear').addEventListener('click', () => {
    game.clearSelection();
    renderer.drawAll(SCREEN_PLAY, best);
  });
  document.getElementById('btn-shuffle').addEventListener('click', () => {
    game.shuffle();
    renderer.drawAll(SCREEN_PLAY, best);
  });

  // The round clock: ten ticks a second while playing; leaving the tab pauses it.
  window.setInterval(() => {
    if (screen !== SCREEN_PLAY || game.over) return;
    game.tick(TICK_MS / 1000);
    renderer.drawHud();
    if (game.over) endGame();
  }, TICK_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY && !game.over) {
      game.message = 'Paused — welcome back! The clock kept running.';
      game.messageKind = 'info';
      renderer.drawHud();
    }
  });

  renderer.drawAll(SCREEN_TITLE, best);
  renderer.announce('Chainspell. Press Space or click Start to play.');
}

if (shot) runShot(shot);
else runGame();
