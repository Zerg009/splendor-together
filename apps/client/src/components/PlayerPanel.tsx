import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { useAnchor } from "../lib/anchors.js";
import { anchors } from "../lib/flight.js";
import { HiddenReservedCard } from "./DevCard.js";
import { GemIcon } from "./GemIcon.js";

/** A reserved card you own: small, but clickable to select it for purchase. */
function OwnReservedCard({
  theme,
  cardId,
  buyable,
  selected,
  onSelect,
}: {
  readonly theme: ThemePack;
  readonly cardId: string;
  readonly buyable: boolean;
  readonly selected: boolean;
  readonly onSelect?: () => void;
}) {
  const card = cardById(cardId);
  const frame = theme.tiers[card.tier];
  return (
    <button
      type="button"
      onClick={onSelect}
      disabled={onSelect === undefined}
      title={`Reserved: tier ${frame.label} ${card.bonus}${card.points > 0 ? `, ${card.points} pt` : ""}`}
      className={`flex h-10 w-7 shrink-0 flex-col items-center justify-between rounded border p-0.5 transition
        ${selected ? "ring-2 ring-amber-400" : buyable ? "ring-2 ring-emerald-400" : ""}
        ${onSelect !== undefined ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default"}`}
      style={{ background: theme.cardFace, borderColor: frame.border }}
    >
      <GemIcon theme={theme} color={card.bonus} size={10} />
      {card.points > 0 && <span className="text-[9px] font-bold text-stone-700">{card.points}</span>}
    </button>
  );
}

/**
 * One player's holdings, compact enough that four of them stack in the board's side column
 * without pushing anything off screen. Bonuses (permanent discounts) are shown next to loose
 * tokens because together they are what decides whether you can afford a card.
 */
export function PlayerPanel({
  player,
  name,
  theme,
  isActive,
  isMe,
  buyableReservedIds,
  selectedReservedId,
  onSelectReserved,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
  readonly isMe: boolean;
  readonly buyableReservedIds?: ReadonlySet<string>;
  readonly selectedReservedId?: string | null;
  readonly onSelectReserved?: (cardId: string) => void;
}) {
  const tokens = TOKEN_COLORS.filter((c) => player.tokens[c] > 0);
  const bonuses = GEM_COLORS.filter((c) => player.bonuses[c] > 0);

  // Flight endpoints. Tokens, reserves and purchased cards each land in a different part of
  // this panel, so each gets its own anchor rather than everything aiming at the panel itself.
  const tokensAnchor = useAnchor(anchors.tokens(player.seat));
  const reserveAnchor = useAnchor(anchors.reserve(player.seat));
  const tableauAnchor = useAnchor(anchors.tableau(player.seat));

  return (
    <div
      className={`flex flex-col gap-1 rounded-lg border-2 px-2 py-1.5 transition ${
        isActive ? "border-amber-400 bg-amber-50/95 shadow-md shadow-amber-500/20" : "border-stone-300/70 bg-white/85"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs font-semibold text-stone-800">
          {name}
          {isMe ? " (you)" : ""}
        </span>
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

      {/* permanent card bonuses */}
      {bonuses.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t border-stone-200 pt-1 text-[10px] text-stone-600">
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
            r.hidden ? (
              <HiddenReservedCard key={`hidden-${i}`} theme={theme} tier={r.tier} />
            ) : (
              <OwnReservedCard
                key={r.cardId}
                theme={theme}
                cardId={r.cardId}
                buyable={buyableReservedIds?.has(r.cardId) ?? false}
                selected={selectedReservedId === r.cardId}
                {...(onSelectReserved !== undefined ? { onSelect: () => onSelectReserved(r.cardId) } : {})}
              />
            ),
          )}
        </div>
        <span ref={tableauAnchor} className="shrink-0 text-[10px] text-stone-500">
          {player.purchased.length}c
          {player.nobles.length > 0 ? ` · ${player.nobles.length}n` : ""}
        </span>
      </div>
    </div>
  );
}
