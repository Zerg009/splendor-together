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
  mono = false,
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly size?: number | string;
  /**
   * A flat silhouette in whatever colour the CSS context already set (`currentColor`), no
   * fill or stroke of its own. For the one place a gem has to sit *on* its own colour - the
   * cost pill, whose background already is `visual.fill` - a same-colour icon would vanish;
   * this is what the pill asks for instead.
   */
  readonly mono?: boolean;
}) {
  const visual = theme.gems[color];
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-label={color} role="img" className="shrink-0">
      {mono ? (
        <path d={visual.path} fill="currentColor" />
      ) : (
        <path d={visual.path} fill={visual.fill} stroke={visual.accent} strokeWidth={1.5} />
      )}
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
  // sit on whatever is behind them rather than be cropped into a disc of their own. A solid
  // black outline, traced along that same alpha edge (four hard drop-shadows at the compass
  // points - the same technique `CostDisc`'s rect gem overlay already uses), is what a user
  // asked for: without one, a pale stone (diamond especially) can read as having no edge at all
  // against an equally pale background.
  return (
    <img
      src={url}
      alt={color}
      style={{
        width: size,
        height: size,
        filter: "drop-shadow(1px 0 0 #000) drop-shadow(-1px 0 0 #000) drop-shadow(0 1px 0 #000) drop-shadow(0 -1px 0 #000)",
      }}
      className="shrink-0 object-contain"
    />
  );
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
 * A cost, drawn the way the printed card draws it: the number in a coloured disc with a solid
 * white ring, and the gem itself sitting small on the right of that ring.
 *
 * The gem is what keeps this readable for a colourblind player. Colour alone is not a signal,
 * and reading costs is exactly where that matters most - so the stone's silhouette rides on
 * the border rather than the colour being left to do the work on its own. A faint drop shadow
 * keeps the pale ones, diamond especially, from disappearing into the white ring.
 */
export function CostDisc({
  theme,
  color,
  count,
  className = "",
  shape = "disc",
}: {
  readonly theme: ThemePack;
  readonly color: TokenColor;
  readonly count: number;
  readonly className?: string;
  /**
   * Cards use pills and noble tiles use rectangles, which is how the printed components do
   * it - and it is a useful second signal, telling you at a glance whether you are reading a
   * card's price or a noble's requirement.
   */
  readonly shape?: "disc" | "rect";
}) {
  if (count <= 0) return null;
  const visual = theme.gems[color];
  // Diamond and gold are pale enough that white ink vanishes on them.
  const ink = color === "diamond" || color === "gold" ? "#1c1917" : "#ffffff";

  if (shape === "disc") {
    /*
     * A round-ended pill, not a disc: solid gem fill, a white silhouette beside the number -
     * never the photographed stone, which would fight the pill's own colour for attention and
     * stop being legible once shrunk. The border is parchment, not pure white, so the pill
     * reads as part of this palette rather than a generic UI chip.
     */
    return (
      <span
        className={`inline-flex items-center gap-[0.16em] rounded-full px-[0.4em] font-bold leading-none ${className}`}
        style={{
          height: "1em",
          background: visual.fill,
          border: "0.07em solid var(--parchment, #f3e7c9)",
          boxShadow: "0 0 0 0.035em rgb(0 0 0 / 0.4)",
          color: ink,
        }}
        title={`${count} ${color}`}
      >
        <GemIcon theme={theme} color={color} size="0.6em" mono />
        <span>{count}</span>
      </span>
    );
  }

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-[0.22em] font-bold leading-none ${className}`}
      style={{
        background: visual.fill,
        border: "0.13em solid #ffffff",
        // A hairline outside the white border, so the chip still has an edge on a pale ground.
        boxShadow: "0 0 0 0.05em rgb(0 0 0 / 0.45)",
        color: ink,
        aspectRatio: "1.35",
        paddingRight: "0.42em",
      }}
      title={`${count} ${color}`}
    >
      <span className="relative">{count}</span>
      {/*
        0.95em, not the 0.66em this started at. Proportionally the smaller one matched the
        printed card, but a printed card is 63mm and ours is roughly 120px, so it landed at
        about 10px on screen and simply could not be read. The disc itself cannot grow - four
        colours is the worst case and four discs already fill the card's lower left - so the
        gem grows inside it instead.
      */}
      <span
        className="pointer-events-none absolute right-0 top-1/2 flex w-[1.05em] -translate-y-1/2 translate-x-[38%] items-center justify-center"
        style={{
          /*
           * A white outline that follows the stone's own silhouette, not a white disc behind
           * it. Four hard drop-shadows at the compass points trace the alpha edge, which is
           * what gives an outline the shape of the gem; a disc would hide the very silhouette
           * that tells a colourblind player which gem this is. The last shadow is a soft dark
           * one, so the stone also separates from a pale painting.
           */
          filter:
            "drop-shadow(0.055em 0 0 #fff) drop-shadow(-0.055em 0 0 #fff) drop-shadow(0 0.055em 0 #fff) drop-shadow(0 -0.055em 0 #fff) drop-shadow(0 0 0.07em rgb(0 0 0 / 0.65))",
        }}
        aria-hidden="true"
      >
        {(() => {
          const gem = gemArtUrl(color);
          return gem === undefined ? (
            <GemIcon theme={theme} color={color} size="100%" />
          ) : (
            <img src={gem} alt="" className="w-full object-contain" />
          );
        })()}
      </span>
    </span>
  );
}
