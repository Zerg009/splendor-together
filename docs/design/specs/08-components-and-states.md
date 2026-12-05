# 08 · Components and states

Image: `images/08-components-and-states.png` (four columns: deck/noble/gem pool · turn guidance · action bar · opponents).

## Deck (one per tier)
Card back (the existing art) with a stack of 1–3 sheets behind it (offset `max(2, .018·w)` each) depending on how many cards remain (>12 → 3, 5–12 → 2, 1–4 → 1). In the card's blank cartouche: tier **pips** (1/2/3 dots), the **remaining count** (Alegreya Black, `.25·w`), "in deck". 
States: **normal** · **hover/focus** (gilt ring, lifts 3px, tooltip "Reserve blind · +1 gold") · **running low** (one sheet) · **empty** (dashed outline, "Tier I deck empty", not clickable). It's a `<button>`, name: "Tier II deck, 24 cards left. Reserve the top card blind". Proposed (not drawn): disabled for reserving when the player already has 3 reserved cards.

## Noble tile
Square, full portrait, prestige tab top-left (parchment square with "3"), requirements as **square-cornered chips** on a dark ground at the bottom (**bottom strip** when tile ≥104px, stacked column below that). Under each chip a row of small segments = **progress** (gilt = bonuses you own towards it, dim = still needed). 
States: **not yet** (segments show progress) · **you qualify** (gilt glow + "visits you" badge, at end of your turn) · **choose** (dashed gilt outline, pulsing, is a `<button>`; used when two qualify) · **focus** (ink+ivory ring) · **visited** (slot stays as a dashed outline with "visited <name>").

## Gem pool
Poker-chip tokens: coloured disc with a ring of alternating gem/parchment edge segments and the gem silhouette in the middle; stack depth (box-shadow layers, max 6) shows relative quantity; **count badge** bottom-right gives the exact number.
States: **takeable** · **picked** (lifts 7px, gilt ring, "×1"/"×2" badge top-left; up to three picks before the action commits) · **can't add** (parchment hairline ring + tooltip that says why, e.g. "Only 3 left. Taking two of one colour needs 4.") · **empty** (dashed, "0", disabled) · **gold** (not a take target; "only by reserving"). Focus ring ink+ivory.

## Opponents (parchment panel)
Left: **prestige** (Alegreya Black 36) + "prestige". Middle: wax-seal initial, name, "N cards · N nobles", "reserved" + tiny **tier-marked card backs** (identity secret), noble crowns. Right: **six ledger columns** (gem icon above; a **card-shaped chip** with the permanent bonus; a **round chip** with loose tokens; zeros are dashed outlines). Bottom: "Last turn: …" with gems.
States: **idle** · **their turn** (candle glow + "choosing · m:ss" pill) · **disconnected** (desaturated, "reconnecting · m:ss", seat kept).

## Turn guidance panel (parchment, banded)
Built only from legal actions. Tones: **waiting** (smoke band, hourglass) · **your turn** (candle band, flame; list of legal actions with their own icon; if buying isn't possible it is not listed and a hint says why/what is closest) · **action needed** (oxblood band, warning icon, ring pulse; discard-to-10 or choose-a-noble; one dark button that opens the dialog).

## Action bar (parchment panel with candle band)
Shows what will happen and lets the player confirm.
- **Taking gems**: picked tokens + dashed "+" slots, hint text, **Take N gems** (disabled until valid) and **Clear**.
- **Buying**: selected card, "Bonuses cover 6 of 8. Choose what pays the other 2:" with, per owed gem, a two-way switch (real gem pill ↔ gold pill) and a note ("your ruby" / "gold instead"). Buttons **Buy · Reserve · Cancel**.
- **Can't afford**: title "Can't afford this yet", "Still need ⬟1 after your gold", disabled primary reading "Can't afford yet", Reserve still available.
- **Reserve full**: Reserve disabled with label "Reserve full (3)".
- **No legal move**: explains why, single **Pass** button (offered only then).
Disabled actions stay visible and say why; never silently disappear. All buttons ≥44px.

## Buttons
Primary: gilt gradient (`#f8dd8e → #e0ae45 → #b98527`), ink text, 1px `#5c3f12` edge. Secondary: `#f6eedb`, ink, gilt hairline. Dark: `#3a2418`, cream. Ghost: transparent, ink-2. Disabled: `#e2d6bb`, text `#6e5b46`, `aria-disabled`.
