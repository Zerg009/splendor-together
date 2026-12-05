# 06 · Development card: anatomy and states

Image: `images/06-card-anatomy-and-states.png`

## Geometry (all derived from card width `w`)
- Height `1.4·w`. Corner radius `max(4, .055·w)`.
- **Header band**: full width, height `.19·h`, opaque parchment gradient (`#faf4e6 → #ece0c4`), 1px bottom hairline `rgba(122,90,34,.65)`. Padding-x `pad+1`.
  - Prestige numeral, left: Alegreya 900, size `.8 × band`, ink. **Blank when 0.**
  - Bonus gem, right: colour cut-out, size `.74 × band`, 1px drop shadow.
- **Painting**: full bleed behind everything (`object-fit: cover`).
- **Cost pills**: stacked bottom-left, gap `max(2, .24·pill_h)`, left/bottom offset `pad = max(4, .05·w)`. Pill height `max(15, .135·w)` (phone: 16). Pill: solid gem fill, 1.5px parchment ring (1px if height <16), radius = full, padding `0 .34h 0 .2h`, mono gem silhouette `.64h`, number Alegreya Sans 800 `.66h`. White content, except ink on diamond and gold. Drop shadow `0 1px 3px rgba(0,0,0,.55)`; the diamond pill also gets a 1px inner ink hairline.
- **Rim**: inset 2px cream (`#efe2c2`) + 1px dark edge, so cards separate on the baize like card stock.
- **Seal slot**: bottom-right, kept free. Seal diameter `max(18, .19·w)`.

Why: the stats sit on paintings from near-black to near-white. The header band and the pills each carry their own opaque ground, so no number depends on the painting.

## States
| State | When | Treatment |
|---|---|---|
| Neutral | nothing to decide | plain; `--card-neutral` |
| Affordable, not your turn ("within reach") | opponent's turn | **hollow seal** (dark disc, gilt ring, gilt check). No glow, lift or dimming |
| Buyable now | your turn, legal | solid gold seal, `--card-buy`, `translateY(-3px)` |
| Selected | clicked/Enter | `--card-selected`, `translateY(-8px)`; action panel shows the same card |
| Can't afford, your turn | your turn **and** ≥1 other card is buyable | painting `filter: var(--dim-art)`; header and pills untouched; **"still need" tag** (dark box, gilt label, pills for what's missing *after gold*) bottom-right, shown when `w ≥ 120` and on focus/hover |
| Keyboard focus | Tab | `--card-focus` (ink then ivory ring), visible on any painting; same content as hover |
| Flipping in | row refill | back → edge-on → face, 420ms ease-out; gilt sheen sweeps in the last 120ms |

## Semantics
Each card is a `<button>` whose accessible name is built from its data: "Tier II card, 2 prestige, diamond bonus, costs ruby 5, onyx 3". Unaffordable = `aria-disabled="true"` but still focusable (so keyboard users can hear *why*). Selected = `aria-pressed="true"`.

## Sizes to test
97px (700px-tall viewport, pills bottom out at 15px = numerals ~10px), 127px (1366×768), 195px (1920×1080).
