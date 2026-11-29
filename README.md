# Ember Clash

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/taufan98/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/taufan98/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

**Ember Clash** — an original two-player fighting game. Kira the Ember Fox
versus Grom the Stone Golem on the Cinderbridge at dusk. Best of 3 rounds,
60-second timer, health bars, super meter, and a round that ends with a winner.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No network requests:
the game is plain static files under `game/`.

## How to play

- **P1 — Kira:** A/D move · W jump · S block · F jab · G heavy · H ember bolt
- **P2 — Grom:** ←/→ move · ↑ jump · ↓ block · , jab · . heavy · / quake slam
- Crouch + heavy = sweep (beats a standing block) · Jump + heavy = dive kick
- Blocking builds meter — at 50, spend it on a special. Enter starts, Esc pauses, M mutes.
- Click **FIGHT — VS CPU** on the title screen to play alone as Kira.

## Moves

| Fighter | Jab | Heavy | Sweep | Special (50 meter) |
|---------|-----|-------|-------|---------------------|
| Kira (fast, short reach) | 5 dmg, quick | 11 dmg | 8 dmg, low | Ember Bolt fireball, 12 dmg |
| Grom (slow, long reach) | 6 dmg | 15 dmg | 10 dmg, low | Quake Slam shockwave, 14 dmg |

Hits land with hitstop, sparks, knockback and screen shake; fireballs cancel
each other out mid-air. First to 2 rounds takes the bridge.

---

<sub>Entered on [make.fun](https://make.fun/?ref=topandina&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash prizes</sub>
