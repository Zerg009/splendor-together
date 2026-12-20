import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { CardTile } from "./CardTile.js";
import { GemCoin } from "./GemCoin.js";

/** A tiny paper-card glyph, aria-hidden - repeats row 1's legend ("this row is cards"). */
export function CardGlyph({ height }: { readonly height: number }) {
  return (
    <span
      aria-hidden="true"
      title="cards"
      className="box-border block rounded-[2px]"
      style={{
        width: height * 0.62,
        height,
        background: "linear-gradient(180deg,#fffaf0,#e7d8b3)",
        borderBottom: "2px solid var(--gilt-dk)",
        boxShadow: "0 0 0 1px rgba(42,27,16,.55)",
      }}
    />
  );
}

/** A tiny gold-coin glyph, aria-hidden - repeats row 2's legend ("this row is gems"). */
export function CoinGlyph({ diameter }: { readonly diameter: number }) {
  return (
    <span
      aria-hidden="true"
      title="gems"
      className="box-border block rounded-full"
      style={{
        width: diameter,
        height: diameter,
        background: "radial-gradient(circle at 35% 30%, #f6dc92, var(--gilt-dk))",
        boxShadow: "0 0 0 1px rgba(245,236,214,.7)",
      }}
    />
  );
}

/**
 * An opponent's ledger: cards owned (paper tiles) over gems in hand (coins in a dark tray), one
 * column per colour, a column 0 legend repeating which row is which. The sapphire tile sits
 * directly above the sapphire coin - that alignment, not a label, is the thing that keeps a
 * colour readable at a glance (docs/OPPONENT_ROW_V2.md's colourblind note).
 *
 * `k` is the row's own scale (1 at a 420px-wide rail, ~.84 compact) - see `OpponentRow.tsx` for
 * how it's derived from the rail's measured width. Sizes below are `docs/OPPONENT_ROW_V2.md`'s
 * own numbers at k=1, scaled and rounded the same way its reference generator does.
 *
 * The flight anchors for this seat's tokens/bonuses are claimed by the parent `OpponentRow`, not
 * here - every anchor for a seat is claimed in exactly one place.
 */
export function Ledger({
  player,
  theme,
  k,
  tokensRef,
  tableauRef,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
  readonly k: number;
  readonly tokensRef: (node: HTMLElement | null) => void;
  readonly tableauRef: (node: HTMLElement | null) => void;
}) {
  const tw = Math.round(27 * k);
  const th = Math.round(32 * k);
  const cd = Math.round(24 * k);
  const pitch = Math.round(33 * k);
  const lab = Math.round(13 * k);
  const cols = `${lab}px repeat(6, ${pitch}px)`;

  const nCards = GEM_COLORS.reduce((n, c) => n + player.bonuses[c], 0);
  const nGems = TOKEN_COLORS.reduce((n, c) => n + player.tokens[c], 0);
  const label =
    `owns ${nCards} cards: ` +
    GEM_COLORS.map((c) => `${player.bonuses[c]} ${c}`).join(", ") +
    `. Holds ${nGems} gems: ` +
    TOKEN_COLORS.map((c) => `${player.tokens[c]} ${c}`).join(", ");

  return (
    <span role="img" aria-label={label} className="relative flex flex-col" style={{ gap: Math.max(2, Math.round(3 * k)) }}>
      <span
        ref={tableauRef}
        className="grid items-center justify-items-center"
        style={{ gridTemplateColumns: cols, padding: `0 ${Math.round(3 * k)}px` }}
      >
        <span className="grid place-items-center">
          <CardGlyph height={lab} />
        </span>
        {GEM_COLORS.map((c) => (
          <CardTile key={c} theme={theme} color={c} count={player.bonuses[c]} width={tw} height={th} />
        ))}
        <span />
      </span>
      <span
        ref={tokensRef}
        className="grid items-center justify-items-center"
        style={{
          gridTemplateColumns: cols,
          padding: Math.round(3 * k),
          borderRadius: Math.round(14 * k),
          background: "linear-gradient(180deg,#1f0f08,#341c10)",
          boxShadow: "inset 0 2px 5px rgba(0,0,0,.8), inset 0 0 0 1px rgba(0,0,0,.6), 0 0 0 1px rgba(122,90,34,.7), 0 1px 0 rgba(255,240,200,.4)",
        }}
      >
        <span className="grid place-items-center">
          <CoinGlyph diameter={Math.round(10 * k)} />
        </span>
        {TOKEN_COLORS.map((c) => (
          <GemCoin key={c} color={c} count={player.tokens[c]} diameter={cd} />
        ))}
      </span>
    </span>
  );
}
