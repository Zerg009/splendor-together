import type { ThemePack } from "@splendor/art";
import type { TokenColor } from "@splendor/engine";

/**
 * `size` accepts a CSS length as well as a pixel number, so icons inside a card can be sized
 * in `em` and scale with the card's container-query font size (see .dev-card in styles.css).
 */
export function GemIcon({
  theme,
  color,
  size = 20,
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly size?: number | string;
}) {
  const visual = theme.gems[color];
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-label={color} role="img" className="shrink-0">
      <path d={visual.path} fill={visual.fill} stroke={visual.accent} strokeWidth={1.5} />
    </svg>
  );
}

export function TokenPip({
  theme,
  color,
  count,
  size = 13,
  className = "text-xs",
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly count: number;
  readonly size?: number | string;
  readonly className?: string;
}) {
  if (count <= 0) return null;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full bg-black/10 px-1.5 py-0.5 font-semibold text-stone-800 ${className}`}
    >
      <GemIcon theme={theme} color={color} size={size} />
      {count}
    </span>
  );
}
