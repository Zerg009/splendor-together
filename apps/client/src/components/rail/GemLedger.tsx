import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, type GemColor } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { GemIcon } from "../GemIcon.js";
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
 * One colour's owned-card count: an icon + the number, then a short fan of overlapping mini
 * "card" strips below (reusing `reference/panel.py`'s own `card_tally` formula - the one part of
 * the brief's three sketched variants that's actually *shorter* than `CardTile`'s paper
 * rectangle). A user found `CardTile` itself too tall for the opponent panel and pointed at this
 * flatter treatment instead; kept the fan rather than just shrinking `CardTile` further, since
 * what they asked to keep ("the gems as they are") only makes sense next to something this much
 * shorter, not a smaller version of the same tall shape.
 */
function CardCount({ theme, color, count, k }: { readonly theme: ThemePack; readonly color: GemColor; readonly count: number; readonly k: number }) {
  const barHeight = fz(18, k, 14);
  const barWidth = Math.round(barHeight * 0.78);
  const overlap = Math.round(barWidth * 0.5);
  const edge = color === "diamond" ? "#a99f90" : theme.gems[color].fill;
  return (
    <div className="flex flex-col items-center" style={{ gap: fz(4, k, 3) }}>
      <div className="flex items-center" style={{ gap: fz(4, k, 3) }}>
        <GemIcon theme={theme} color={color} size={fz(14, k, 11)} />
        <span className="ch-numeral" style={{ fontSize: fz(20, k, 15), color: count > 0 ? "var(--ink)" : "rgba(90,68,48,.45)" }}>
          {count}
        </span>
      </div>
      {count <= 0 ? (
        <span
          aria-hidden="true"
          className="block rounded-[3px]"
          style={{ width: barWidth, height: barHeight, border: "1px dashed rgba(90,68,48,.4)" }}
        />
      ) : (
        <div className="flex items-center">
          {Array.from({ length: Math.min(count, 8) }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              className="rounded-[3px]"
              style={{
                width: barWidth,
                height: barHeight,
                marginLeft: i === 0 ? 0 : -overlap,
                background: "linear-gradient(180deg,#fbf4e3,#efe2c2)",
                borderBottom: `${Math.max(3, Math.round(barHeight * 0.2))}px solid ${edge}`,
                boxShadow: "0 0 0 1px rgba(42,27,16,.5),1px 0 2px rgba(0,0,0,.35)",
                position: "relative",
                zIndex: i,
              }}
            />
          ))}
        </div>
      )}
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
  return (
    <div className="flex flex-col" style={{ gap: fz(6, k, 4) }}>
      <div className="flex items-baseline" style={{ gap: fz(7, k, 5) }}>
        <span className="ch-label text-[var(--ink)]/70" style={{ fontSize: fz(11.5, k, 10.5) }}>
          cards
        </span>
        <span className="italic text-[var(--ink)]/60" style={{ fontSize: fz(12, k, 11) }}>
          permanent discount
        </span>
      </div>
      <div
        ref={tableauRef}
        className="grid grid-cols-6 items-end justify-items-center"
        style={{ paddingTop: fz(4, k, 3), paddingInline: trayInset(k) }}
      >
        {GEM_COLORS.map((c) => (
          <CardCount key={c} theme={theme} color={c} count={player.bonuses[c]} k={k} />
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
