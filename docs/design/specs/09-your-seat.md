# 09 · Your seat: gems, purchased cards, reserved cards

Image: `images/09-your-seat.png` · Drawn at an end-game extreme on purpose: 32 cards, 18 of them sapphire, 3 reserved, hand at the 10-gem limit.

## Surface
Dark leather with a gilt-tooled inner line (`--leather-edge`), the only leather on the screen, so the player can always find themselves.

## Header
**Prestige medallion**: ring filled in gilt proportional to prestige/15, big numeral, "of 15". Name + "you" in caps. "N cards · N nobles". Reserved stack top-right.

## Gems in hand
Six tokens with count badges (42px in the 1920 rail, 35px at 1366, 51px in this enlarged sheet); empty colours are dashed. Counter **N / 10**: plain at <10, gilt pill "10 / 10 · at the limit" at 10, oxblood pill with warning icon "12 / 10 · return 2" over the limit (opens the discard dialog, spec 10).

## Purchased cards: the "fan"
- Grouped **by gem colour**, one column group each, in fixed gem order.
- Above each group: gem icon + **the bonus count** in large Alegreya Black (the number every price is compared against).
- Each purchased card is reduced to its **header strip**: prestige left, gem right, colour underline. Strips are 54×17px in the 1920 rail (scale with the rail: 45×14 at 1366; 67×21 in this enlarged sheet), gap `.12 × height`.
- Sorted highest prestige first, **7 per column**; more cards add a **new column to the right**, so every card stays visible. 18 sapphire = 3 columns. The group may extend under neighbouring groups' space; leave room (the mockup gives the sapphire group extra width).
- Strips are not interactive on desktop; tooltip/long-press can show the full card (optional, not drawn).

## Reserved cards (max 3)
Stacked with overlap (about −34px at 64px card width). Card width is 46px in the 1920 rail and 64px in this enlarged sheet. Hover, keyboard focus (Tab into the stack, arrow keys to move) or long-press raises a **full-size preview** (168px wide) near the stack. If a reserved card is affordable it gets the same "do it now" treatment as market cards, because buying from reserve is the same action. Empty slots are dashed outlines.
**Other players see**: tier-marked card backs only, never the face.

## Known issue
The preview popover in the mockup is placed above-left of the stack and covers the gems and part of the bonus headers. As a transient overlay that is acceptable, but position it so it doesn't hide the token row if there's room (e.g. open downward/leftward over the fans' empty space).
