import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, type GemColor, type TokenColor } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import type { ReactNode } from "react";
import { CardTile } from "./CardTile.js";
import { CardGlyph, CoinGlyph } from "./Ledger.js";
import { GemCoin } from "./GemCoin.js";

/**
 * What a card being bought would do to your hand, for the ledger's payment preview: the gems
 * each coin gives up (gold included, when it stands in for a colour) and the colour of the card
 * you would gain. Derived by `Board.tsx` from the very same payment the action panel's "you pay"
 * line shows, so the two can never disagree.
 */
export interface SeatPay {
  readonly spend: Readonly<Partial<Record<TokenColor, number>>>;
  readonly gain: GemColor | null;
}

const TRAY_BG = "linear-gradient(180deg,#1f0f08,#341c10)";
const TRAY_SHADOW =
  "inset 0 2px 5px rgba(0,0,0,.8), inset 0 0 0 1px rgba(0,0,0,.6), 0 0 0 1px rgba(122,90,34,.7), 0 1px 0 rgba(255,240,200,.4)";

function Pill({ children, tone, style }: { readonly children: ReactNode; readonly tone: "gain" | "spend"; readonly style: React.CSSProperties }) {
  return (
    <span
      aria-hidden="true"
      className="absolute"
      style={{
        height: 18,
        padding: "0 5px",
        borderRadius: 9,
        font: "900 12px/18px var(--font-body)",
        background: tone === "gain" ? "var(--gilt-hi)" : "var(--oxblood)",
        color: tone === "gain" ? "var(--ink)" : "#fbe9d2",
        boxShadow: tone === "gain" ? "0 0 0 1px var(--ink), 0 2px 3px rgba(0,0,0,.5)" : "0 0 0 1px var(--gilt-hi), 0 2px 3px rgba(0,0,0,.5)",
        ...style,
      }}
    >
      {children}
    </span>
  );
}

/**
 * Your own ledger (docs/YOUR_SEAT_V2.md): one paper tile per colour for the cards you own, one
 * coin per colour in a dark tray for the gems in hand, and a "=" row of what the two add up to.
 * Fixed height whatever you own - a count is a number on a tile, never a stack of cards - so the
 * seat can't grow past the rail no matter how late in the game it is.
 *
 * The three rows share one column grid, so every number sits under its own colour. Same shape
 * grammar as `Ledger.tsx` (the opponent rows), at the seat's larger size; `k` is the rail's own
 * scale (1 at a 420px rail, ~.84 at 372px).
 */
