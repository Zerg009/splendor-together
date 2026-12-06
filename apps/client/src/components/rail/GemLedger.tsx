import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { CardTile } from "./CardTile.js";
import { GemChip } from "./GemChip.js";

/** `fz` from the brief's own `reference/panel.py`: scale by `k`, but never below `lo`. */
function fz(px: number, k: number, lo: number): number {
  return Math.max(lo, Math.round(px * k));
}

/**
 * PLAYER_PANEL_A.md's "cards ledger": a 6-column grid (5 gem colours, then an empty cell) so
 * this row's columns line up exactly with `GemsTray`'s own 6 columns below - "the sapphire tile
 * sits directly above the sapphire chip" is the entire point of the two-ledger split, replacing
 * the old `ColorCount`, which drew bonus cards and loose gems as the same flat-colour-fill shape.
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
  const tileWidth = Math.round(46 * k);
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
      <div ref={tableauRef} className="grid grid-cols-6 items-end justify-items-center" style={{ paddingTop: fz(6, k, 4) }}>
        {GEM_COLORS.map((c) => (
          <CardTile key={c} theme={theme} color={c} count={player.bonuses[c]} width={tileWidth} />
        ))}
        <span aria-hidden="true" />
      </div>
    </div>
  );
}

/** "N / 10", gilt + " · at the limit" once full - PLAYER_PANEL_A.md's own exact wording, a
 *  simpler two-state version of `YourSeat.tsx`'s own three-state (plain/gilt/oxblood-return-N)
 *  pill: an opponent's panel only ever needs to say "they're full," not prompt a discard. */
function HandTotal({ total, k }: { readonly total: number; readonly k: number }) {
  const atLimit = total >= 10;
  return (
    <span
      className={`ch-body font-extrabold ${atLimit ? "text-[var(--gilt-dk)]" : "text-[var(--ink)]/80"}`}
      style={{ fontSize: fz(13.5, k, 12) }}
    >
      {total}
      <span className="font-medium text-[var(--ink)]/60"> / 10{atLimit ? " · at the limit" : ""}</span>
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
        padding: `${fz(8, k, 6)}px ${fz(10, k, 8)}px ${fz(12, k, 8)}px`,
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
