# 05 · Board — phone 390 wide (scrolls)

Image: `images/05-board-phone-390.png` (1440px tall = the whole scroll; the dashed line marks the 844px first-screen fold).

## Structure
1. **Top bar** (sticky, dark): opponent chips (wax-seal initial, name, prestige; each a ≥44px button. **Proposed, not drawn:** tapping one opens that opponent's full detail as a sheet), chat button with unread badge, menu button.
2. **Baize** (inset 12px): nobles row (80px tiles, 4 slots) → three tier sections. Each section: pips + "tier III/II/I" label, a **deck button** ("29 in deck · reserve blind", ≥44px tall, tiny card back at its left), then **four cards 79×111**, gap 8. (Decks leave the row on phones to buy back width.)
3. **Your seat** (leather): medallion, gems in hand (40px tokens), bonus fans (56px strips), reserved cards (70px, tap to view).
4. **Action dock**: pinned to the bottom of the viewport, 196px tall, rounded top corners, candle band, bank tokens (42px) with ×N picked badges, primary + secondary buttons. Content scrolls under it; the baize/seat have 210px bottom padding so nothing hides behind it.

## Behaviour
- The bank lives **in the dock** while taking gems (it is the control), not in the market.
- Selecting a card swaps the dock to the card action panel (spec 08).
- Pills on cards are 16px tall here (the minimum readable). Don't go lower.
- Anything hover-only on desktop has a tap equivalent; there is no hover on phones.

## Check
390px wide, no horizontal scroll; dock never covers the last card row when scrolled to the end; all targets ≥44px.
Known: noble tiles (80px) stack chips over the portrait; empty-pile token in the dock shows a tiny "0" badge that is hard to read.
