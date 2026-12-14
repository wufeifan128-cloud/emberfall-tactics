# emberfall-tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wufeifan128-cloud/emberfall-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/wufeifan128-cloud/emberfall-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

**Emberfall Tactics** — a three-map turn-based tactics campaign in the browser. Lead five heroes (Knight, Lancer, Archer, Mage, Cleric) across the Ember Ford, the Ashen Ruins, and against the Emberlord himself.

Positioning is the game: forest, ruins and forts grant defence and cover that makes shots miss (the preview tells you exactly why), hills extend ranged units by one tile, rivers block the map, and forts heal whoever holds them. Every hero has a skill that combos — Shield Bash stuns, Ember Charge rewards a long run-up, Piercing Shot hits the tile behind, Fireball splashes and ignores cover, Mend keeps the line alive. Hover any enemy for a full damage / hit / counter preview before you commit. The enemy AI focus-fires the wounded, hunts your back line, and ends its moves in cover.

Everything is original and offline: canvas art drawn in code, synthesised WebAudio sounds, no libraries, no network requests. Source is split by job: `config` (data), `world` (state), `rules` (movement/range/preview), `ai`, `render`, `input`, `audio`, `shots`, `main` (loop + combat).

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Hand in (writes `out/game`, `out/screenshots`, `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

- **Mouse** — click a hero, blue tiles to move, then Attack / Skill / Wait; hover enemies for the damage preview
- **A / S / M** — attack / skill / move mode
- **Space** — end turn

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
