# Opponent row v2: implementation brief for Claude Code

Supersedes `PLAYER_PANEL_A.md` (variant A was too tall: 3 opponents caused a scrollbar).

## Goal
Keep the previous compact one-row opponent panel in the right rail, above "your seat". Change only how the two kinds of numbers look, so cards and gems can't be confused. Move detail into a sheet that opens from the row. Presentation only: no changes to engine, rules, server or message formats.

- **Cards owned (permanent discount) = paper tile**: cream, ink number, small gem on top, gem-coloured bottom edge.
- **Gems in hand (spendable) = coin inside a dark tray**: coloured disc, white number (ink on diamond and gold).

## Files in this bundle
- `images/01-spec.png`: before/after, all states, the details sheet, interaction rules.
- `images/02-1366-4p-details-open.png`, `03-1366-4p-your-turn.png`, `04-1920-4p-details-open.png`: full boards with 3 opponents, measured with no scroll.
- `images/05-rows-zoom-2x.png`, `06-sheet-zoom-2x.png`: close-ups at 2x for pixel detail.
- `reference/opp2.py`: the generator. Functions `tile`, `coin`, `card_glyph`, `coin_glyph`, `ledger`, `opp2` (row) and `sheet` hold every number. Read it for values; don't copy its inline-style HTML. Build with the project's own components and CSS.
- Tokens (colours, fonts, shadows, `candle` keyframes) are in `handoff/tokens.css` from the earlier bundle; gem SVGs in `handoff/assets/gems/`.