export function SeatLedger({
  player,
  theme,
  k,
  maxTokens,
  pay,
  tokensRef,
  tableauRef,
  detailsRef,
  onDetails,
  detailsOpen,
}: {
  readonly player: RedactedPlayer;
  readonly theme: ThemePack;
  readonly k: number;
  readonly maxTokens: number;
  readonly pay: SeatPay | null;
  readonly tokensRef: (node: HTMLElement | null) => void;
  readonly tableauRef: (node: HTMLElement | null) => void;
  readonly detailsRef: (node: HTMLButtonElement | null) => void;
  readonly onDetails: () => void;
  readonly detailsOpen: boolean;
}) {
  const r = (n: number): number => Math.round(n * k);
  const lab = r(20);
  const tw = r(42);
  const th = r(48);
  const cd = r(36);
  // `1fr` columns rather than the design's fixed pitch: the seat's inner width differs by
  // breakpoint (rail, tablet column, phone), and the grid must fill whatever it's given while
  // every row keeps the same column edges.
  const cols = `${lab}px repeat(6, minmax(0, 1fr))`;

  const held = TOKEN_COLORS.reduce((n, c) => n + player.tokens[c], 0);
  const atLimit = held >= maxTokens;
  const spend = pay?.spend ?? {};

  const label =
    "Your cards: " +
    GEM_COLORS.map((c) => `${player.bonuses[c]} ${c}`).join(", ") +
    ". Your gems: " +
    TOKEN_COLORS.map((c) => `${player.tokens[c]} ${c}`).join(", ");

  const caption = { fontSize: Math.max(10, r(12)) } as const;
  const hint = { fontSize: Math.max(11, r(12.5)) } as const;

  return (
    <div className="relative flex shrink-0 flex-col" style={{ gap: r(6) }}>
      <div className="flex items-baseline justify-between">
        <span className="flex items-baseline" style={{ gap: r(8) }}>
          <span className="ch-label text-[var(--cream)]/80" style={caption}>
            cards
          </span>
          <span className="ch-body italic text-[var(--cream-2)]" style={hint}>
            keep · discount every buy
          </span>
        </span>
        <button
          ref={detailsRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={detailsOpen}
          onClick={onDetails}
          className="ch-body cursor-pointer rounded-[4px] px-1.5 py-1 font-bold text-[var(--gilt-hi)] underline underline-offset-[3px] transition hover:bg-[var(--gilt-hi)]/15 hover:text-[var(--cream)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--gilt-hi)] aria-expanded:bg-[var(--gilt-hi)]/20"
          style={{ fontSize: Math.max(11, r(13)) }}
        >
          details
        </button>
      </div>

      <span role="img" aria-label={label} className="flex flex-col" style={{ gap: r(6) }}>
        <span ref={tableauRef} className="grid items-center justify-items-center" style={{ gridTemplateColumns: cols, padding: `${r(6)}px ${r(4)}px 0` }}>
          <span className="grid place-items-center">
            <CardGlyph height={r(16)} />
          </span>
          {GEM_COLORS.map((c) => (
            <span key={c} className="relative block">
              <CardTile theme={theme} color={c} count={player.bonuses[c]} width={tw} height={th} />
              {pay?.gain === c && <Pill tone="gain" style={{ top: -8, right: -8 }}>+1</Pill>}
            </span>
          ))}
          <span className="ch-body text-center italic leading-[1.1] text-[var(--cream-2)]" style={{ fontSize: Math.max(11, r(11.5)) }}>
            no gold
            <br />
            cards
          </span>
        </span>

        <span className="flex items-baseline justify-between" style={{ paddingTop: r(4) }}>
          <span className="flex items-baseline" style={{ gap: r(8) }}>
            <span className="ch-label text-[var(--cream)]/80" style={caption}>
              gems
            </span>
            <span className="ch-body italic text-[var(--cream-2)]" style={hint}>
              spend
            </span>
          </span>
          <span
            className="ch-body font-extrabold"
            style={{ fontSize: r(15), color: atLimit ? "var(--gilt-hi)" : "var(--cream)" }}
          >
            {held}
            <span className="font-medium text-[var(--cream-2)]">
              {" "}
              / {maxTokens}
              {held >= maxTokens ? (held > maxTokens ? ` · return ${held - maxTokens}` : " · at the limit") : ""}
            </span>
          </span>
        </span>

        <span
          ref={tokensRef}
          className="grid items-center justify-items-center"
          style={{
            gridTemplateColumns: cols,
            padding: `${r(6)}px ${r(4)}px`,
            borderRadius: r(24),
            background: TRAY_BG,
            boxShadow: TRAY_SHADOW,
          }}
        >
          <span className="grid place-items-center">
            <CoinGlyph diameter={r(13)} />
          </span>
          {TOKEN_COLORS.map((c) => {
            const out = spend[c] ?? 0;
            const coin = <GemCoin color={c} count={player.tokens[c]} diameter={cd} />;
            if (out <= 0) return <span key={c}>{coin}</span>;
            return (
              <span key={c} className="relative block" style={{ transform: "translateY(-3px)" }}>
                <span className="block rounded-full" style={{ boxShadow: "0 0 0 2px var(--gilt-hi), 0 0 10px 2px rgba(242,184,75,.55)" }}>
                  {coin}
                </span>
                <Pill tone="spend" style={{ top: -9, right: -10 }}>
                  −{out}
                </Pill>
              </span>
            );
          })}
        </span>

        <span className="grid items-center justify-items-center" style={{ gridTemplateColumns: cols, padding: `0 ${r(4)}px` }} title="cards + gems: what you can pay in each colour">
          <span className="ch-heading text-[var(--cream-2)]" style={{ fontSize: r(15), fontWeight: 900 }}>
            =
          </span>
          {TOKEN_COLORS.map((c) => {
            const v = player.tokens[c] + (c === "gold" ? 0 : player.bonuses[c]);
            return (
              <span
                key={c}
                className="ch-body font-extrabold tabular-nums"
                style={{ fontSize: r(16), lineHeight: 1, color: v > 0 ? "var(--cream)" : "rgba(243,231,201,.4)" }}
              >
                {c === "gold" ? `+${v}` : v}
              </span>
            );
          })}
        </span>
      </span>
    </div>
  );
}
