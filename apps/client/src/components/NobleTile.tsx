import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type GemCount, type Noble } from "@splendor/engine";
import { useAnchor } from "../lib/anchors.js";
import { CostDisc } from "./GemIcon.js";

/**
 * Filled-vs-hollow pips under a requirement chip, standing in for the arithmetic of "I have 2
 * ruby bonuses, this noble wants 4." One pip per gem the noble asks for; gilt means you
 * already have that one, a hollow parchment outline means you don't yet.
 */
function ProgressPips({ total, filled }: { readonly total: number; readonly filled: number }) {
  return (
    <span className="inline-flex gap-[0.06em]" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className="block shrink-0 rounded-[0.03em]"
          style={{
            width: "0.16em",
            height: "0.16em",
            background: i < filled ? "var(--gilt)" : "transparent",
            border: "0.025em solid var(--cream-2)",
          }}
        />
      ))}
    </span>
  );
}

/**
 * A noble tile, laid out like the printed one: prestige top left, requirements stacked down
 * the left, portrait filling the rest.
 *
 * `compact` is the square board tile; the full form is for the noble-choice modal, where the
 * name matters more. The square shape is the point of the compact one - the previous version
 * was 80x50, which showed a letterbox sliver of a 320x457 painting under a scrim dark at both
 * ends, so what reached the screen was a grey rectangle with "3 pt" on it. A portrait needs
 * to be roughly as tall as it is wide before a face survives.
 */
export function NobleTile({
  noble,
  theme,
  selectable = false,
  compact = false,
  qualified = false,
  bonuses,
  anchor,
  artUrl,
  onSelect,
}: {
  readonly noble: Noble;
  readonly theme: ThemePack;
  readonly selectable?: boolean;
  readonly compact?: boolean;
  /** The viewing player already meets this noble's requirement. */
  readonly qualified?: boolean;
  /**
   * The viewing player's own permanent bonuses, for the progress pips under each requirement.
   * Optional: the noble-choice modal omits it, since a noble offered there is one you already
   * qualify for and every pip would just be full.
   */
  readonly bonuses?: GemCount;
  /**
   * Flight anchor name, when this tile is the one on the board. Opt-in rather than derived
   * from the noble id, because the same tile also appears in the noble-choice modal - two
   * elements claiming one anchor name would leave the flight starting from whichever
   * rendered last.
   */
  readonly anchor?: string;
  /** Portrait for this noble. Optional: without it the tile renders as it always has. */
  readonly artUrl?: string;
  readonly onSelect?: () => void;
}) {
  const Wrapper = selectable ? "button" : "div";
  const anchorRef = useAnchor(anchor);
  const hasArt = artUrl !== undefined;
  const requirements = GEM_COLORS.filter((c) => noble.requires[c] > 0);

  return (
    <Wrapper
      ref={anchorRef}
      onClick={selectable ? onSelect : undefined}
      title={`${noble.name} — ${noble.points} prestige`}
      className={`noble-tile relative shrink-0 overflow-hidden rounded-md border-2 text-left transition
        ${compact ? "" : "w-28"}
        ${selectable ? "cursor-pointer hover:brightness-110" : ""}
        ${qualified ? "ring-2 ring-[var(--gilt)] shadow-md shadow-[var(--candle)]/35" : ""}`}
      style={{ background: theme.nobleFrame.background, borderColor: theme.nobleFrame.border }}
    >
      {/* object-top: a portrait's subject is its face, and the painting is taller than the
          tile even now that the tile is square. */}
      {hasArt && (
        <img src={artUrl} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
      )}

      {/*
        One gradient from the left rather than a band top and bottom. The stats all live on
        the left edge, so that is the only part that needs darkening - and it leaves the face,
        which is the whole reason these portraits exist, completely unobscured.
      */}
      {hasArt && (
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/35 to-transparent" />
      )}

      <div className="relative z-[1] flex h-full flex-col items-start gap-[3cqh] p-[5cqh]">
        <span className={`noble-points ch-numeral ${hasArt ? "card-ink text-white" : "text-[var(--ink)]"}`}>
          {noble.points}
        </span>
        {!compact && (
          <span
            className={`text-[11px] font-medium leading-tight ${hasArt ? "card-ink text-white" : "text-stone-700"}`}
          >
            {noble.name}
          </span>
        )}
        <div className="noble-cost flex flex-col gap-[0.15em]">
          {requirements.map((c) => (
            <div key={c} className="flex items-center gap-[0.12em]">
              <CostDisc theme={theme} color={c} count={noble.requires[c]} shape="rect" className="w-[1.9em] text-[1em]" />
              {bonuses !== undefined && (
                <ProgressPips total={noble.requires[c]} filled={Math.min(bonuses[c], noble.requires[c])} />
              )}
            </div>
          ))}
        </div>
      </div>
    </Wrapper>
  );
}
