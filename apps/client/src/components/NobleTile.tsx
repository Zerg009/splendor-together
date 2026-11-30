import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type Noble } from "@splendor/engine";
import { useAnchor } from "../lib/anchors.js";
import { TokenPip } from "./GemIcon.js";

/**
 * `compact` is the side-column form used on the board, where vertical space is the scarce
 * resource; the full form is for the noble-choice modal, where the name matters more.
 */
export function NobleTile({
  noble,
  theme,
  selectable = false,
  compact = false,
  qualified = false,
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
      className={`relative flex shrink-0 flex-col items-center gap-1 overflow-hidden rounded-md border-2 text-center transition
        ${compact ? "w-20 p-1" : "w-24 p-2"}
        ${selectable ? "cursor-pointer hover:brightness-110" : ""}
        ${qualified ? "ring-2 ring-emerald-400 shadow-md shadow-emerald-500/30" : ""}`}
      style={{ background: theme.nobleFrame.background, borderColor: theme.nobleFrame.border }}
    >
      {/* object-top, because a portrait's subject is its face and this tile is far wider
          than it is tall - a centred crop would show a chest. */}
      {hasArt && (
        <>
          <img src={artUrl} alt="" className="absolute inset-0 h-full w-full object-cover object-top" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/45" />
        </>
      )}
      <span
        className={`relative z-[1] font-bold ${hasArt ? "card-ink text-white" : "text-stone-800"} ${
          compact ? "text-xs" : "text-sm"
        }`}
      >
        {noble.points} pt
      </span>
      {!compact && (
        <span
          className={`relative z-[1] text-[11px] font-medium leading-tight ${
            hasArt ? "card-ink text-white" : "text-stone-700"
          }`}
        >
          {noble.name}
        </span>
      )}
      <div className="relative z-[1] flex flex-wrap justify-center gap-0.5">
        {requirements.map((c) => (
          <TokenPip
            key={c}
            theme={theme}
            color={c}
            count={noble.requires[c]}
            size={compact ? 10 : 13}
            className={compact ? "text-[10px]" : "text-xs"}
            tone={hasArt ? "onArt" : "onPaper"}
          />
        ))}
      </div>
    </Wrapper>
  );
}
