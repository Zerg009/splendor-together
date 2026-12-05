# Prompts for Claude Code

Paste one at a time, in order, from the repo root with this folder (`handoff/`) available (e.g. copied into `docs/design/`). After each, open the app at the stated viewport and compare with the image.

**0 · Orientation (once)**
> Read `docs/design/DESIGN.md` and `docs/design/tokens.css`. This is a visual redesign only: don't change game rules, server, networking or the animation engine. Summarise how the current UI is structured (components, styling approach, where card/market/rail layout lives), and tell me where each part in DESIGN.md's component table would go. Don't edit anything yet.

**1 · Tokens and fonts**
> Add `tokens.css` to the global styles and load Alegreya / Alegreya Sans / Alegreya Sans SC. Apply `--surface-walnut` to the page background only. Nothing else should change visually. Show me the diff.

**2 · Card** (`specs/06`, `images/06`)
> Rebuild the development card per `specs/06-card-anatomy-and-states.md`: header band, cost pills, seal, rim, and the six states. Derive every size from card width. Keep the existing props/data. Check it at 97, 127 and 195px wide on light and dark paintings. Make unaffordable cards dim only on my own turn and only when something else is buyable.

**3 · Deck, noble, gem pool** (`specs/08`)
> Rebuild deck, noble tile and gem pool per `specs/08`. Nobles need the bottom requirement strip with progress segments and the four states. Gem tokens need the picked, can't-add (with reason) and empty states. Use the gem silhouettes in `assets/gems` as placeholders behind a single import so I can swap in the real ones.

**4 · Desktop layout** (`specs/01`, `02`, `03`)
> Re-layout the board per specs 01–03: baize (bank | market | nobles) on the left, rail on the right. Compute card width from available space with the formula in DESIGN.md. At ≥1600px the action panel lives in the rail; below that it docks inside the bottom of the baize. Verify at exactly 1366×768 and 1920×1080 that nothing scrolls and card widths are 127px and 195px.

**5 · Tablet and phone** (`specs/04`, `05`)
> Add the tablet portrait (820) and phone (390) layouts per specs 04 and 05. On phone the bank moves into a pinned bottom dock while taking gems, decks become buttons in each tier header, and all targets are ≥44px.

**6 · Seat, opponents, panels** (`specs/08`, `09`)
> Build opponents, your seat (prestige medallion, gems, purchased fan in columns of 7, reserved stack with full-card preview on hover/focus/long-press), turn guidance and the action bar per specs 08 and 09. Guidance must be built only from legal actions; unavailable actions stay visible and say why.

**7 · Dialogs and drawer** (`specs/10`)
> Build the discard, noble-choice and game-over dialogs and the log/chat drawer per `specs/10`. The first two are blocking (no Esc dismissal) and need keyboard and focus handling.

**8 · Motion** (`specs/11`)
> Compare the existing animations with `specs/11`. List differences; change only what's materially different, keep the existing engine, and add the reduced-motion fallbacks.

**9 · Audit**
> Walk every spec's "Check" section. Report what passes and what doesn't, with screenshots at 1366×768, 1920×1080, 820×1180 and 390×844, including a 4-player game at 1366×768 (not verified in the design).
