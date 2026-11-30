import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type Card as EngineCard, type Tier } from "@splendor/engine";
import { motion } from "motion/react";
import { GemIcon, TokenPip } from "./GemIcon.js";

export function DevCard({
  card,
  theme,
  canReserve = false,
  canBuy = false,
  affordable = false,
  onReserve,
  onBuy,
}: {
  readonly card: EngineCard;
  readonly theme: ThemePack;
  readonly canReserve?: boolean;
  readonly canBuy?: boolean;
  /** Whether the viewing seat could afford this card right now, regardless of whose turn it
   *  is - lets a player plan ahead while watching an opponent's turn, not just on their own. */
  readonly affordable?: boolean;
  readonly onReserve?: () => void;
  readonly onBuy?: () => void;
}) {
  const frame = theme.tiers[card.tier];
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.85 }}
      transition={{ duration: 0.25 }}
      className="flex w-28 shrink-0 flex-col gap-1"
    >
      <div
        className={`flex h-40 w-28 flex-col justify-between rounded-lg border-2 p-1.5 shadow-md transition-shadow ${
          affordable ? "ring-2 ring-emerald-400/70" : ""
        }`}
        style={{ background: theme.cardFace, borderColor: frame.border }}
      >
        <div className="flex items-center justify-between">
          <GemIcon theme={theme} color={card.bonus} size={22} />
          {card.points > 0 && <span className="text-lg font-bold text-stone-700">{card.points}</span>}
        </div>
        <div className="flex flex-col gap-0.5">
          {GEM_COLORS.filter((c) => card.cost[c] > 0).map((c) => (
            <TokenPip key={c} theme={theme} color={c} count={card.cost[c]} />
          ))}
        </div>
      </div>
      {(canReserve || canBuy) && (
        <div className="flex gap-1">
          {canReserve && (
            <button
              onClick={onReserve}
              className="flex-1 rounded bg-stone-700 px-1 py-1 text-[11px] font-semibold text-white hover:bg-stone-600"
            >
              Reserve
            </button>
          )}
          {canBuy && (
            <button
              onClick={onBuy}
              className="flex-1 rounded bg-emerald-700 px-1 py-1 text-[11px] font-semibold text-white hover:bg-emerald-600"
            >
              Buy
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}

export function CardBack({
  theme,
  tier,
  count,
  onReserve,
  canReserve = false,
}: {
  readonly theme: ThemePack;
  readonly tier: Tier;
  readonly count: number;
  readonly onReserve?: () => void;
  readonly canReserve?: boolean;
}) {
  const frame = theme.tiers[tier];
  return (
    <div className="flex w-28 shrink-0 flex-col gap-1">
      <div
        className="flex h-40 w-28 flex-col items-center justify-center gap-1 rounded-lg border-2 font-serif text-white"
        style={{ background: frame.border, borderColor: frame.border }}
      >
        <span className="text-3xl font-bold">{frame.label}</span>
        <span className="text-xs opacity-90">{count} left</span>
      </div>
      {canReserve && count > 0 && (
        <button
          onClick={onReserve}
          className="rounded bg-stone-700 px-1 py-1 text-[11px] font-semibold text-white hover:bg-stone-600"
        >
          Reserve blind
        </button>
      )}
    </div>
  );
}

/** A reserved card belonging to another seat: face down, tier visible, identity secret. */
export function HiddenReservedCard({ theme, tier }: { readonly theme: ThemePack; readonly tier: Tier }) {
  const frame = theme.tiers[tier];
  return (
    <div
      className="flex h-16 w-11 shrink-0 items-center justify-center rounded border-2 font-serif text-xs font-bold text-white"
      style={{ background: frame.border, borderColor: frame.border }}
      title={`Tier ${frame.label} card, reserved`}
    >
      {frame.label}
    </div>
  );
}
