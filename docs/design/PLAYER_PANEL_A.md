# Player panel, variant A "Two ledgers": implementation brief for Claude Code

## Goal
Replace the existing opponent/player panel so cards (permanent discounts) and gems (spendable tokens) are unmistakably different things. Today they share one column grid, the same colours and the same style of number. Presentation only: do not touch game rules, engine, server or networking.

## Read first
- `images/variant-A-states.png`: early game, late game (10 gems, 14 cards), compact size. This is the target look.
- `images/collapsed-rows.png`: one-line row for idle opponents on short screens.
- `reference/panel.py`: generator with every number below (functions `head`, `ctile`, `var_a`, `collapsed`). Read it for exact values. `reference/PlayerPanel.dc.html` is static inline-styled markup of the same thing. Both are references to read, not code to copy. Rebuild with the project's own components and CSS.
- `handoff/tokens.css` and `DESIGN.md` from the earlier bundle for colours, fonts, shadows. Gem SVGs are in `handoff/assets/gems/`.

## Step 0: orient, change nothing
Find the current player panel component(s) (opponents, and your own seat if it is a separate one), the data they receive, and the framework used. Report: file paths, props, how gems and card bonuses are currently drawn, and where the panel is placed in the rail. Then wait for my go-ahead.

## Structure (top to bottom)
1. **Header row**: prestige numeral + caption "prestige" | wax-seal initial + name, below it "N card(s) · N noble(s)" | right: caption "reserved" and the reserved cards as small deck backs showing the tier only (or "none"). Never reveal a reserved card's face to other players.
2. **Cards ledger** (on the parchment surface): label row `CARDS` + italic "permanent discount". Below, a 6-column grid. Columns 1 to 5 hold one paper tile each for diamond, sapphire, emerald, ruby, onyx. Column 6 stays empty so columns line up with the gem chips below.
3. **Gems tray** (dark recessed surface): label row `GEMS` + italic "spend now", and on the right "N / 10". Below, the same 6-column grid with one poker-chip per colour: diamond, sapphire, emerald, ruby, onyx, gold.
4. **Footer**: hairline, then italic "Last turn: ..." with small gem icons for gems taken.

The grid alignment is the point: the sapphire tile sits directly above the sapphire chip. There is no separate row of gem icons any more.

## Card tile (the "paper" half)
- Width `w` (46 at full size), height `round(1.36 * w)`, radius 4.
- Face: vertical gradient `#fbf4e3` to `#efe2c2`. Ring `0 0 0 1px rgba(42,27,16,.5)`, drop `0 2px 3px rgba(0,0,0,.35)`.
- Top band: height `.36h`, bottom border `max(3, .07w)` in the gem colour (diamond uses `#a99f90`), the full-colour gem icon centred at `.74` of band height.
- Number: Alegreya 900, `.34h`, ink `#2a1b10`, lining numerals, centred in the rest of the tile. The number is the colour bonus (count of cards of that colour).
- Pile hint, extra shadows placed before the others: 2 or more cards `3px -3px 0 -1px #e4d6b2`; 4 or more also `6px -6px 0 -2px #d3c29a`. Never more than two layers; the numeral carries the real count (can reach 18+).
- Zero: dashed 1.5px `rgba(90,68,48,.42)` outline, same size, faint grey gem at `.4w`, opacity .28. No number.
- Not interactive. `role="img"`, `aria-label="N sapphire cards, discount N"` or `"no sapphire cards"`.

## Gem chip (the "jewel" half)
- Use the existing token/poker-chip look at diameter 36 (full) or 26 (compact): dashed rim, coloured face with the gem silhouette inside, stacked-edge shadow up to 6 layers, count badge bottom-right (min 16px, cream `#e8dcc0` with ink text, gilt-dark ring).
- Zero: dashed circle, faint grey gem, badge "0".
- `role="img"`, `aria-label="sapphire: N in hand"`.

## Gems tray surface
- Background `linear-gradient(180deg,#24120b,#341c10)`, radius 12, padding `8px 10px 12px`, gap 8.
- Shadows: `inset 0 4px 10px rgba(0,0,0,.75), inset 0 0 0 1px rgba(0,0,0,.6), 0 0 0 1px rgba(122,90,34,.75), 0 1px 0 rgba(255,240,200,.35)`.
- Hand total: "N / 10" Alegreya Sans 800, cream. At 10 it turns gilt `#f0cf75` and appends " · at the limit".

## Panel shell
- Width 420 in the rail at 1920, 372 compact. Padding `12px 14px`, radius 10, gap 10. Parchment gradient `#f5ecd6` to `#ecdcb8`, paper grain, ring `0 0 0 1px rgba(122,90,34,.6)`, inner `inset 0 0 0 3px rgba(255,250,236,.45)`, drop shadow as the current opponent panel.
- Active turn: the existing candle glow ring. Offline: `saturate(.35)`, opacity .82, plus the "reconnecting" status chip. Keep these exactly as they are today.

## Sizes
| Size | Where | Panel width | Tile | Chip | Height |
|---|---|---|---|---|---|
| Full (k=1) | your seat, tablet, phone, 2-player rail | 420 | 46x63 | 36 | about 285 |
| Compact (k=.72) | rail with 2 opponents at 1366x768 | 372 | 33x45 | 26 | about 218 |
| Collapsed row | idle opponents in a 4-player game on short screens | 372 | none | none | 52 |

Scale everything by k, but never let text go below 10.5px (labels) or 11px (italic sub-labels). Choose size from available rail height, not only from viewport width.

## Collapsed row (4 players, 768px tall)
One parchment row: prestige numeral (Alegreya 900, 30px) | wax seal 24 + name | a small paper card glyph with the card count | a small dark round tray glyph with the gem count | reserved backs. Tap or Enter expands that opponent to the compact panel; the player whose turn it is always shows expanded.

## Your own seat
Same structure on the dark leather seat. The paper tiles stay paper, the gems tray is the recessed dark well. Keep the existing reserved-cards stack and the 10-gem limit pill from `specs/09`. Do this after the opponent panel is approved. Ask before changing the seat layout.

## Data needed (check these already exist)
Per player: name, prestige, number of cards, noble count, per-colour card count, per-colour gem count including gold, reserved card tiers (own seat: full cards), last-action text with gems taken. If per-colour card count is derived today, reuse that.

## Don't
- No hover-only information. Everything is visible or reachable by tap and keyboard.
- Don't colour-code alone: the gem silhouette stays inside every tile and chip.
- Don't change engine, server or message formats.
- Don't introduce new fonts, colours or shadows beyond tokens.css.

## Order of work
1. Step 0 orientation report. Wait.
2. Build `CardTile` and `GemChip` in isolation (a small preview page with 0, 1, 2, 4, 18 cards and 0, 1, 10 gems). Screenshot and compare with the image.
3. Build the panel at full size, then the k scale for compact, then the collapsed row.
4. Swap it into the rail and tablet/phone layouts. Check the no-scroll rule at 1920x1080 and 1366x768.
5. Screenshots at 1920x1080, 1366x768, 820x1180, 390 wide: with 0 cards, 18 cards, 10 gems, offline, active.

## Acceptance
- At a glance, cards read as paper and gems as chips even at compact size.
- Each colour's tile is directly above its chip.
- Numbers are legible: ink on paper tiles, cream on the dark tray.
- No scrolling at 1366x768 with 2 opponents plus your seat. If it does not fit, say so with the measured numbers before changing anything else.
- Reduced-motion and keyboard behaviour unchanged.
