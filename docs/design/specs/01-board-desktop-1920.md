# 01 · Board — desktop 1920×1080, your turn

Image: `images/01-board-desktop-1920.png` · State shown: your turn, a Tier III card selected, confirm panel open in the rail.

## Purpose
The reference layout. Everything smaller is derived from it. Gives the market the whole screen height and moves everything about *people* into one right-hand rail.

## Structure
Viewport 1920×1080, background `--surface-walnut` + wood grain. Padding 24px all round.

- **Baize** (left): x=24, y=24, **1428×1032**, radius 18, `--baize-edge`, 9px-inset dashed hairline `rgba(233,214,160,.26)` (the "stitching"). Inner padding 28. Three columns, space-between, 28px gap:
  1. **Bank**, 96px wide: label "bank", then six tokens (diameter **66px**) with name under each, gap ~18px. Gold is labelled "gold · reserve" and is not clickable as a take.
  2. **Market**, **1052px** wide: three tier rows, row gap **22px**. Each row = deck (195px wide + up to 9px stack offset) then four cards, card gap **16px**. Cards **195×273**.
  3. **Nobles**, 168px wide: label, then noble tiles 168×168 stacked, gap 14, plus a dashed "visited <name>" slot where a noble has been claimed.
- **Rail** (right): x=1476, width **420**, height 1032, flex column, gap 12:
  1. Header (44px): Leave · room code chip · "Round N" · chat button (unread badge) · menu button. All ≥44px targets.
  2. One **opponent** panel per opponent (parchment, spec 08).
  3. **Your seat** (leather, `flex:1`): prestige medallion + name + reserved stack, gems in hand, bonuses fan, then at the bottom the **action panel** (spec 08).

## Rules
- Tier order top→bottom is III, II, I (as in the printed game). Deck is on the left of its row.
- Card states per spec 06. On your turn: every affordable card = "do it now"; the selected card = "chosen"; unaffordable cards dim *only because something is buyable*.
- Gem pool tokens: takeable / empty / picked per spec 08; empty tokens are dashed, non-interactive, still show "0".
- The action panel is the only element with the candle glow in the rail on your turn; the opponent panel of whoever is acting gets it otherwise.

## Don't
Add any band above or below the baize. Put text smaller than 13px on walnut. Dim cards during an opponent's turn.

## Check
At exactly 1920×1080: no scroll; card width 195px; rail content fits with the action panel fully visible (it does in the mockup, with ~150px of empty space left in the seat above it).
