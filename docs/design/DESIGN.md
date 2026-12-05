# The Counting House — design brief for the Splendor fan clone

Read this first. Then `tokens.css`, then the spec for the part you are building (`specs/NN-*.md`), looking at the matching image in `images/` while you do.

## What this is, and what it is not

A **visual redesign** of an existing, working browser game (engine, server, animations, art pack are done). Change look and layout only: do not touch game rules, server code, networking, or the existing animation engine. If a spec needs a behaviour the app doesn't have, say so; don't invent it.

The mockups are static, inline-styled markup produced to communicate a look. **Do not copy their markup into the app.** Rebuild each part with the app's own components, using `tokens.css` and the numbers in the specs. Where an image and a spec disagree, the spec's numbers win, and tell the user about the disagreement.

Fan project: no Splendor logos, trademarks or official artwork.

## The idea

A merchant's table after dark. Every surface has one job:

| Surface | Used for | Token |
|---|---|---|
| Walnut table | the room around everything; never carries text under 13px | `--surface-walnut` |
| Green baize cloth | the shared market only: bank, decks, cards, nobles | `--surface-baize` + `--baize-edge` |
| Parchment | anything the player *reads*: opponents, guidance, action panel, dialogs, log | `--surface-parchment` |
| Dark leather | the player's own seat, and only theirs | `--surface-leather` |
| Gilt | only where the player can *act* right now | `--gilt-hi` |

Textures are subtle SVG noise (feTurbulence) at low opacity: wood grain 0.34 overlay on walnut, felt 0.16 overlay on baize, paper 0.18–0.25 multiply on parchment. They are decoration; if they cost performance, drop them and keep the gradients.

## Type

One family, three cuts, from Google Fonts: **Alegreya** (display: names, headings, big numerals, 500/700/800/900), **Alegreya Sans** (UI text, 400/500/700/800 + italic), **Alegreya Sans SC** (small-caps labels only, 500/700/800, letter-spacing .05–.12em, never for sentences). Use lining, tabular figures for every counter (`font-variant-numeric: lining-nums tabular-nums`). Sizes in use: prestige numerals 64/36/26; headings 28/19/17; body 15/14/13; labels 13/12/11.

## Shape grammar (so nothing relies on colour)

- Each gem has its own silhouette and it is always drawn: diamond = brilliant, sapphire = oval cabochon, emerald = step-cut rectangle, ruby = cushion, onyx = hexagon, gold = nugget. `assets/gems/*.svg` are **my stand-ins**; replace them with the project's real cut-out gems and keep the silhouette rule.
- **Round-ended pill = card price.** **Square-cornered chip = noble requirement.** **Square card-shaped chip = bonus you own** (opponent ledgers). **Poker-chip disc = loose gem.** **Dashed outline = none/empty.**
- Pills: solid gem fill, white silhouette + number (ink on diamond and gold), 1.5px parchment ring, small shadow. They never sit directly on the painting.

## How "you can do this" is signalled

A ladder, from quiet to loud. The ladder only escalates on the player's own turn.

1. **Quiet**: nothing to decide.
2. **Within reach** (not your turn): hollow dark seal with gilt check, bottom-right of the card. No glow, no lift, no dimming.
3. **Do it now** (your turn, legal move): solid gold seal, gilt 2px rim, warm glow, 3px lift.
4. **Chosen**: gilt + ink double rim, 8px lift, stronger glow; the action panel shows the same card.
5. **Not now, and why**: painting desaturated to ~8%, header and costs stay full strength, "still need …" tag (after counting gold). **Only on your own turn, and only when something else is actually buyable.** Dimming every card during an opponent's turn is explicitly wrong (it taught the player nothing).

Turn tones (guidance panel): **smoke** = waiting, **candle** = your turn (slow glow, 2.4s), **oxblood** = urgent (must discard / must choose a noble; ring pulse 1.6s).

## Contrast (measured, WCAG)

Ink on parchment 12.3:1 · ink-2 on parchment 6.7:1 · cream on walnut 13.4:1 · cream-2 on walnut 8.4:1 (5.0:1 on baize) · gilt-hi on walnut 10.9:1 · white on sapphire 8.5, emerald 6.5, ruby 7.8, onyx 15.0 · ink on diamond fill 14.4 · ink on gold fill 7.0 · cream on oxblood 8.3. All ≥ 4.5:1. Keep it that way if you adjust anything.

## Layout budget (the firm constraint)

One screen, no scrolling at ≥ 768px tall (phones may scroll). Cards are sized from what is left, so every band added above or below shrinks them.

Card width = `min( (market_width − 4·gap − 10) / 5 , (market_height − 2·row_gap) / (3 × 1.4) )`. Measured outcomes: **195px at 1920×1080**, **127px at 1366×768** (width-limited; ~138px of vertical slack on the baize, which the your-turn dock uses). Do not add full-width bands above or below the baize.

Desktop uses a **two-zone layout**: the baize (market) on the left, a fixed **rail** on the right (420px at ≥1600 wide, 372px below) holding header, opponents, your seat, and, at ≥1600 wide, the action panel. Below 1600 wide, the action panel becomes a **dock inside the bottom of the baize** because it does not fit in the rail (verified by render).

## Component inventory → spec

| Part | Spec |
|---|---|
| Board at 1920×1080 | `specs/01` |
| Board at 1366×768, waiting | `specs/02` |
| Board at 1366×768, your turn (dock) | `specs/03` |
| Tablet portrait 820×1180 | `specs/04` |
| Phone 390 (scrolls, dock pinned) | `specs/05` |
| Development card anatomy and six states | `specs/06` |
| Palette, surfaces, type, signalling | `specs/07` |
| Deck, noble, gem pool, opponents, turn guidance, action bar | `specs/08` |
| Your seat: gems, purchased fan, reserved | `specs/09` |
| Discard, noble choice, game over, log/chat drawer | `specs/10` |
| Motion sequence | `specs/11` |

## Known gaps and honest caveats

- **Art in the images is cropped from a screenshot**, so it is soft. The real 45 card paintings, 10 portraits, 6 gems and 3 backs are the source of truth. Gem SVGs here are stand-ins.
- **Not designed:** lobby (room code, ready-up, host start), reconnect screen beyond the opponent "reconnecting" state, empty/loading states, spectator view.
- **4 players at 768px tall is unverified.** Three opponent panels in the rail leave the seat very little room. Expect to need a compact opponent variant (drop the "last turn" line, then the reserved row). Test before accepting.
- **Noble tiles below ~104px wide** (tablet 84px, phone 80px) still stack requirement chips over the portrait and hide part of the face. Above 104px the chips sit in a bottom strip. If this bothers you at small sizes, move the requirements below the tile.
- **Motion timings in `specs/11` are proposals**, not measurements of the existing animation engine. Compare with what exists before changing anything.
- Hover-only things (still-need tag, reserved-card preview, deck "reserve blind" tooltip) must also work on keyboard focus and long-press; the specs say how, but none of it is prototyped.
- The 1366 board was checked in a headless Chromium only. No other browser or real device was tried.

## Order of work for Claude Code

1. `tokens.css` into the app; fonts loading. Nothing visible changes yet.
2. Card (`06`) incl. pills and seals: everything depends on it.
3. Deck, noble, gem pool (`08`).
4. Board layout (`01`→`02`/`03`), then tablet and phone (`04`, `05`).
5. Opponents, your seat, action panel/dock (`08`, `09`).
6. Dialogs and drawer (`10`).
7. Motion pass (`11`), last, with reduced-motion fallback.

After each step compare against the matching image at the exact viewport size and verify the no-scroll rule at 1366×768 and 1920×1080.
