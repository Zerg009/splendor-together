# 07 · Visual language

Image: `images/07-visual-language.png` · Values are in `tokens.css`; reasoning is in `DESIGN.md`. This sheet shows them together.

## What the sheet defines
1. **Four surfaces** with one job each: walnut (room), baize (market), parchment (reading), leather (your seat). Swatch gradients and edge treatments are the `--surface-*` and `--*-edge` tokens.
2. **Palette**: Ink `#2a1b10` · Parchment `#f1e6cc` · Cream `#f3e7c9` · Cream 2 `#cdb68e` · Gilt `#f0cf75` (act/selection) · Candle `#f2b84b` (your turn) · Oxblood `#7e231b` (urgent) · Smoke `#d6c7a6` (waiting).
3. **Type**: Alegreya Black for numerals, ExtraBold for headings, Alegreya Sans for text, Alegreya Sans SC for labels only.
4. **Gems**: the six silhouettes with a sample pill each, hex per gem.
5. **Shape grammar**: round pill = price, square chip = noble requirement, card-shaped chip = owned bonus, poker chip = loose gem, dashed = none.
6. **Signalling ladder**: quiet → within reach → do it now → chosen → not now (and why).
7. **Turn tones**: waiting (smoke, still), your turn (candle, slow pulse), urgent (oxblood, ring pulse).

## Implementation notes
- Use the tokens; don't hard-code hexes in components.
- Colours that must be told apart also differ in lightness and shape (diamond/gold take ink text because their fills are light).
- Don't use emoji anywhere in the UI. Emotes are text on a wax-stamp background (spec 10).
- The sheet's "about 12:1" ink-on-parchment figure was corrected from an earlier 13:1 after measuring.
