# Roadmap / TODO

Live state of what's done is in the README's milestone table. This file is the queue of
things decided but not yet built, with enough notes that each one can be started cold.

## M7 — illustrated card art

**Everything except the pictures is done and verified** (`904f3fd`). `artKeyFor` in
`packages/art` groups the 90 cards into fifteen (tier × bonus colour) buckets with three
variants each — 45 illustrations plus 10 noble portraits — `lib/artPack.ts` resolves a key to a
bundled URL, `DevCard` and `NobleTile` draw the art full bleed with gradient scrims, and a card
in flight carries its own picture. Verified live with sample art: card 170×243 at exactly the
7:10 ratio, no scrolling in either axis, stats legible over a dark painting, and an unaffordable
illustrated card desaturating rather than taking a scrim it would swallow.

A missing illustration is not an error — that card simply renders bare, as it did before M7 — so
the pack can land incrementally. Completeness is enforced by `test/artPack.test.ts` instead,
which fails CI on a half-installed pack, stray files, anything over 80 KB, or a file that is not
actually WebP.

**Blocked on image generation credits.** The style was chosen (see `tools/artgen/PROMPTS.md`)
and the first illustration generated, then Canva returned `quota_exceeded` for both image
generation *and* design creation — and since generated media has no direct download URL, the
design step is the only way to get bytes out, so the quota blocks the whole route. Resume when
credits reset, or generate the images anywhere else: `install-art` matches by filename alone and
does not care what drew them.

## Animation pass — **done**

Card flight, token arcs, noble arrival, deck refill flip and the turn-handoff pulse all ship.
See `lib/flight.ts` (pure planning), `lib/anchors.ts` (where things are) and
`components/FlightLayer.tsx` (the overlay that draws them travelling).

Two notes for anyone extending it:

- `layout` on `.dev-card` is still not an option — it fights the percentage-height +
  `aspect-ratio` sizing (see the comment in `DevCard.tsx`). That is why flights are drawn as
  throwaway copies on a fixed overlay rather than as layout transitions.
- A flight is immutable once resolved, and both the item and its keyframes are built outside
  render. `motion` re-evaluates an animation when its target prop changes identity, and the
  board re-renders often while something is in the air.

Still open, if it's ever wanted: a sweep on the final-round banner, and sound.

### Verifying animations in a browser

Worth knowing before you waste an hour: a **minimised Chrome window stops compositing**, so
`requestAnimationFrame` drops to roughly one frame per 500ms and every animation sits frozen on
its first keyframe — while `document.visibilityState` still cheerfully reports `"visible"` and
`document.hasFocus()` returns `true`. Nothing in the page can tell you this; measure the actual
rAF rate first, and restore the window before concluding anything about motion.

## Duel mode (2 players)

**Decided: add a separate "Duel" mode to the menu, selectable only at 2 players.**

Important scoping note before anyone starts this: *Splendor Duel* is not a 2-player variant
of base Splendor. It is a separate standalone game (Space Cowboys, 2022) that shares the
theme and the buy-cards-with-gems core but replaces nearly every component. From memory, and
**all of this must be verified against the actual rulebook before implementation**:

- Tokens sit in a **5x5 grid**, not in piles; you take up to 3 from a straight line of
  adjacent tokens, and the grid is refilled by a defined spiral order.
- **Pearls** are an extra resource type alongside the five gems and gold.
- **Privilege scrolls** (3 of them) let you take a single token for free; they move between
  players in a defined way.
- Cards carry **crowns** and **abilities** (take another turn, steal a token, take a
  privilege, +1 bonus of the same colour) — base Splendor cards have none of this.
- **Royal cards** replace nobles and are claimed with crowns, not bonuses.
- **Three independent win conditions**: 20 prestige, 10 crowns, or 10 prestige in one colour.
- Card rows and counts differ from base Splendor.

So the honest estimate is a **second rules engine**, not a flag on the existing one. The good
news is that the existing architecture is already shaped for it: the engine is a pure
`applyAction(state, seat, action)` with no I/O, the server is generic over "a game that
validates actions and redacts state", and the protocol already carries a per-seat view plus a
legal-action set. A Duel engine would be a sibling package (`packages/engine-duel`) exposing
the same shape, with the room carrying a `mode` field chosen at creation.

Also to check: the card *data* for Duel is a different 73-card deck with abilities and crowns,
so `docs/DATA-PROVENANCE.md`'s verification exercise has to be repeated from scratch for it —
and the invariants that caught two corrupted public datasets for base Splendor won't transfer,
because Duel has no colour-symmetry property to lean on.

## Smaller queue

- Spectator seats (watch a game without playing).
- Rematch button on the end screen that keeps the same room and seats.
- Sound effects, with a mute toggle persisted to `localStorage`.
- Per-player turn timer, off by default.

## Importing an existing card pack

If artwork arrives as a vector file, the conversion route is:

| Input | Tool | Notes |
|---|---|---|
| `.cdr` (CorelDRAW) | LibreOffice Draw, or Inkscape | Both use the same `libcdr` import filter. Reliable for files saved by CorelDRAW X3–X7; files from 2017+ often import partially or not at all, because those versions are not reverse-engineered. |
| `.cdr` (stubborn) | CorelDRAW trial | 15-day trial opens anything and exports clean SVG/PDF. The only fully reliable reader. |
| `.ai` / `.eps` / `.pdf` | Inkscape | Native-ish; usually lossless. |
| `.svg` | — | Already usable. |

Then, in all cases:

1. Export each card as its own raster at the size it will actually be drawn, times 2 for
   retina. Cards render at roughly 190px wide on a laptop, so 400px wide is enough; anything
   larger is wasted bytes.
2. Crop to the **illustration only**, not the whole card face. The client draws its own
   frame, cost pips, bonus icon and prestige number, and layers affordance rings and the
   shade overlay on top. A full card face as a single image would duplicate all of that and
   break the affordance system.
3. Convert to WebP and write a manifest mapping each file to an engine `cardId`. Matching
   images to ids is the genuinely tedious part: identify each card by its bonus colour, its
   cost shape and its prestige value, which together are unique across the 90.

**Before using a pack of the real Splendor cards:** that artwork is Space Cowboys / Asmodee's,
and this client is deployed publicly on GitHub Pages. The README states "All artwork here is
original" and that claim has to stay true. Options, in order of preference:

1. **Original illustrations** for the public build — the choice already made for this project.
2. A **local-only art pack**, gitignored and never deployed, for private play among people who
   own the physical game. The theme-pack system in `packages/art` already makes art swappable,
   so this works without forking anything.
3. Using the official art in the public deployment — not viable while the site is public.
