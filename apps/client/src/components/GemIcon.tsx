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
  tone = "onPaper",
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly count: number;
  readonly size?: number | string;
  readonly className?: string;
  /**
   * Where the pip is sitting. `onPaper` is dark text on a light card; `onArt` is light text on
   * a dark pill, for pips laid over an illustration. An explicit prop rather than a Tailwind
   * override, because two competing `bg-*` classes are resolved by stylesheet order, not by
   * the order they appear in the attribute - which makes overriding a silent coin toss.
   */
  readonly tone?: "onPaper" | "onArt";
}) {
  if (count <= 0) return null;
  const skin = tone === "onArt" ? "bg-black/60 text-white" : "bg-black/10 text-stone-800";
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold ${skin} ${className}`}>
      <GemIcon theme={theme} color={color} size={size} />
      {count}
    </span>
  );
}
