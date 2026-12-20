# Your seat v2: implementation brief for Claude Code

Builds on `OPPONENT_ROW_V2.md` (reuse its `CardTile`, `GemCoin`, legend glyphs, tray style and details sheet). Presentation only: no engine, rules, server or message changes.

## Problem
The "Bonuses · cards you own" area stacks real card thumbnails per colour. It grows with every purchase, so with 3 opponents above it the seat overflows and the rail gets a scrollbar.

## Goal
A seat with a **fixed height** regardless of card count: one paper tile per colour for cards, one coin per colour in a dark tray for gems, a "=" row with the per-colour total. Detail moves into the same floating sheet the opponents use.

## Files
- `images/01-seat-spec.png`: three states (waiting, your turn with payment preview, late game at the gem limit), the details sheet, notes.
- `images/02-1920-your-turn.png`, `03-1366-your-turn.png`, `04-1366-late-game.png`: full boards with 3 opponents.
- `images/05-seat-zoom-2x.png`: close-up for pixel detail.
- `reference/seat2.py` (`seat_ledger`, `seat2_inner`, `seat2_box`, `seat_tile`, `seat_coin`, `reserved_slots`) holds every number; `opp2.py` and `lib.py` hold the shared tile, coin, tray and colour values. Read them for values; don't copy the inline-style HTML.

## Step 0: orient, change nothing
Find the seat component, the bonuses/fan component it uses, and how the purchase confirmation panel feeds "you pay". Report files, props and where cards per colour, prestige per colour and the selected card's payment come from. Then wait.

## Layout (top to bottom), sizes at k = 1 (rail 420); 1366 uses k = .84
Leather seat as today, padding 16, gap 12.

1. **Header**: prestige medallion 64 (unchanged) | name 22 + "you" tag, line "N cards · N noble(s)" | right: caption "reserved N / 3" and **3 slots, 40 px wide** (real cards, dashed when empty). Tap/click/Enter raises a reserved card full size as today.
2. Hairline divider.
3. **Cards row**: label "CARDS" + italic "keep · discount every buy", a "details" text button on the right. Then a 7-column grid: legend column 20 px (card glyph), then 6 equal columns. Columns 1 to 5: `CardTile` at 42 x 48. Column 6 (gold): italic "no gold cards".
4. **Gems row**: label "GEMS" + italic "spend", hand total "N / 10" on the right (gilt + "· at the limit" at 10). Then the same grid inside the dark tray (radius 24, padding 6): legend coin glyph, then `GemCoin` at 36 px for all 6 colours; zero = empty dashed socket.
5. **"=" row**: same grid, no background. Legend "=". Each colour shows cards + gems (Alegreya Sans 800, 16 px, cream; zero at 40% opacity). Gold shows "+N". Title / aria text: "cards + gems: what you can pay in each colour".

The column grid must be identical across rows 3 to 5 so every number sits in its colour's column.

## Payment preview (your turn, a card selected)
Driven by the same data as the confirmation panel's "you pay".
- Each coin being spent: lifted 3 px, ring `0 0 0 2px #f0cf75` plus a soft gilt glow, and a tag top-right: oxblood `#7e231b` pill, cream text "−N", gilt 1 px ring.
- The colour you will gain: "+1" gilt pill on its tile's top-right corner.
- Gold used as a substitute shows on the gold coin as "−1".
- Clears when the selection is cancelled or the buy completes (then animate counts as today).

## Details
"details" opens the opponent details sheet for yourself: per colour the tile + "N prestige", coin, "can pay"; header "13 prestige = 10 from cards + 3 from nobles"; the reserved footer reads "in your seat". It floats over the table (same placement, close and focus rules as the opponent sheet) and never changes the rail's height.

## Remove
- The per-colour stacked card thumbnails / fans and their inner scroll container.
- Any `overflow:auto` on the seat. If something still overflows after this change, report the measured heights instead of adding a scrollbar back.

## Measured target (headless Chromium, 4 players)
- Seat height: 261 px at 1366x768, 309 px at 1920x1080, constant from 0 to 23+ cards.
- Rail spare: 1366 waiting about 94 px, 1366 your turn 193 px (action panel docked in the table), 1920 your turn 150 px.
- The current app keeps the "your turn" panel in the rail. If it stays there at 1366, measure that case first and report it.

## Order of work
1. Step 0 report. Wait.
2. Build `SeatLedger` reusing `CardTile`/`GemCoin`; preview page with 0, 3, 9 and 18 cards in a colour, 0/7/10 gems, and the payment preview.
3. Swap it into the seat; remove the fan component usage.
4. Screenshots at 1920x1080 and 1366x768 with 4 players in waiting, your turn (card selected) and late game; confirm `document.documentElement.scrollHeight === innerHeight` and that the seat has no scrollbar.
5. Tablet 820x1180 and phone 390 wide: same ledger at k = 1; the phone may scroll the page as before.

## Acceptance
- No scrollbar in the seat or the rail at 1366x768 and 1920x1080 with 4 players, at any card count.
- Cards read as paper tiles, gems as coins in the tray, the same as in the opponent rows.
- During a buy, you can see which gems will be spent without reading the action panel.
