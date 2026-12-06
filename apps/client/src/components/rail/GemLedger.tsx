import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, type Card, type GemColor, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { GemImage } from "../GemIcon.js";
import { GemChip } from "./GemChip.js";

/** `fz` from the brief's own `reference/panel.py`: scale by `k`, but never below `lo`. */
function fz(px: number, k: number, lo: number): number {
  return Math.max(lo, Math.round(px * k));
}

/**
 * How much of the cards ledger's own width is given to the gems tray's horizontal padding -
 * both grids need this same inset or their columns drift apart. See `CardsLedger`'s own comment.
 */
function trayInset(k: number): number {
  return fz(10, k, 8);
}

/**
 * One owned card's own bar - `reference/PlayerPanel.dc.html`'s exact `band()` markup (variant
 * C's "cards · discount · prestige on each" column, which a user pointed at by reference image
 * as the exact look to copy, overriding variant A's own taller `CardTile`/`ctile()` this ledger
 * started with - a card that tall, once seen live, read as too big next to the gem chips below).
 * A wide, short pill rather than a portrait card: this card's own prestige on the left (blank
 * for a 0-point card, never a written "0" - the shape grammar's own zero rule), the bonus gem's
 * photograph on the right, a bottom edge in the gem's colour.
 */
function CardBand({ theme, color, points, k }: { readonly theme: ThemePack; readonly color: GemColor; readonly points: number; readonly k: number }) {
  const width = Math.round(50 * Math.max(k, 0.88));
  const height = Math.max(14, Math.round(15 * k));
  const edge = color === "diamond" ? "#a99f90" : theme.gems[color].fill;
  return (
    <span
      className="flex items-center justify-between"
      style={{
        width,
        height,
        padding: "0 4px",
        boxSizing: "border-box",
        borderRadius: 3,
        background: "linear-gradient(180deg,#faf3e4,#e9dcbd)",
        borderBottom: `3px solid ${edge}`,
        boxShadow: "0 1px 2px rgba(0,0,0,.45)",
      }}
    >
      <span className="ch-numeral" style={{ fontSize: 12, color: "#2a1b10" }}>
        {points > 0 ? points : ""}
      </span>
      <GemImage theme={theme} color={color} size={11} />
    </span>
  );
}

/** The zero state: same width/height formula as `CardBand`, a dashed outline, no content - the
 *  shape grammar's own zero rule applied to a bar instead of a tile. */
function EmptyCardBand({ k }: { readonly k: number }) {
  const width = Math.round(50 * Math.max(k, 0.88));
  const height = Math.max(14, Math.round(15 * k));
  return (
    <span
      aria-hidden="true"
      className="block"
      style={{ width, height, borderRadius: 3, border: "1px dashed rgba(90,68,48,.4)", boxSizing: "border-box" }}
    />
  );
}

/**
 * One colour's owned-card column: an icon + the count, then that colour's own cards stacked as
 * `CardBand`s, highest prestige first - exactly the reference's own `band()`/var_c markup, not a
 * guess at it. Needs each card's *own* point value, not just the colour's total count
 * (`player.bonuses[c]`), so this reads `player.purchased` (never redacted - a purchased card is
 * public the moment it's bought) and looks each one up, the same way `bonusColumns.ts`'s
 * `groupByBonus` already does for the owned-card strips on your own seat.
 */
function CardColumn({ theme, color, cards, k }: { readonly theme: ThemePack; readonly color: GemColor; readonly cards: readonly Card[]; readonly k: number }) {
  const sorted = [...cards].sort((a, b) => b.points - a.points);
  return (
    <div role="group" aria-label={`${cards.length} ${color} cards`} className="flex flex-col items-start" style={{ gap: fz(6, k, 4) }}>
      <span className="flex items-center" style={{ gap: fz(4, k, 3) }}>
        <GemImage theme={theme} color={color} size={fz(18, k, 14)} />
        <span className="ch-numeral" style={{ fontSize: fz(22, k, 16), color: cards.length > 0 ? "#2a1b10" : "rgba(90,68,48,.45)" }}>
          {cards.length}
        </span>
      </span>
      <span className="flex flex-col" style={{ gap: 2 }}>
        {sorted.length === 0 ? <EmptyCardBand k={k} /> : sorted.map((c, i) => <CardBand key={i} theme={theme} color={color} points={c.points} k={k} />)}
      </span>
    </div>
  );
}

