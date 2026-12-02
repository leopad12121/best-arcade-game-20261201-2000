# best-arcade-game-20261201-2000

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/leopad12121/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/leopad12121/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**MOTHLIGHT** — a glowmoth arcade game. One rule, learned in ten seconds: eat the glowing pollen, dodge the thornbats. Pollen builds a combo (×1–×8, shown big under the score) that pays more the longer you keep it alive; golden blooms worth 250 grow near the bats, so the richest food is always the riskiest. Graze a bat without touching it and the game pays a NEAR MISS bonus — the closer you fly to death, the more it pays.

Waves escalate — patrol bats, then swoopers that telegraph their dive with a red dashed line, then spinners orbiting the flowers — and every 5th wave the **Grand Thornbat** arrives: a boss with 3 HP that charges with a telegraphed rush. Dash straight through it while it charges to land a hit; beat it for +500. Shield blooms (from wave 2) block one hit; moonpetals (from wave 3) slow every bat to 45% for 5 seconds. Three lives, instant restart, synthesized WebAudio sound effects, screen shake and hit-stop on every hit, and a game-over screen that shows your pollen, best combo, near misses and time survived — so every death tells you what to beat next time. No network, no files beyond `game/`.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Play with WASD / arrow keys to fly, SPACE to dash through danger, P to pause, M to mute, ENTER or click to start and restart. `?seed=N` fixes the garden for a deterministic night; `?shot=start|play|bloom|end&seed=N` stages the four screenshot scenes.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