## Step 0: orient and undo, change nothing else
1. Find the opponent panel component, its props and where the rail lays it out.
2. If variant A changes from `PLAYER_PANEL_A.md` are in the code, list them and propose how to revert them (git) back to the previous compact panel. Don't revert until I confirm.
3. Report: files, framework, how per-colour card counts and gem counts reach the panel, and whether per-colour prestige from cards is available (the sheet needs it; if it isn't, say how you'd derive it from the player's purchased cards).
Then wait.

## Row layout (one row, left to right)
All sizes below are at `k = 1` (rail 420 px, 1920 wide). At 1366 the rail is 372 and `k = .84`. Multiply by k and round; text never goes below 10 px.

| Part | Spec |
|---|---|
| Shell | The whole row is one `<button aria-expanded>`. Parchment panel as before, radius 10, padding `8px 10px 8px 8px`, gap 9, `display:flex; align-items:center`. |
| Prestige | Alegreya 900 30px numeral, caption "prestige" small caps 10px below, column min-width 34. |
| Identity | Line 1: wax-seal initial 22 + name Alegreya 700 17px (ellipsis) + a chevron-left icon 14 pushed right (it opens to the left). Line 2: reserved deck backs (11 px wide, tier pips only) and one small gilt square per noble. |
| Ledger | Grid with 7 columns: a 13 px legend column, then 6 colour columns of 33 px (diamond, sapphire, emerald, ruby, onyx, gold). Row 1 = card tiles, row 2 = the tray with coins, 3 px apart. |

Measured heights: 70 px at 1366, 81 px at 1920.

### Card tile (row 1)
- 27 x 32, radius 3, face `linear-gradient(180deg,#fffaf0,#efe2c2)`, ring `0 0 0 1px rgba(42,27,16,.55)`, drop `0 1px 2px rgba(0,0,0,.35)`.
- Bottom border `max(3, .12h)` in the gem fill (diamond uses `#a99f90`).
- Content stacked and centred: full-colour gem icon at `.34h`, then the count in Alegreya 900 at `.52h`, ink `#2a1b10`.
- Zero: dashed 1px `rgba(90,68,48,.45)` outline, faint grey gem at `.3h` (opacity .25), no number.
- Gold column: empty cell (there are no gold cards).

### Gem coin (row 2)
- Tray across all 7 columns: radius 14, padding 3, background `linear-gradient(180deg,#1f0f08,#341c10)`, shadow `inset 0 2px 5px rgba(0,0,0,.8), inset 0 0 0 1px rgba(0,0,0,.6), 0 0 0 1px rgba(122,90,34,.7), 0 1px 0 rgba(255,240,200,.4)`.
- Coin 24 px: `radial-gradient(circle at 35% 30%, LIGHT, FILL 70%)`, rim `0 0 0 1.5px rgba(245,236,214,.85), 0 0 0 2.5px DARK`, number Alegreya Sans 800 at `.62d`. White text except diamond and gold (ink). LIGHT/FILL/DARK per gem are in `opp2.py` imports (`lib.py` values, also in tokens.css).
- Zero: empty dashed socket `1px dashed rgba(243,231,201,.28)`.

### Legend glyphs (column 0)
- Above: a tiny paper card (13 px tall) with a gilt bottom edge. Below, inside the tray: a 10 px gold coin. Both `aria-hidden`; they repeat the legend visually.

### Colourblind note
Coins carry no silhouette. Each sits directly under its tile, and the tile shows the gem shape. Keep the column alignment exact; that is what makes this safe.

### States
- Idle: as above.
- Their turn: existing candle glow ring and animation; line 2 becomes the dark chip "choosing · 0:24".
- Away: `saturate(.35)`, opacity .82, chip "away · 1:40".
- Open: ring `0 0 0 2px #f0cf75, 0 0 0 4px rgba(26,18,12,.9)`, chevron darker. `aria-expanded="true"`.
- Hover/focus: the project's existing focus ring; cursor pointer.

### Accessibility
- Row label: "Carlo, 11 prestige, 14 cards, 10 gems. Show details".
- Ledger `role="img"` with a label listing each colour: "Carlo owns 14 cards: 3 diamond, 4 sapphire... Holds 10 gems: 2 diamond...".

## Details sheet
Width 400 at k=1 (336 at 1366). Parchment, radius 12, padding `14px 16px`, gap 12, gilt outer ring and a deep drop shadow (`0 18px 40px rgba(0,0,0,.65)`). A 16 px rotated-square notch on its right edge points at the row.

Content:
1. Header: wax seal 30, name Alegreya 800 20px, line "11 prestige = 8 from cards + 3 from nobles", close button (min 36 px, icon X).
2. Table, 4 columns: gem icon 20 | **cards · keep** (tile 26x32 + "N prestige" if > 0) | **gems · spend** (coin 24 in its own little tray) | **can pay** (cards + gems, Alegreya 900 22px). Gold row: "no gold cards", gold coin, "+N wild". Column headings in small caps with the card and coin glyphs next to them, so the sheet teaches the row's legend.
3. Footer row: "reserved · hidden" with tier backs (22 px wide, "tier III" under each; never show faces) and "nobles" count with prestige.
4. "Last turn: ..." italic line with gem icons.

## Interaction
- **Click or tap** the row toggles the sheet. Close button, Esc, or a click outside closes it. Only one sheet open at a time.
- **Hover** (only when `matchMedia('(hover:hover) and (pointer:fine)')`): open as a peek after 350 ms; close 150 ms after the pointer leaves both row and sheet. Clicking while peeking pins it. Don't make anything hover-only.
- **Keyboard**: Enter/Space opens and moves focus to the close button; Tab stays inside while open; Esc closes and returns focus to the row.
- **Auto-close** when the local player starts an action on the market (selects a card, gem or deck) and when that opponent's turn ends.
- **Placement**: absolutely positioned overlay (portal at the board root, z-index above the table), right edge 14 px left of the rail, top aligned with the row's top. If it would go past the bottom of the viewport, shift it up to fit. It must never change the rail's layout.
- **Phone (< 600 px)**: the same content as a bottom sheet with a drag handle and a dimmed backdrop.
- **Motion**: fade + 8 px slide from the right, 160 ms ease-out; none under `prefers-reduced-motion`.

## Layout budget (measured, headless Chromium)
1366x768, 4 players: rail header 44, three rows 70 + gaps 8 = 226, your seat 454 high and needs 328 while waiting / 231 on your turn with the action panel docked in the table. About 100 px is left for your purchased-card columns to grow. I tightened the rail gap to 8 px and the seat's inner gap to 10 px (`k * 12`) to get this.
If the real app needs more than this, report the measured numbers before changing other components.

## Your own seat
Don't change it in this task. It already shows cards as strips and gems as large chips.

## Order of work
1. Step 0 report (and proposed revert of variant A). Wait for me.
2. Build `CardTile`, `GemCoin`, `Ledger` in a preview page: 0, 1, 4, 18 cards; 0, 1, 3 gems; every colour. Screenshot next to `05-rows-zoom-2x.png`.
3. Swap the opponent row into the rail. Screenshot 1366x768 and 1920x1080 with 2, 3 and 4 players; confirm `document.documentElement.scrollHeight === innerHeight` in each.
4. Build the sheet and its open/close logic. Test click, tap (touch emulation), hover peek, keyboard, Esc, auto-close.
5. Phone bottom sheet.
6. Final screenshots at 1920x1080, 1366x768, 820x1180 and 390 wide.

## Acceptance
- A new player can tell, without reading, that the top row is cards and the bottom row is gems.
- No scrollbar at 1366x768 with 4 players, in both waiting and your-turn states.
- The sheet opens and closes by mouse, touch and keyboard, and never shifts the layout.
- Reserved cards stay hidden from other players everywhere.
