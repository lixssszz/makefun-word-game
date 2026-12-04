[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/lixssszz/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/lixssszz/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Dovetail

A word game in one static bundle. Every word you type must begin with the end of the word before it: the letters the two words share are free and score, and only the new letters come out of a supply of 30. Every word is a trade-off between a safe one-letter join and a greedy three-letter one that doubles — and a run that lands on exactly zero letters pays a bonus.

- Play: serve `game/` with any static server (`python -m http.server -d game 8080`) and open it.
- Design: see `DESIGN.md`.
- Hand-in: `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/`, checks the tree is complete, and writes `dossier.json`.

MIT licensed. No network requests, no build step, no dependencies.

Entered in [make.fun's word game bounty](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).
