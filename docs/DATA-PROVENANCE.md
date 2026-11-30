# Where the card data came from, and why it can be trusted

`packages/engine/src/data/cards.ts` is generated, not hand-typed. This note records how it was
verified, because the obvious approach — copy a card list off GitHub — turns out to be unsafe.

## The problem

Five independent open-source transcriptions of the Splendor deck were compared. **Two of them
are wrong**, and neither is obviously wrong from reading it:

| Source | Cards | Prestige | Gem cost | Verdict |
|---|---|---|---|---|
| `Zo-ZerOs/splendor-ai` (`cards/cards.json`) | 90 | 140 | **585** | correct |
| `seal256/splendor` (`assets/cards.csv`) | 90 | 140 | **585** | correct |
| `bouk/splendimax` (`Splendor Cards.csv`) | 90 | 140 | **585** | correct |
| `boardgamers/splendor` (`packages/engine/src/data.ts`) | 90 | 140 | 583 | **corrupted** |
| `dineshprog/Splendor` (`js/cards-data.js`) | 90 | 140 | 569 | **corrupted** |

All five have the right card count and the right total prestige, so a shallow check passes on
every one of them. The errors only appear under structural analysis:

- `boardgamers/splendor` invents a tier-2 card with a `(4,2)` cost shape — a shape that does not
  exist in the game — and is one short on both `(3,3,2)` and `(4,2,1)`. Its header comment claims
  it was "cross-verified against bouk/splendimax and seal256/splendor (identical data)". It is
  not identical to either; 92 of its 90 card entries differ from them.
- `dineshprog/Splendor` drops the `(5,3)` shape entirely and carries ten `(5)` cards instead of
  five.
- Both also have corrupted **noble** requirements. `boardgamers` lists Anne of Brittany as
  diamond/emerald/ruby; she is diamond/sapphire/emerald.

The three correct sources agree **exactly** — card for card, zero differences — despite using
three different column conventions (`white/blue/green/red/black`, `r/g/b/w/k`, and
`Black/Blue/Green/Red/White`). That mutual agreement across independent encodings is what makes
them credible.

## The invariants

The real deck is perfectly colour-symmetric by design. These properties are now asserted in
`packages/engine/test/data.test.ts`, so a future typo in a single cost cannot pass CI:

- 90 cards split 40 / 30 / 20 across tiers 1 / 2 / 3.
- 18 cards per gem colour, split 8 / 6 / 4 by tier.
- 140 prestige total across the deck.
- **585 gems of total cost, which is exactly 117 per colour.**
- Exactly 18 distinct `(tier, prestige, cost-shape)` combinations, each appearing **exactly five
  times — once per colour**.
- Every colour owns an identical multiset of cards (full colour symmetry).
- 10 nobles, 3 prestige each: five `4+4` tiles and five `3+3+3` tiles, with 17 demand per colour,
  each colour appearing in exactly 2 pair-tiles and 3 triple-tiles.

The `(4,2)` card and the missing `(5,3)` both violate the "exactly five times" rule, which is how
the two bad datasets were caught.

## Noble names

Requirements come from the verified set above. The *names* were matched separately against
independent published noble lists. All five `3+3+3` tiles mapped onto the verified requirement
set with no conflict, which then forces the five `4+4` assignments by elimination:

| Noble | Requires |
|---|---|
| Machiavelli | 4 diamond, 4 sapphire |
| Suleiman the Magnificent | 4 sapphire, 4 emerald |
| Mary Stuart | 4 emerald, 4 ruby |
| Henry VIII | 4 ruby, 4 onyx |
| Isabella of Castile | 4 diamond, 4 onyx |
| Anne of Brittany | 3 diamond, 3 sapphire, 3 emerald |
| Catherine de' Medici | 3 sapphire, 3 emerald, 3 ruby |
| Francis I of France | 3 emerald, 3 ruby, 3 onyx |
| Charles V | 3 diamond, 3 ruby, 3 onyx |
| Elisabeth of Austria | 3 diamond, 3 sapphire, 3 onyx |

The `4+4` tiles form a clean 5-cycle (diamond–sapphire–emerald–ruby–onyx–diamond), which is a
further consistency check on the assignment.

## Rules sources

Edge cases were taken from the rulebook rather than from other implementations, and each is a
config flag in `GameConfig` with the official behaviour as its default:

| Rule | Behaviour |
|---|---|
| Tokens per gem | 4 / 5 / 7 for 2 / 3 / 4 players; always 5 gold |
| Nobles in play | players + 1 |
| Take two of one colour | requires at least 4 in that pile |
| Take three different, bank nearly empty | take as many colours as remain |
| Reserve with no gold left | allowed, you simply get no gold |
| Reserve from a deck | allowed, blind, off the top |
| Token limit | 10, enforced at the **end** of a turn |
| Reserved cards | **secret** — held in hand or face down |
| Two nobles at once | player chooses; at most one per turn; cannot be refused |
| Game end | 15 prestige triggers the rest of the round, so turns stay equal |
| Tie-break | fewest development cards purchased |

The "reserved cards are secret" rule is why the server must send each player a redacted view
rather than broadcasting one shared state.

## Regenerating

The dataset is stable and should not need regenerating. If it ever does, the check that matters
is `pnpm test` — `data.test.ts` will reject any table that breaks the invariants above.

---

*Costs, prestige values, bonus colours and noble requirements are functional game rules,
reproduced for interoperability. Splendor is a trademark of Space Cowboys / Asmodee; this project
is an unofficial fan implementation and is not affiliated with or endorsed by the publisher.*
