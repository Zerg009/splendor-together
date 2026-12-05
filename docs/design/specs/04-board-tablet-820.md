# 04 · Board — tablet portrait 820×1180

Image: `images/04-board-tablet-820.png` · State: your turn (cards dimmed/sealed as on your turn).

## Layout (single column, nothing scrolls at this size)
Padding 16, gap 12, top to bottom:
1. Header row (rail header scaled to 0.9; ≥44px targets).
2. **Opponents**: a 2-column grid of compact opponent panels (scale 0.8). With 3 opponents use 3 columns or let the third wrap; unverified.
3. **Baize** (full width 788px): top strip = bank (tokens 44px, gap 14) on the left, nobles (84px tiles) on the right; below it the three tier rows. Cards **137×192**, card gap 12, row gap 12; decks 137px wide on the left of each row.
4. **Your seat** (leather): medallion, name, gems in hand (34px tokens) on one line; bonus fans (44px strips) and reserved stack (cards 40px wide) on the next line; the **action panel** sits in a **270px** column at the right of the seat, bottom-aligned.

## Notes
- Tablet is for portrait. Landscape tablets (≥1024 wide) should use the desktop layout, with the rail at 372px.
- Everything tappable is ≥44px; the 34px gem tokens in the seat are display-only (not controls).
- Hover-only information becomes tap (card → selected state shows "still need" in the action panel) and long-press (reserved card preview).
- Noble tiles are 84px wide: requirement chips still stack over the portrait at this size (see known gaps).

## Check
820×1180: no scroll; the action panel does not overlap the reserved-card slots (an earlier render had them overlapping at a 300px panel width; 270px fixes it).
