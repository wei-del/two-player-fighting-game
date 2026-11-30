# Emberfall Duel

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/wei-del/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/wei-del/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game that runs entirely offline in a desktop
browser. Two fighters meet on a lantern-lit rooftop at dusk: **Ash, the Ember
Knight**, with a heavy sword and a long reach, against **Gale, the Wind
Duelist**, quick on her feet with a rapier. Best of three rounds, 60 seconds
a round — first to two round wins takes the match.

## How to play

Open `game/index.html` in a desktop browser, or serve it with `node serve.ts`
and open http://localhost:8080. No network requests, no build step.

| | Move | Jump | Block | Jab | Heavy | Special |
|---|---|---|---|---|---|---|
| **P1 — Ash** | A / D | W | S | F | G | H (full meter) |
| **P2 — Gale** | ← / → | ↑ | ↓ | , | . | / (full meter) |

- **Enter** starts the match, **R** rematches after it ends, **M** toggles sound.
- Click **START THE MATCH** on the title screen, or click the P2 line to switch
  player two between a human and a CPU opponent.
- Jab is fast and short; Heavy reaches further and hits harder but recovers
  slowly; Special spends a full meter — Ash's **Ember Burst** is a wide flame
  slash, Gale's **Gale Rush** dashes across the arena.
- Blocking stops damage (one chip point gets through). Landing hits builds
  meter; taking hits builds a little too.

## Feel

Hits freeze the action for a few frames, heavy blows shake the screen, sparks
and embers fly, and a knockout ends the round in slow motion. Sounds are
synthesized live with WebAudio — there are no audio files.

## Files

- `game/` — the game itself, plain static files: `index.html`, `style.css`,
  and `js/` split by job: `main.js` (loop and rounds), `fighters.js` (the
  fighters and their moves), `combat.js` (hits, sparks, shake), `render.js`
  (stage, fighters, HUD), `audio.js` (synth sounds), `input.js` (keyboard
  and mouse), `shots.js` (`?shot=` presets for screenshots).
- `screenshots/` — real renders of the game: the title screen, a mid-fight
  exchange, a special move, and the end of a match.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with `vendor/makefun-game.ts`.
- `serve.ts` — a tiny static server for local play.
- `shots.json` — the four screenshot scenes and their `?shot=` queries.

## License

MIT — see [LICENSE](LICENSE).
