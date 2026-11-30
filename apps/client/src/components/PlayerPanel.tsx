import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, TOKEN_COLORS, cardById } from "@splendor/engine";
import type { RedactedPlayer } from "@splendor/protocol";
import { HiddenReservedCard } from "./DevCard.js";
import { GemIcon, TokenPip } from "./GemIcon.js";

/** A compact face-up reserved card: enough to recognise and buy, without a full-size card. */
function OwnReservedCard({
  theme,
  cardId,
  canBuy,
  onBuy,
}: {
  readonly theme: ThemePack;
  readonly cardId: string;
  readonly canBuy: boolean;
  readonly onBuy?: () => void;
}) {
  const card = cardById(cardId);
  const frame = theme.tiers[card.tier];
  return (
    <div
      className="flex h-16 w-11 shrink-0 flex-col items-center justify-between rounded border-2 p-0.5"
      style={{ background: theme.cardFace, borderColor: frame.border }}
    >
      <div className="flex w-full items-center justify-between">
        <GemIcon theme={theme} color={card.bonus} size={11} />
        {card.points > 0 && <span className="text-[10px] font-bold text-stone-700">{card.points}</span>}
      </div>
      {canBuy && (
        <button
          onClick={onBuy}
          className="w-full rounded bg-emerald-700 py-0.5 text-[9px] font-semibold text-white hover:bg-emerald-600"
        >
          Buy
        </button>
      )}
    </div>
  );
}

export function PlayerPanel({
  player,
  name,
  theme,
  isActive,
  isMe,
  onBuyReserved,
  legalReservedCardIds,
}: {
  readonly player: RedactedPlayer;
  readonly name: string;
  readonly theme: ThemePack;
  readonly isActive: boolean;
  readonly isMe: boolean;
  readonly onBuyReserved?: (cardId: string) => void;
  readonly legalReservedCardIds?: ReadonlySet<string>;
}) {
  return (
    <div
      className={`flex flex-col gap-2 rounded-lg border-2 p-2 ${
        isActive ? "border-amber-400 bg-amber-50/90" : "border-stone-300 bg-white/80"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold text-stone-800">
          {name}
          {isMe ? " (you)" : ""}
        </span>
        <span className="shrink-0 rounded-full bg-stone-800 px-2 py-0.5 text-xs font-bold text-white">
          {player.points} pt
        </span>
      </div>

      <div className="flex flex-wrap gap-1">
        {TOKEN_COLORS.map((c) =>
          player.tokens[c] > 0 ? <TokenPip key={c} theme={theme} color={c} count={player.tokens[c]} /> : null,
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 text-[11px] text-stone-600">
        {GEM_COLORS.map((c) =>
          player.bonuses[c] > 0 ? (
            <span key={c} className="inline-flex items-center gap-0.5">
              <GemIcon theme={theme} color={c} size={11} />
              {player.bonuses[c]}
            </span>
          ) : null,
        )}
      </div>

      {player.reserved.length > 0 && (
        <div className="flex gap-1">
          {player.reserved.map((r, i) =>
            r.hidden ? (
              <HiddenReservedCard key={`hidden-${i}`} theme={theme} tier={r.tier} />
            ) : (
              <OwnReservedCard
                key={r.cardId}
                theme={theme}
                cardId={r.cardId}
                canBuy={legalReservedCardIds?.has(r.cardId) ?? false}
                onBuy={() => onBuyReserved?.(r.cardId)}
              />
            ),
          )}
        </div>
      )}

      <div className="text-[11px] text-stone-500">
        {player.purchased.length} card{player.purchased.length === 1 ? "" : "s"} · {player.nobles.length} noble
        {player.nobles.length === 1 ? "" : "s"}
      </div>
    </div>
  );
}
