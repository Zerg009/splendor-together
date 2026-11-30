import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type Noble } from "@splendor/engine";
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
  onSelect,
}: {
  readonly noble: Noble;
  readonly theme: ThemePack;
  readonly selectable?: boolean;
  readonly compact?: boolean;
  /** The viewing player already meets this noble's requirement. */
  readonly qualified?: boolean;
  readonly onSelect?: () => void;
}) {
  const Wrapper = selectable ? "button" : "div";
  const requirements = GEM_COLORS.filter((c) => noble.requires[c] > 0);

  return (
    <Wrapper
      onClick={selectable ? onSelect : undefined}
      title={`${noble.name} — ${noble.points} prestige`}
      className={`flex shrink-0 flex-col items-center gap-1 rounded-md border-2 text-center transition
        ${compact ? "w-20 p-1" : "w-24 p-2"}
        ${selectable ? "cursor-pointer hover:brightness-110" : ""}
        ${qualified ? "ring-2 ring-emerald-400 shadow-md shadow-emerald-500/30" : ""}`}
      style={{ background: theme.nobleFrame.background, borderColor: theme.nobleFrame.border }}
    >
      <span className={`font-bold text-stone-800 ${compact ? "text-xs" : "text-sm"}`}>{noble.points} pt</span>
      {!compact && <span className="text-[11px] font-medium leading-tight text-stone-700">{noble.name}</span>}
      <div className="flex flex-wrap justify-center gap-0.5">
        {requirements.map((c) => (
          <TokenPip
            key={c}
            theme={theme}
            color={c}
            count={noble.requires[c]}
            size={compact ? 10 : 13}
            className={compact ? "text-[10px]" : "text-xs"}
          />
        ))}
      </div>
    </Wrapper>
  );
}
