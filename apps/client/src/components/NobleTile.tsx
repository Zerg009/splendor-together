import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type Noble } from "@splendor/engine";
import { useAnchor } from "../lib/anchors.js";
import { CostDisc } from "./GemIcon.js";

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
  selected = false,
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
  /** specs/10's choose-a-noble radiogroup: "selected = gilt double ring + lift." Distinct from
   *  `qualified` (board-level "you could earn this one") - this is "this is the one `Enter`
   *  would confirm right now," which only the choice dialog ever has a reason to set. */
  readonly selected?: boolean;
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
      {...(selectable ? { role: "radio", "aria-checked": selected, tabIndex: selected ? 0 : -1 } : {})}
      title={`${noble.name} — ${noble.points} prestige`}
      className={`noble-tile relative shrink-0 overflow-hidden rounded-md border-2 text-left transition
        ${compact ? "" : "w-28"}
        ${selectable ? "cursor-pointer hover:brightness-110" : ""}
        ${
          selectable && !selected
            ? // specs/08's "choose" state: "dashed gilt outline, pulsing, is a <button>; used
              // when two qualify." Only the *not yet settled-on* candidates pulse - once one is
              // `selected` it gets its own, steadier treatment below instead.
              "border-dashed border-[var(--gilt)] outline outline-2 outline-offset-2 outline-[var(--gilt)]/70 [animation:choose_1.8s_ease-in-out_infinite]"
            : ""
        }
        ${qualified ? "ring-2 ring-[var(--gilt)] shadow-md shadow-[var(--candle)]/35" : ""}
        ${
          selected
            ? // specs/10: "selected = gilt double ring + lift." A ring (gilt) plus an inset
              // outline (ink) is the same double-rim idea `DevCard`'s own selected state uses.
              "-translate-y-2 ring-4 ring-[var(--gilt-hi)] outline outline-2 outline-offset-[-6px] outline-[var(--ink)]/70"
            : ""
        }`}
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
            <CostDisc key={c} theme={theme} color={c} count={noble.requires[c]} shape="rect" className="w-[1.9em] text-[1.2em]" />
          ))}
        </div>
      </div>
    </Wrapper>
  );
}

/**
 * A claimed noble's slot: it stays in the column rather than closing up, so the row never
 * silently shrinks - it just says who already earned it. No portrait, no requirement, no
 * prestige number: which specific noble it was stops mattering the moment it's someone's.
 */
export function VisitedNobleSlot({ name }: { readonly name: string }) {
  return (
    <div
      className="noble-tile relative flex shrink-0 flex-col items-center justify-center gap-[6cqh] rounded-md border-2 border-dashed border-[var(--cream-2)]/60 bg-black/10 text-center"
      title={`Visited: ${name}`}
    >
      <span aria-hidden="true" className="text-[22cqh] leading-none text-[var(--cream-2)]/70">
        ♛
      </span>
      <span className="ch-label px-[6cqh] text-[11cqh] leading-tight text-[var(--cream-2)]/70">visited {name}</span>
    </div>
  );
}
