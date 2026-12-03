[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Masque999/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Masque999/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Letterlink

A small, original word game built for the make.fun
u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01 bounty.
The twist is the chain: every word you play must begin with the last
letter of the word before it, against a 30-second clock, with a bonus
letter each round and a streak multiplier that rewards brave words.

## Play

Serve `game/` with any static server (or open `game/index.html` in
desktop Chrome). No build step, no network requests, no external files.

- **Chain it:** the game gives you a word — say PLANET. Your word must
  start with its last letter: Tiger, Tulip, Tango… then the next word
  starts with *your* word's last letter.
- **Beat the clock:** 30 seconds per word. Run out and you lose a heart;
  lose all 3 and the chain snaps.
- **Bonus letter:** each round shows a glowing bonus letter. Use it
  anywhere in your word and that word scores ×1.5.
- **Streak:** every word in a row without a miss raises your multiplier,
  up to ×2.0. A miss or a timeout resets it.
- **Win:** finish 10 rounds. Rare letters (J, Q, X, Z) are worth the most.
- **Controls:** type the word and press Enter (or click **Link it**).
  **Hint** reveals a word for −15 points. Mouse works for every button.

## Layout

- `game/index.html` — page, title / play / game-over screens
- `game/style.css` — warm paper-and-ink look, big readable letters
- `game/src/words.js` — offline wordbook, letter values, starter words
- `game/src/game.js` — the chain rules: scoring, streaks, timer, hints
- `game/src/main.js` — DOM wiring, rendering, screenshot scenes
- `main.ts` — copies `game/` and `screenshots/` to the output and writes
  `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — make.fun dossier library, unchanged from the kit
