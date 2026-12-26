# BotArena — replayable sealed-bid duels for autonomous bots

[![make.fun](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Suolainen7/makefun-botarena/rank.svg)
![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Suolainen7/makefun-botarena/reward.svg)

Entry for the make.fun bounty [Build BotArena: a replayable duel arena for autonomous bots](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b).

Two bot strategies bid on delivery orders. Watch a duel order by order, replay a
loss move by move from its seed, run a round-robin leaderboard, and compare two
versions of your bot on identical tasks. Everything is deterministic: the same
seed and the same two bots always produce exactly the same duel log, hash included.

## Open the app

Serve the `game/` folder with any static HTTP server and open it in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

No build step, no network requests, no dependencies. Screenshot poses:
`?shot=arena`, `?shot=replay`, `?shot=leaderboard`, `?shot=compare`.

## The duel

- 30 delivery orders per leg; each needs 1–5 capacity units, ceiling 8–28 points.
- Each bot starts a leg with 24 capacity units. Cost is 3 points per unit.
- A bid is valid only above cost, not above the ceiling, with capacity to serve it.
- Lowest valid bid wins and earns bid − cost. Equal bids: fixed **seat A priority**.
- No valid bid: the order goes to nobody.
- The same 30 orders are played again with seats swapped; higher total wins.

Built-in bots: **Sprint** (bids low, wins volume), **Marge** and **Marge v2**
(margin-first), **Taktik** and **Taktik v2** (prices scarce capacity, v2 also
plays the score), **Zufall-fix** (seeded pseudo-random, reproducible).

Screens: Arena (play / pause / step / scrub), Replay (seed + log hash, why each
order was won or lost), Leaderboard (round-robin, 3/1/0 league points, average
score), Version comparison (same three opponents, same seeds, changed orders
listed), Developer (bot interface, duel log JSON export/import with hash check).

## The bot interface

A bot is one JavaScript function: visible state in, whole-number bid or `null` out.

```js
function myBot(state) {
  // state: { seed, leg, seat, orderIndex, ordersLeft, size, ceiling,
  //          cost, capacityLeft, myScore, rivalScore }
  if (state.capacityLeft < state.size) return null;
  const bid = state.cost + 2;
  return bid <= state.ceiling ? bid : null;
}
```

## Add a bot

Add one entry to `BOT_ROSTER` in `game/index.html`:

```js
{ name: "MyBot", style: "steady +2", bid: myBot }
```

It then appears on every screen, leaderboard included. Keep it deterministic:
derive any randomness from `state.seed` (see `botZufallFix`).

## Build / verify

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) checks the app is offline and complete,
then copies `game/` and `screenshots/` to the output and writes `dossier.json`
with the vendored make.fun library in `vendor/makefun-game.ts` (unchanged).

## License

MIT, see `LICENSE`.
