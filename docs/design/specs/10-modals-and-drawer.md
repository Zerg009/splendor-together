# 10 · Modals and side drawer

Image: `images/10-modals-and-drawer.png` (three dialogs on the left, a note column, the drawer on the right at 400px).

## Dialog shell
Parchment card on a darkened board (`rgba(12,6,3,.55)` scrim), radius 14, gilt 2px outer ring, inner parchment bevel (6px + 1px), paper grain. `role="dialog" aria-modal="true"`; focus is trapped, initial focus on the primary control, Esc does **not** dismiss the two blocking dialogs (they are required game actions).
Header band: **oxblood** with warning icon for the two blocking dialogs ("urgent" tone); gilt rule for game over.

## Discard down to 10 (blocking)
Title "You hold 12 — the limit is 10". Subtitle explains it can't be skipped. A 3×2 grid, one cell per colour: the **chip showing how many you keep**, and a **− / count / +** stepper for how many go back (44px buttons; − disabled at 0, + disabled at what you hold). Cells with a return get an oxblood tint. Footer: "Returning ⬟1 ⬢1 · keeping 10" and **Return N gems**, disabled until exactly the right number is chosen. Steppers (not drag) so it works by touch and keyboard.

## Choose a noble (blocking, only when two qualify)
Title "Two nobles want to visit". `role="radiogroup"` of big noble tiles (176px) with name and "+3 prestige"; selected = gilt double ring + lift. Arrow keys move, Enter confirms. Primary: "Welcome <name>".

## Game over
Gilt top rule, laurel mark, "<Name> wins", one line saying how it ended ("Bob reached 15 in round 17; everyone played out the round"). Standings table: rank, player (wax seal + name), prestige, cards, nobles; winner row gilt-highlighted, with a one-line **tiebreak note** when relevant ("Tied on 15. Fewer cards bought wins."). Buttons: **Play again** (primary), **Back to lobby**, **Review the log**.

## Side drawer: log + chat (400px, parchment, slides from the right edge)
Header "Log & chat" + close. **Log** on top: dividers per round, rows = wax-seal initial + sentence + small gem icons + relative time; noble visits are gilt-highlighted rows. **Chat** below, newest at the bottom: other players' bubbles left (white), yours right (dark leather). **Emotes** are wax-stamp buttons with words (e.g. "Well played", "Ouch!"), not emoji. Input + Send (≥44px). A new chat line shows as an unread **count badge on the rail's chat button**; nothing pops over the board. On phone the drawer is full-width.

## Notes
The mockup shows log and chat stacked in one drawer rather than tabs; if height is tight, tabs are an acceptable fallback (not drawn). The laurel icon is a rough stand-in.
