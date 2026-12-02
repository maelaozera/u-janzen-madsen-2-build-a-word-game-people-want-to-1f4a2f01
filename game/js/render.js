// The screen: it paints the game into the page's DOM — the title screen with its
// rules, the board of letter tiles, the score and chain readouts, the word log and
// the end screen. It never owns game state; it reads the Game and paints it.
import { LETTER_POINTS } from './letters.js';
import { ROWS, COLS } from './board.js';
import { chainMultiplier } from './game.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function formatTime(seconds) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function createRenderer(game) {
  const grid = document.getElementById('grid');
  const tiles = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'tile';
      tile.dataset.row = String(row);
      tile.dataset.col = String(col);
      tile.innerHTML = '<span class="tile-letter"></span><span class="tile-points"></span><span class="tile-order"></span>';
      grid.appendChild(tile);
      tiles.push(tile);
    }
  }

  const els = {
    screens: {
      [SCREEN_TITLE]: document.getElementById('screen-title'),
      [SCREEN_PLAY]: document.getElementById('screen-play'),
      [SCREEN_OVER]: document.getElementById('screen-over'),
    },
    score: document.getElementById('hud-score'),
    time: document.getElementById('hud-time'),
    chainLetter: document.getElementById('hud-chain-letter'),
    chainCount: document.getElementById('hud-chain-count'),
    chainMult: document.getElementById('hud-multiplier'),
    shuffleCount: document.getElementById('shuffle-count'),
    currentWord: document.getElementById('current-word'),
    message: document.getElementById('message'),
    log: document.getElementById('word-log'),
    bestLine: document.getElementById('best-line'),
    finalScore: document.getElementById('final-score'),
    statWords: document.getElementById('stat-words'),
    statLongest: document.getElementById('stat-longest'),
    statBest: document.getElementById('stat-best'),
    statChain: document.getElementById('stat-chain'),
    topWords: document.getElementById('top-words'),
    status: document.getElementById('status'),
  };

  function drawGrid() {
    const selected = new Map(game.selection.map((tile, index) => [`${tile.row},${tile.col}`, index + 1]));
    for (const tile of tiles) {
      const row = Number(tile.dataset.row);
      const col = Number(tile.dataset.col);
      const letter = game.board.letterAt(row, col);
      tile.querySelector('.tile-letter').textContent = letter;
      tile.querySelector('.tile-points').textContent = String(LETTER_POINTS[letter]);
      const order = selected.get(`${row},${col}`);
      tile.querySelector('.tile-order').textContent = order === undefined ? '' : String(order);
      tile.classList.toggle('selected', order !== undefined);
      tile.classList.toggle('last', order === game.selection.length && game.selection.length > 0);
      tile.classList.toggle(
        'chain-start',
        game.chainLetter !== null && game.selection.length === 0 && letter === game.chainLetter,
      );
      tile.classList.toggle(
        'neighbour',
        game.selection.length > 0 && order === undefined && game.canSelect(row, col),
      );
      tile.setAttribute('aria-label', `Tile ${letter}, ${LETTER_POINTS[letter]} points, row ${row + 1} column ${col + 1}`);
    }
  }

  function drawHud() {
    els.score.textContent = String(game.score);
    els.time.textContent = formatTime(game.timeLeft);
    els.time.classList.toggle('low', game.timeLeft <= 15 && !game.over);
    els.chainLetter.textContent = game.chainLetter ?? '—';
    els.chainCount.textContent = game.chain === 0 ? 'fresh chain' : `${game.chain} in a row`;
    els.chainMult.textContent = `x${chainMultiplier(Math.max(1, game.chain)).toFixed(2).replace(/\.?0+$/, '')}`;
    els.shuffleCount.textContent = String(game.shufflesLeft);
    const word = game.currentWord();
    els.currentWord.textContent = word === '' ? 'Tap tiles to spell a word…' : word;
    els.currentWord.classList.toggle('empty', word === '');
    els.message.textContent = game.message;
    els.message.className = `message ${game.messageKind}`;
  }

  function drawLog() {
    const recent = game.wordsFound.slice(-6).reverse();
    els.log.innerHTML = '';
    if (recent.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'log-empty';
      empty.textContent = 'No words yet — your chain starts here.';
      els.log.appendChild(empty);
      return;
    }
    for (const entry of recent) {
      const item = document.createElement('li');
      const word = document.createElement('span');
      word.className = 'log-word';
      word.textContent = entry.word;
      const points = document.createElement('span');
      points.className = 'log-points';
      points.textContent = `+${entry.points} pts · x${entry.multiplier.toFixed(2).replace(/\.?0+$/, '')}`;
      item.append(word, points);
      els.log.appendChild(item);
    }
  }

  function drawOver(best) {
    els.finalScore.textContent = String(game.score);
    els.statWords.textContent = String(game.wordsFound.length);
    els.statLongest.textContent = game.longestWord === '' ? '—' : game.longestWord;
    els.statBest.textContent = game.bestWord === null ? '—' : `${game.bestWord.word} (+${game.bestWord.points})`;
    const bestChain = game.wordsFound.reduce((max, entry) => Math.max(max, entry.chain), 0);
    els.statChain.textContent = bestChain === 0 ? '—' : `${bestChain} words`;
    els.topWords.innerHTML = '';
    const top = game.topWords(5);
    if (top.length === 0) {
      const empty = document.createElement('li');
      empty.textContent = 'No words found this round — try again!';
      els.topWords.appendChild(empty);
    }
    for (const entry of top) {
      const item = document.createElement('li');
      const word = document.createElement('span');
      word.className = 'log-word';
      word.textContent = entry.word;
      const points = document.createElement('span');
      points.className = 'log-points';
      points.textContent = `+${entry.points} pts`;
      item.append(word, points);
      els.topWords.appendChild(item);
    }
    els.bestLine.textContent = `Best score: ${best}`;
  }

  function showScreen(name) {
    for (const [key, section] of Object.entries(els.screens)) {
      section.hidden = key !== name;
    }
  }

  function announce(message) {
    els.status.textContent = message;
  }

  return {
    tiles,
    drawGrid,
    drawHud,
    drawLog,
    drawOver,
    showScreen,
    announce,
    drawAll(screen, best) {
      if (screen === SCREEN_OVER) drawOver(best);
      drawGrid();
      drawHud();
      drawLog();
      showScreen(screen);
    },
  };
}