/**
 * PLAYER_PANEL_A.md's "cards ledger": a 6-column grid (5 gem colours, then an empty cell) so
 * this row's columns line up with `GemsTray`'s own 6 columns below - "the sapphire tile sits
 * directly above the sapphire chip" is the entire point of the two-ledger split, replacing the
 * old `ColorCount`, which drew bonus cards and loose gems as the same flat-colour-fill shape.
 *
 * `trayInset(k)` padding on both sides matters: `GemsTray` insets its own grid by that same
 * amount for its dark surface's padding, so without matching it here the two grids' columns
 * drift apart by that padding - exactly the misalignment a user spotted live (the gem chips
 * read as shifted relative to the cards above them).
 *
 * `tableauRef` keeps claiming the seat's `tableau` flight anchor, same role it always had.
 */
export function CardsLedger({
  player,
  theme,
  k,
  tableauRef,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
  readonly k: number;
  readonly tableauRef: (node: HTMLElement | null) => void;
}) {
  const owned = player.purchased.map(cardById);
  return (
    <div className="flex flex-col" style={{ gap: fz(6, k, 4) }}>
      <div className="flex items-baseline" style={{ gap: fz(7, k, 5) }}>
        <span className="ch-label text-[var(--ink)]/70" style={{ fontSize: fz(11.5, k, 10.5) }}>
          cards
        </span>
        <span className="italic text-[var(--ink)]/60" style={{ fontSize: fz(12, k, 11) }}>
          discount · prestige on each
        </span>
      </div>
      <div
        ref={tableauRef}
        className="grid grid-cols-6 items-start justify-items-center"
        style={{ paddingTop: fz(4, k, 3), paddingInline: trayInset(k) }}
      >
        {GEM_COLORS.map((c) => (
          <CardColumn key={c} theme={theme} color={c} cards={owned.filter((card) => card.bonus === c)} k={k} />
        ))}
        <span aria-hidden="true" />
      </div>
    </div>
  );
}

/** "N / 10", gilt + " · at the limit" once full - PLAYER_PANEL_A.md's own exact wording, a
 *  simpler two-state version of `YourSeat.tsx`'s own three-state (plain/gilt/oxblood-return-N)
 *  pill: an opponent's panel only ever needs to say "they're full," not prompt a discard.
 *  `--gilt-hi` (the bright #f0cf75 the brief itself names), not `--gilt-dk` (a dark olive tone
 *  meant for ink-on-paper contexts) - the first pass used the dark one here, which a user found
 *  unreadable against this surface's own near-black background. */
function HandTotal({ total, k }: { readonly total: number; readonly k: number }) {
  const atLimit = total >= 10;
  return (
    <span
      className={`ch-body font-extrabold ${atLimit ? "text-[var(--gilt-hi)]" : "text-[var(--cream)]/80"}`}
      style={{ fontSize: fz(13.5, k, 12) }}
    >
      {total}
      <span className="font-medium text-[var(--cream-2)]"> / 10{atLimit ? " · at the limit" : ""}</span>
    </span>
  );
}

/**
 * PLAYER_PANEL_A.md's "gems tray": the same 6-column grid as `CardsLedger` above it, but on a
 * dark recessed surface with poker-chip gems instead of paper tiles - the jewel half of the two
 * ledgers. `tokensRef` keeps claiming the seat's `tokens` flight anchor.
 */
export function GemsTray({
  player,
  theme,
  k,
  tokensRef,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
  readonly k: number;
  readonly tokensRef: (node: HTMLElement | null) => void;
}) {
  const chipDiameter = Math.round(36 * k);
  const total = TOKEN_COLORS.reduce((n, c) => n + player.tokens[c], 0);
  return (
    <div
      className="flex flex-col"
      style={{
        background: "linear-gradient(180deg,#24120b,#341c10)",
        borderRadius: fz(12, k, 8),
        padding: `${fz(8, k, 6)}px ${trayInset(k)}px ${fz(12, k, 8)}px`,
        gap: fz(8, k, 6),
        boxShadow: "inset 0 4px 10px rgba(0,0,0,.75),inset 0 0 0 1px rgba(0,0,0,.6),0 0 0 1px rgba(122,90,34,.75),0 1px 0 rgba(255,240,200,.35)",
      }}
    >
      <div className="flex items-baseline justify-between">
        <span className="flex items-baseline" style={{ gap: fz(7, k, 5) }}>
          <span className="ch-label text-[var(--cream-2)]" style={{ fontSize: fz(11.5, k, 10.5) }}>
            gems
          </span>
          <span className="italic text-[var(--cream-2)]" style={{ fontSize: fz(12, k, 11) }}>
            spend now
          </span>
        </span>
        <HandTotal total={total} k={k} />
      </div>
      <div ref={tokensRef} className="grid grid-cols-6 items-center justify-items-center">
        {TOKEN_COLORS.map((c) => (
          <GemChip key={c} theme={theme} color={c} count={player.tokens[c]} diameter={chipDiameter} />
        ))}
      </div>
    </div>
  );
}
