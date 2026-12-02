# Ember Keep

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zaidanainunn/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zaidanainunn/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**Ember Keep** — an original arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

You keep a lighthouse in an indigo night. Shadow wisps drift in from the dark
toward the lantern flame. Aim the amber beam with the mouse (or A/D and the
arrow keys), hold click or Space to fire burning pulses — but the beam
overheats if you hold it too long, so every shot is a risk decision.

## How it plays

- **One rule, ten seconds:** point the beam, burn the wisps before they reach
  the flame. Mastering it takes a hundred rounds: five wisp kinds, escalating
  wave patterns, and a Storm Herald boss every fifth wave.
- **Risk pays:** a wisp burned closer to the flame scores up to 3x, and kills
  in a row without a leak build a combo multiplier. Clearing a wave pays a
  bonus. Let one through and a flame dies — and the combo resets.
- **Five wisps:** Drift (slow), Dart (fast zigzag), Shroud (splits in two),
  Gloom (armored, 3 hits), and the Storm Herald boss, which spawns wisps and
  sweeps the dark with a telegraphed dart fan.
- **Ember crates** drift across the sky — shoot one for Spread Beam (three
  pulses), Frost Tide (everything slows), or Aegis (one leak forgiven).
- **Lives** are the three lantern flames, top right. Score is top centre,
  wave top left, combo and heat meters under the lives. Game over shows the
  final score, and R restarts instantly.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Static files only — `game/` plays in desktop Chrome with no network. Sounds
are synthesised in code (WebAudio), art is drawn in code, best score is kept
in `localStorage`. No assets are downloaded.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library.

## Layout

- `game/index.html` — the page, one canvas
- `game/src/config.js` — tuning constants and the palette
- `game/src/random.js` — seeded random numbers
- `game/src/audio.js` — synthesised WebAudio effects
- `game/src/input.js` — mouse and keyboard
- `game/src/world.js` — rules and state (score, lives, combo, heat, power-ups)
- `game/src/wisps.js` — the five wisp kinds and how they move
- `game/src/waves.js` — wave composition and banners
- `game/src/render.js` — every pixel: night world, beam, HUD, screens
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|boss|end`)
- `game/src/main.js` — fixed-timestep loop and wiring
