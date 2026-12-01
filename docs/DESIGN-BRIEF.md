# Design brief — Splendor (unofficial web implementation)

Paste this whole file to Claude Design. It describes the game's rules, every component on
screen, every state those components can be in, and the constraints the design has to respect.

---

## What I need from you

A visual design for a browser implementation of the board game **Splendor**, playable by 2–4
people in different countries over the internet. The game is fully built and working — engine,
server, animations, and an original illustrated art pack are all done. **What I want is the
look and the layout**, not new rules or new features.

Specifically, I'd like:

1. **A board layout** at desktop (1366×768 and 1920×1080), tablet, and phone.
2. **The anatomy of a development card** — the single most-looked-at object in the game.
3. **A visual language**: palette, type, surface treatment, how "you can do this" is signalled.
4. **The component states** listed below, drawn, so I can see what each looks like.

Please work in the spirit of the physical game — Renaissance gem merchants, oil-painted
illustrations, a table you'd sit at — not a generic dark-mode SaaS dashboard.

---

## The rules, in enough detail to design for

**Goal.** Buy development cards. Cards give you permanent gem bonuses (discounts) and prestige
points. First to **15 prestige** triggers the final round; everyone gets the same number of
turns, then the highest prestige wins. Ties break to the fewest cards bought.

**Currency.** Five gem colours — diamond (white), sapphire (blue), emerald (green), ruby (red),
onyx (black) — plus **gold**, a wildcard joker. Token supply scales with the player count:
4 of each gem at 2 players, 5 at 3, 7 at 4; always 5 gold.

**The board.** Three tiers of development cards, face-up four to a row, each row with its own
face-down deck beside it. Tier 1 is cheap and mostly 0 prestige; tier 3 is expensive and worth
3–5. Above them sit noble tiles — one more than the number of players.

**A turn is exactly one of these five:**

| action | detail |
|---|---|
| Take 3 gems | three *different* colours, one each |
| Take 2 gems | two of the *same* colour, only if that pile has 4 or more |
| Reserve a card | from a face-up row, or blind off the top of a deck. You also take 1 gold. Max 3 reserved at a time |
| Buy a card | from a row, or from your own reserved cards |
| Pass | only offered when literally nothing else is legal |

**Paying for a card.** Cost is reduced by your permanent bonuses — if a card costs 4 ruby and
you own 2 ruby cards, you pay 2 ruby tokens. Gold substitutes for any missing gem. The player
chooses the exact payment, because spending gold while holding the real gem is a real decision.

**End of turn:** you may hold at most **10 tokens**. Over that, you discard down.

**Nobles** visit automatically when your permanent bonuses meet their requirement (e.g. 4 ruby
+ 4 onyx, or 3 each of three colours). Each is worth 3 prestige. If two qualify at once, the
player picks one.

**Hidden information that the design must respect:** a reserved card is secret from the other
players — they can see *that* you reserved one and from which tier, but not which card. Deck
order is secret.

**Around the game:** a lobby with a short room code, players readying up, a host who starts,
reconnect-after-disconnect, in-game chat and emotes, and a running game log.

---

## Every component, and every state it can be in

### Development card
The object players stare at. Current anatomy, which you're welcome to improve:
- A light header band: **prestige number on the left, bonus gem on the right**
- The illustration, full bleed, behind everything
- The cost as **coloured discs stacked down the lower left**, each with a number and the gem

States: **buyable right now** · **affordable but not your turn** · **unaffordable while you're
choosing** (currently desaturated, with a "you still need ⬟2 ●1" badge on hover) · **neutral** ·
**selected** · **flipping in** as a row refills.

The affordance rule matters: cards are only dimmed on your own turn *and* only when something
else is actually buyable. Dimming everything during an opponent's turn told the player nothing
and drained the whole board.

### Deck (one per tier)
Card back, the tier shown as **one, two or three dots**, and the number of cards remaining.
Clickable, to reserve blind.

### Noble tile
Square, full portrait, prestige number, and its requirement as **rectangular chips** (square =
noble requirement, round = card price, so you can tell them apart without focusing). States:
**you already qualify** · **not yet** · **selectable** (when two qualify and you must choose).

### Gem pool
Six token piles with counts. States: **takeable** · **empty/not takeable** · **in your current
selection** (you can click up to three before the action commits).

### Your own area
- **Prestige and your loose tokens** — the two numbers checked most often
- **Purchased cards**, grouped by gem colour and fanned so each card still shows its prestige
  and gem. One colour can reach 18 cards; the fan has to stay readable
- **Reserved cards** (max 3), stacked, with the full card shown on hover or keyboard focus

### Opponents
Compact: name, prestige, loose tokens, permanent bonuses per colour, how many cards and nobles
they have, and how many cards they've reserved (face down — identity is secret).

### Turn guidance
A panel saying what you can do right now, built *only* from genuinely legal actions — so if
you can't afford anything, buying isn't mentioned and a hint explains why. Three tones:
**waiting on someone else** · **your turn** · **urgent** (you must discard, or choose a noble).

### Action bar
Where actions are confirmed. Shows the selected card and the exact payment, plus Buy / Reserve /
Cancel, or the gems you've picked so far. Unavailable actions explain themselves — "Can't afford
this yet", "Reserve full (3)" — rather than silently vanishing.

### Modals
**Discard down to 10** · **Choose which noble visits** · **Game over** with final standings.

### Side drawer
Game log and chat with emotes.

### Motion
Already built, worth designing around: a bought card flies to its owner, payment arcs back to
the pool, taken gems lob from the pool to the player, a claimed noble crosses to whoever earned
it, the replacement card flips in off the deck, and the newly active player's panel pulses.

---

## Constraints — these are firm

1. **One screen, no scrolling, at 768px of height and up.** Phones may scroll. This is the
   hardest constraint: the card rows are sized from whatever vertical space everything else
   leaves, so every band added at top or bottom makes every card smaller. Cards currently run
   97px wide at a 700px viewport and 175px at 1080px.
2. **Colourblind-safe.** Every gem has a distinct silhouette — diamond a brilliant, sapphire an
   oval cabochon, emerald a step-cut rectangle, ruby a cushion, onyx a hexagon, gold a nugget —
   so colour is never the only way to identify one. Please preserve that.
3. **Legibility over fidelity.** Stats sit on top of oil paintings that vary from near-black to
   near-white. Anything carrying a number needs a ground that doesn't depend on what's behind it.
4. **The art already exists**: 45 card illustrations, 10 noble portraits, 6 cut-out gems with
   transparency, 3 deck backs. All original work for this project, Renaissance-painterly, each
   card tinted toward its gem colour and growing grander by tier.
5. **Touch and keyboard, not just mouse.** Anything on hover needs another way in.
6. It's an unofficial fan project, so **no Splendor logos, trademarks or official artwork**.

---

## Where it is now

Nobles and the gem pool across the top; three card rows in the middle with their decks on the
left; opponents in a right column; your purchased cards in a left column under a turn-guidance
card; your reserved cards stacked in the bottom-right corner; a slim strip along the bottom with
your prestige and tokens. The table is a dark wood surface.

**What I'm least happy with:** it reads as functional rather than inviting. The arrangement is
right but the surface, spacing and hierarchy feel flat, and nothing about it says "sit down and
play". That's mainly what I want your help with.
