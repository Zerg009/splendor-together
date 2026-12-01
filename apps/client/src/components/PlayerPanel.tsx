import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { useAnchor } from "../lib/anchors.js";
import { anchors } from "../lib/flight.js";
import { HiddenReservedCard } from "./DevCard.js";
import { GemIcon } from "./GemIcon.js";

/**
 * An opponent, compact enough that three of them stack in the board's side column.
 *
 * Only opponents: your own holdings live in the bottom band (`YourArea`). That split is not
 * cosmetic - both components register the flight anchors for their seat, and rendering the
 * local player in both places would put two elements under one anchor name, which the
 * registry resolves by silently keeping whichever mounted last.
 *
 * Bonuses sit next to loose tokens because together they are what decides affordability.
 */
export function PlayerPanel({
  player,
  name,
  theme,
  isActive,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
}) {
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const reserveAnchor = useAnchor(anchors.reserve(player.seat));
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));

  const tokens = TOKEN_COLORS.filter((c) => player.tokens[c] > 0);
  const bonuses = GEM_COLORS.filter((c) => player.bonuses[c] > 0);

  return (
    <div
      className={`flex flex-col gap-1 rounded-lg border-2 px-2 py-1.5 transition ${
        isActive ? "border-amber-400 bg-amber-50/95 shadow-md shadow-amber-500/20" : "border-stone-300/70 bg-white/85"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold text-stone-800">{name}</span>
        <span className="shrink-0 rounded-full bg-stone-800 px-1.5 py-0.5 text-[10px] font-bold text-white">
          {player.points}
        </span>
      </div>

      {/* loose tokens */}
      <div
        ref={tokensAnchor}
        className="flex min-h-[16px] flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] font-semibold text-stone-700"
      >
        {tokens.length === 0 && <span className="text-stone-400">no tokens</span>}
        {tokens.map((c) => (
          <span key={c} className="inline-flex items-center gap-0.5">
            <GemIcon theme={theme} color={c} size={11} />
            {player.tokens[c]}
          </span>
        ))}
      </div>

      {/* permanent card bonuses - the opponent's engine, as a count rather than a stack */}
      {bonuses.length > 0 && (
        <div
          ref={tableauAnchor}
          className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-stone-200 pt-1 text-[10px] text-stone-600"
        >
          {bonuses.map((c) => (
            <span key={c} className="inline-flex items-center gap-0.5" title={`${player.bonuses[c]} ${c} bonus`}>
              <GemIcon theme={theme} color={c} size={11} />
              <span className="font-bold">{player.bonuses[c]}</span>
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <div ref={reserveAnchor} className="flex min-h-[8px] min-w-[8px] gap-1">
          {player.reserved.map((r, i) =>
            r.hidden ? <HiddenReservedCard key={`hidden-${i}`} theme={theme} tier={r.tier} /> : null,
          )}
        </div>
        <span className="shrink-0 text-[10px] text-stone-500">
          {player.purchased.length}c{player.nobles.length > 0 ? ` · ${player.nobles.length}n` : ""}
        </span>
      </div>
    </div>
  );
}
