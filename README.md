# Splendor (unofficial)

An online multiplayer implementation of Splendor, for playing with friends in other countries.
2–4 players, official base-game rules, no install — everyone opens a link.

> Unofficial fan project. Splendor is a trademark of Space Cowboys / Asmodee; this project is not
> affiliated with or endorsed by the publisher. All artwork here is original. Card costs, prestige
> values and noble requirements are functional game rules, reproduced for interoperability.

## Status

| Milestone | State |
|---|---|
| M0 — workspace scaffold | **done** |
| M1 — rules engine, verified dataset, test suite | **done** |
| M2 — protocol, server, rooms, reconnect | **done** |
| M3 — client vertical slice | **done** |
| M4 — UI polish, animations, phone layout | **done** |
| M5 — lobby, chat, emotes | done early (see below) |
| M6 — deploy (Pages + Cloudflare Tunnel) | **done** |
| M7 — illustrated art pack | **done** — 45 card illustrations + 10 noble portraits |

What's queued but not built — the art pack, the animation pass, and a 2-player **Duel** mode —
is written up in [docs/ROADMAP.md](docs/ROADMAP.md).

The engine is complete and tested: all four turn actions, gold/joker payment, the 10-token
discard, blind deck reserves, simultaneous noble choices, the final-round rule and tie-breaks.

The server is a real, runnable WebSocket server: rooms with invite codes, redacted per-seat
views, an authoritative action pipeline, chat/emotes, reconnect via signed session tokens, and
disk snapshots so a host-machine reboot doesn't lose a game in progress.

