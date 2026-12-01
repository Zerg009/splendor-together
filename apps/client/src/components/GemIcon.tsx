import type { ThemePack } from "@splendor/art";
import type { TokenColor } from "@splendor/engine";
import { gemArtUrl } from "../lib/artPack.js";

/**
 * The vector gem: one distinct polygon silhouette per colour.
 *
 * This is the colourblind guarantee and it is used wherever a gem is drawn small - cost pips,
 * noble requirements, token counts - because a photographed stone at 10px is mud, while a
 * pentagon is still a pentagon.
 *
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

/**
 * The photographed gem, for the two places large enough to repay it: a pool token and a card's
 * bonus corner. Falls back to the vector silhouette when the art pack has no gem images, so
 * the board is never waiting on them.
 *
 * The images are generated on a flat white ground and cut out afterwards by `split-gems`,
 * which measures each stone's silhouette from the pixels rather than keying a colour - the
 * only approach that survives a white diamond on white. They carry real alpha, so a gem sits
 * on the felt, on a light chip or over a painting equally well.
 */
export function GemImage({
  theme,
  color,
  size = 28,
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly size?: number | string;
}) {
  const url = gemArtUrl(color);
  if (url === undefined) return <GemIcon theme={theme} color={color} size={size} />;
  // `contain`, and no circular clip: the stones are cut out with real alpha, so they want to
  // sit on whatever is behind them rather than be cropped into a disc of their own.
  return <img src={url} alt={color} style={{ width: size, height: size }} className="shrink-0 object-contain" />;
}

/**
 * A cost: the printed game's coloured disc with its number on it.
 *
 * The disc carries the colour and the glyph inside it carries the shape, because colour alone
 * is not a signal a colourblind player can use - and reading costs is exactly where that
 * matters most. `tone` is an explicit prop rather than a Tailwind override: two competing
 * `bg-*` classes resolve by stylesheet order, not by the order they appear in the attribute,
 * which makes overriding one a silent coin toss.
 */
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

/**
 * The cost disc used on a card face: a filled circle in the gem's colour with the count on it,
 * the way the printed card does it. The gem's silhouette sits behind the number at low opacity
 * so shape still distinguishes the colours - stacked vertically down the card's lower left,
 * these are the single most-read thing on the board.
 */
export function CostDisc({
  theme,
  color,
  count,
  className = "",
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly count: number;
  readonly className?: string;
}) {
  if (count <= 0) return null;
  const visual = theme.gems[color];
  // Diamond and gold are pale enough that white numerals vanish on them.
  const ink = color === "diamond" || color === "gold" ? "#1c1917" : "#ffffff";
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full font-bold leading-none ${className}`}
      style={{
        background: visual.fill,
        border: `0.12em solid ${visual.accent}`,
        color: ink,
        aspectRatio: "1",
      }}
      title={`${count} ${color}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="absolute inset-0 h-full w-full opacity-30">
        <path d={visual.path} fill="none" stroke={ink} strokeWidth={2} />
      </svg>
      <span className="relative">{count}</span>
    </span>
  );
}
