# CHAINSPELL — the chain-reaction word game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/maelaozera/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/maelaozera/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

CHAINSPELL is an original browser word game. Spell words on a 6x6 board from adjacent tiles (8 directions). The twist: every word after the first must start with the last letter of the previous word, and the chain raises the score multiplier (x1 up to x3). Used tiles vanish, the letters above them fall, and fresh letters drop in. One round lasts 120 seconds. Controls are mouse (click/drag) plus keyboard.

## How to play

- Click or drag across adjacent tiles to spell a word of at least 3 letters, then release to submit it.
- The next word must begin with the last letter of the previous word — keep the chain alive to grow the multiplier.
- Type letters on the keyboard to pick tiles, Backspace to undo a pick, Enter to submit, and Escape to clear the current word.

## Run it

```sh
cd game
python3 -m http.server 8000
```

Then open `http://localhost:8000/index.html` in desktop Chrome. No install and no network needed.

<sub>Entered on [make.fun](https://make.fun/?ref=02gvsh14&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