**The client is playable end-to-end.** Vite + React + Tailwind v4, the vector theme pack from
`packages/art` (colourblind-safe: every gem is a distinct shape, not just a colour), a lobby
(create/join by code, ready-up, host starts), the full board (three tiers, bank, nobles, player
panels), click-to-build take-tokens, reserve/buy, the forced-discard and noble-choice modals, an
end screen, and a basic chat/emote bar. Verified live in two real browser tabs against a real
server: room creation, joining, readying, a full turn loop, hidden-information redaction (a
reserved card shows its real face only to its owner, down to the raw bytes on the wire — the
opponent's tab never receives the card id at all), and reconnect-after-reload. That live test
caught and fixed a real bug: React's StrictMode double-invokes a mount effect in development,
which called `GameSocket.connect()` twice back-to-back and raced a second, still-connecting
socket against the first — silently dropping the automatic resume-on-reload message. `connect()`
is now idempotent; see `apps/client/src/lib/socket.ts`.

**M4 (polish) is done too:** a game log panel (the engine logged every action from day one; the
client just never displayed it until now), card/modal/turn-banner animations via `motion`, a
responsive layout verified live at 390px width, and an affordability indicator computed for the
viewing seat regardless of whose turn it is.

**The board fits one screen and explains itself.** It used to stack to ~1100px — unusable on a
1366×768 laptop, which has about 630px of viewport. Rows now take an equal share of the leftover
height and cards size themselves from it (`height:100%` + `aspect-ratio`), with card contents
scaling in container-query units, so there are no fixed card sizes to re-tune. Verified by
measurement at every size from 1920×1080 down to 768×700: **no scrolling in either axis, and the
cards centre to the exact pixel** (cards are *larger* than before at 187px on a 1366×768 screen,
not smaller). Phones below 768px keep readable cards and scroll instead.

**The board moves.** The engine has logged every action since day one, so the animation layer
needs no new protocol: the client diffs the log it last saw against the one it just received and
flies the difference. A bought card travels from its slot to the buyer's tableau, payment arcs
back to the bank, taken gems lob from the piles to a player's panel one after another, a claimed
noble walks over to whoever earned it, the replacement card flips in off the deck, and the panel
of whoever is now up gives a single pulse. Source and destination live in different parts of the
tree - and the source is usually unmounted by the time it is animated - so there is nothing for a
layout animation to interpolate between. Instead `lib/anchors.ts` keeps a named index of where
everything on the board is, snapshotted once per applied action, and `FlightLayer.tsx` draws
throwaway copies travelling across a fixed overlay from where a thing *was* to where it now is.
Planning what moves is pure data (`lib/flight.ts`, covered by its own tests); only the measuring
and the drawing touch the DOM. An opponent's blind reserve flies face down, because its identity
is genuinely secret; a reserve from the face-up row flies face up, because everyone at a real
table watched that card leave.

**Shading is now an answer to a question you are actually asking.** Dimming a card you cannot
afford only means something when there is a brighter card beside it and a decision to make. The
first version shaded on affordability alone, which meant that during an opponent's turn - three
quarters of the game, at four players - the entire board sat grey for no reason. Cards are now
shaded only on your own turn *and* only when something is actually buyable; the rest of the time
a card you could afford gets a faint ring so you can plan ahead, and everything else is simply
drawn. Verified live: waiting on an opponent, 0 of 12 cards shaded and 5 faintly ringed; on your
own turn with two affordable cards, exactly 2 glowing and 10 shaded.

**The board is laid out like the physical game, with your own things pushed to the edges.**
Nobles across the top as square tiles showing their whole portrait, the gem pool beside them,
decks down the left of each row marked with one, two or three dots, and cards carrying prestige
top-left and their bonus gem top-right with costs stacked as coloured discs down the lower
left. Opponents sit in a side column. Your own side is three places rather than one: what you
can do is a reference card at the top of the left column, your purchased cards fan out beneath
it by colour, your reserved cards stack in the opposite corner, and a slim strip along the
bottom keeps prestige and loose tokens.

Reserved cards show only their header strip, like the corner indices of a fanned hand, and
raise the full card to their left on hover *or keyboard focus* - hover alone would leave the
feature unreachable without a mouse. A purchased-card fan tightens as the stack grows and stops
at fourteen with a "+N", because below about five pixels a covered card's strip stops being
readable and the stack becomes a solid block.

Noble tiles are sized as a *proportion* of a card rather than a fixed height - the printed
tiles are roughly two thirds of a printed card, and a fixed height only holds that at one
window size. Measured by constraining the board's height, cards run 97px wide at a 700px
viewport through to 175px at 1080px, and the noble stays between 0.58 and 0.71 of a card's
height across that whole range. Tier rows centre to the pixel at every size and nothing
scrolls in either axis.

**The board is illustrated.** All 45 card paintings and 10 noble portraits are in - 15 (tier x gem colour) buckets of
three variants, so a few cards share a picture exactly as the printed deck does. They are ours,
generated against the brief in [tools/artgen/PROMPTS.md](tools/artgen/PROMPTS.md), which is why
they can ship publicly at all. The one rule that governs the whole pack: **a card's colour comes
from the materials in the scene - red brick, blue slate, verdigris copper - never from a coloured
filter laid over it**, which is what keeps each painting looking like a painting while still
coding its gem at a glance. Grandeur scales with tier, so a row reads as tier 3 before you read a
single cost: quarries and workshops, then merchant houses and quays, then palaces and cathedrals.

The art is full bleed with the stats layered over gradient scrims, and legibility is measured
rather than eyeballed - `check-contrast` rebuilds what the browser composites and reports the
WCAG ratio under the prestige numeral. That caught a pale limestone merchant house at 2.80:1,
below the 3:1 bar for large text. The fix was not a darker scrim, which would have dimmed twenty
good paintings to rescue one: the numeral was simply the last stat still floating unprotected, so
it got its own pill like the cost pips already had. Worst case across all 45 is now 10.75:1.
Verified live at 1652x880: twelve of twelve cards illustrated, no scrolling in either axis, cards
at exactly the 7:10 ratio, rows centred to the pixel, and 670 KB fetched for a board.

A prompt bar above the board says what you can do — *"Your turn — buy a card (3 affordable) ·
take 2 different gems · reserve a card"* — assembled **only** from `legalActions`, so an action
the rules don't allow is never offered. When you can't afford anything, buying simply isn't
mentioned and a hint says why. Cards you can buy glow, cards you merely could afford are ringed
faintly, and the rest are shaded with a "need ⬟2 ●1" badge. Selecting a card opens an action bar
showing the exact payment (*"Buy ⬟2 ●1 ★1"*); unavailable actions explain themselves rather than
vanishing (*"Can't afford this yet"*, *"Reserve full (3)"*). The log and chat moved into a
drawer — which also, finally, makes **chat work during a game** rather than only in the lobby.

**M6 is live.** The client is deployed and permanently reachable at
[zerg009.github.io/splendor-together](https://zerg009.github.io/splendor-together/), built and
published automatically by `.github/workflows/deploy-client.yml` on every push. It reads its
server address from a `?server=` link at runtime, because a Cloudflare quick tunnel hands out a
new random hostname every session, so nothing can be baked into a one-time static build. Starting
a session is one command:

```powershell
cd apps/server
pnpm play
```

This starts the server, starts a Cloudflare quick tunnel in front of it, and prints the exact
link to send your friends (copied to your clipboard automatically). Verified live end-to-end: a
real WebSocket game connection through an actual running tunnel. Full runbook, including the
one-time GitHub Pages setup, in [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Layout

```
packages/engine      pure rules + verified card data (zero runtime deps, deterministic)
packages/protocol    wire schemas (zod) + per-player state redaction
packages/art         swappable theme packs: theme-vector ships, illustrated pack is M7
apps/server          authoritative WebSocket server: rooms, reconnect
apps/client          React + Vite + Tailwind table UI, playable now
tools/selfplay       headless fuzz + determinism harness
docs/                data provenance and rule decisions
```

## Developing

Requires Node 22+ and pnpm.

```bash
pnpm install
pnpm test          # 170 tests across every package: rules, redaction, server, fuzzing
pnpm typecheck     # strict, with noUncheckedIndexedAccess + exactOptionalPropertyTypes
```

### Running the full stack locally

```bash
# terminal 1
cd apps/server
SESSION_SECRET=dev-secret PORT=8080 pnpm dev   # tsx watch; auto-restarts on change

# terminal 2
cd apps/client
pnpm dev                                       # -> http://localhost:5173
```

Open the client URL in two browser tabs (or two browsers/devices), create a room in one, join
with the code in the other, ready up, and play. Note: two tabs of the *same* browser share
`localStorage`, so resuming a session in one can hijack the other's seat — that's the shared-
storage artifact of testing with one browser profile, not something two real friends on separate
devices/computers will ever hit.

Without `SESSION_SECRET` set, the server still runs but generates a random one at startup
and warns that reconnect tokens won't survive a restart — fine for local dev, not for the
Cloudflare Tunnel runbook once that lands in M6. `ALLOWED_ORIGINS` (comma-separated) restricts
which browser origins may open a WebSocket connection; omit it for local development. The
client reads the server's address from `VITE_SERVER_URL` (see `apps/client/.env.example`),
defaulting to `ws://localhost:8080`.

The whole flow (create a room, join, ready up, start, take turns, chat, disconnect, reconnect)
is exercised end-to-end over real WebSocket connections in
`apps/server/test/integration.test.ts`, and was separately verified by hand in real Chrome tabs
against a real running server.

### The fuzzer

The engine's real safety net. It plays complete games and re-checks every structural invariant
after **every single action** — token conservation, card conservation, cached-field consistency,
the token limit at turn boundaries, phase coherence:

```bash
pnpm selfplay -- --games=2000 --policy=random
pnpm selfplay -- --games=2000 --policy=greedy --seed=50000
```

Current status: 4,000 games, ~413,000 actions, zero violations. Games are deterministic in their
seed, so any failure reproduces exactly from the seed printed in the report.

## Design notes

**Why a web app rather than a game engine.** Splendor is ~100 cards and six token piles with no
physics and no realtime: a turn-based state machine. The web gives zero-install cross-platform
play (laptop, tablet, phone) and far simpler netcode. Unity or Godot would add weight without
adding anything the game needs.

**Why not Steam.** Steam Direct is $100 per title with a 30-day hold and a Valve review that an
unlicensed clone would not pass — the official Splendor is already on Steam. Steam's P2P
networking also requires an owned App ID; the 480/Spacewar development ID cannot ship.

**The engine is pure.** `applyAction(state, seat, action)` returns a new state or a typed rule
error. No I/O, no clock, no `Math.random()` — the RNG lives in the state, so a whole game is a
pure function of `(seed, actions[])`. That is what makes games replayable and bug reports exactly
reproducible.

**The server is authoritative, and must redact.** Reserved cards are secret under the
official rules, and deck order obviously is too, so each player gets a different view of the same
game. Clients send intents; the server validates with the engine and ships back a per-seat view
plus the legal action set, so the UI can grey out illegal moves instead of letting players attempt
them.

**Payment is explicit.** A purchase names the exact tokens spent rather than letting the server
auto-pay, because spending gold while holding the real gem is a genuine strategic choice. The
server validates that a payment covers the cost after bonuses, exactly, with no overpaying.

**Redaction is one function, and it is the one that matters most.** `redactFor(state, seat)` in
`packages/protocol` builds the view a given seat is allowed to see: other seats' reserved cards
become `{hidden: true, tier}`, deck contents become a count, and a `reserve` log entry drops its
`cardId` for everyone but the player who reserved it. It is covered by its own test file, and the
server integration tests scan the *raw JSON bytes* sent to the opponent's socket to confirm a
secret card id never appears in them — not just that the parsed object looks right.

**The action pipeline is idempotent against a flaky connection.** Every `gameAction` carries a
per-seat `actionSeq`. A resend of an already-applied sequence number (the client's ack got lost)
is treated as a no-op replay, not a double application; a sequence number ahead of what's
expected is rejected outright rather than guessed at. Reconnecting mid-game resumes the same seat
via an HMAC-signed session token, and a reconnect's new socket forcibly closes any stale old one
still registered for that seat.

**Art is colourblind-safe by construction.** `theme-vector` gives every gem colour its own
polygon silhouette (diamond = rhombus, sapphire = square, emerald = pentagon, ruby = circle,
onyx = hexagon, gold = star) generated from a regular-polygon formula, so colour is never the
only signal for what a token or a card's cost actually is — a convention several other digital
Splendor implementations already use for the same reason.

[docs/DESIGN-BRIEF.md](docs/DESIGN-BRIEF.md) is a self-contained description of the rules, every
component and every state it can be in - written to hand to a designer, and useful as a map of
the UI for anyone new to the code.

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for how to actually get this in front of your
friends, and [docs/DATA-PROVENANCE.md](docs/DATA-PROVENANCE.md) for how the card data was
verified — two of the five public datasets compared turned out to be corrupted, so this is worth
reading before
touching `cards.ts`.
