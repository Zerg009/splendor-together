import type { ThemePack } from "@splendor/art";
import type { TokenColor } from "@splendor/engine";
import { GemIcon } from "../GemIcon.js";

/**
 * The "jewel" half of PLAYER_PANEL_A.md's two-ledger panel: a spendable gem in hand, drawn as a
 * poker chip - a coloured face carrying the gem's own silhouette, stacked behind itself once
 * there's more than one, a count badge riding its own corner - visually nothing like `CardTile`'s
 * flat paper rectangle, which is the whole point of the two-ledger split.
 *
 * Diameter-driven the same way `CardTile` is width-driven, so one component covers full (36),
 * compact (26) and the k-scale in between.
 */
export function GemChip({
  theme,
  color,
  count,
  diameter = 36,
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly count: number;
  readonly diameter?: number;
}) {
  if (count <= 0) {
    return (
      <span
        role="img"
        aria-label={`${color}: 0 in hand`}
        className="grid shrink-0 place-items-center rounded-full"
        style={{ width: diameter, height: diameter, border: "1.5px dashed rgba(243,231,201,.35)" }}
      >
        <span style={{ opacity: 0.28, filter: "grayscale(1)" }}>
          <GemIcon theme={theme} color={color} size={Math.round(diameter * 0.4)} />
        </span>
      </span>
    );
  }

  // A stacked-edge hint behind the real chip, the same idea `TokenBank.tsx`'s own
  // `StackShadows` already uses for the bank's piles - offset rings read as "more than one"
  // without needing the numeral to do all the work, same role `CardTile`'s pile hint plays.
  const depth = count >= 10 ? 3 : count >= 4 ? 2 : count >= 2 ? 1 : 0;
  const ink = color === "diamond" || color === "gold" ? "var(--ink)" : "#ffffff";
  const badgeMin = Math.max(16, Math.round(diameter * 0.44));

  return (
    <span className="relative inline-block shrink-0" style={{ width: diameter, height: diameter }}>
      {Array.from({ length: depth }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute inset-0 rounded-full border border-[var(--cream-2)]/70"
          style={{ transform: `translate(${(i + 1) * 8}%, -${(i + 1) * 8}%)`, zIndex: -i - 1 }}
        />
      ))}
      <span
        role="img"
        aria-label={`${color}: ${count} in hand`}
        className="relative flex h-full w-full items-center justify-center rounded-full"
        style={{
          background: theme.gems[color].fill,
          boxShadow: "0 0 0 1px rgba(42,27,16,.5), 0 2px 3px rgba(0,0,0,.35)",
          color: ink,
        }}
      >
        <GemIcon theme={theme} color={color} size={Math.round(diameter * 0.52)} mono />
      </span>
      <span
        className="ch-numeral absolute flex items-center justify-center rounded-full border-2 border-[var(--gilt-dk)] bg-[#e8dcc0] text-[var(--ink)]"
        style={{
          minWidth: badgeMin,
          height: badgeMin,
          right: -diameter * 0.1,
          bottom: -diameter * 0.08,
          fontSize: Math.round(badgeMin * 0.58) + 2,
          padding: "0 4px",
        }}
      >
        {count}
      </span>
    </span>
  );
}
