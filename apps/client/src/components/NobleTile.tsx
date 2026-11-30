import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type Noble } from "@splendor/engine";
import { TokenPip } from "./GemIcon.js";

export function NobleTile({
  noble,
  theme,
  selectable = false,
  onSelect,
}: {
  readonly noble: Noble;
  readonly theme: ThemePack;
  readonly selectable?: boolean;
  readonly onSelect?: () => void;
}) {
  const Wrapper = selectable ? "button" : "div";
  return (
    <Wrapper
      onClick={selectable ? onSelect : undefined}
      className={`flex w-24 flex-col items-center gap-1 rounded-md border-2 p-2 text-center ${
        selectable ? "cursor-pointer hover:brightness-110" : ""
      }`}
      style={{ background: theme.nobleFrame.background, borderColor: theme.nobleFrame.border }}
    >
      <span className="text-sm font-bold text-stone-800">{noble.points} pt</span>
      <span className="text-[11px] font-medium leading-tight text-stone-700">{noble.name}</span>
      <div className="flex flex-wrap justify-center gap-0.5">
        {GEM_COLORS.filter((c) => noble.requires[c] > 0).map((c) => (
          <TokenPip key={c} theme={theme} color={c} count={noble.requires[c]} />
        ))}
      </div>
    </Wrapper>
  );
}
