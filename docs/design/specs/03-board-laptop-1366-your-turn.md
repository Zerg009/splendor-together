# 03 · Board — laptop 1366×768, your turn (confirm panel docks)

Image: `images/03-board-laptop-1366-your-turn.png`

## Why this board exists
The first version put the action panel in the rail, as at 1920. A render showed it **overflowing the bottom of the screen** at 1366×768 (its footer line was clipped), which breaks the no-scroll rule. The fix: below 1600px wide, on your turn, the panel becomes a **dock inside the bottom of the baize**, using the ~138px of slack from spec 02. Cards stay 127px wide.

## Dock
- Position: inside the baize, `left/right: 18px` (the inner padding), `bottom: 18px`, **height 94px**, full market width.
- The three columns above it get `padding-bottom = 18 + 94 + 12`, so rows, bank and nobles re-centre in the remaining space with no overlap.
- Parchment surface with candle glow (`animation: candle 2.4s`), radius 12.
- Left tab, ~70px wide, candle gradient, flame icon + "your turn" stacked.
- Body, left to right: the selected card at ~52px wide, then **title** ("Buy this Tier III card"), **consequence** line ("+3 prestige (8 → 11) · onyx bonus 2 → 3"), **payment** row ("you pay" + pills; gold used for a missing gem is shown as its own pill group with "for emerald"), and the "or: take 3 gems / reserve" hint.
- Right: **Buy** (primary gilt, check icon), **Reserve** (secondary, "+1 gold" note), **Cancel** (ghost). ≥44px tall.
- The rail then holds only header, opponents and seat, and has spare room.

## Behaviour
Same content and logic as the rail panel (spec 08, action bar): unavailable actions stay visible and explain themselves ("Can't afford this yet", "Reserve full (3)"). Choosing a payment alternative (real gem vs gold) uses the two-way switch from spec 08, which makes the dock taller; allow the dock to grow upward and shrink the card rows only if it must, and never let it push anything off screen.

## Check
1366×768: no scroll, dock fully visible, card width still 127px. At ≥1600px wide keep the panel in the rail (spec 01).
