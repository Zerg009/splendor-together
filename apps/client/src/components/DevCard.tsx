import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type Card as EngineCard, type Tier } from "@splendor/engine";
import { motion } from "motion/react";
import { useAnchor } from "../lib/anchors.js";
import { anchors } from "../lib/flight.js";
import type { CardAffordance, Shortfall } from "../lib/turnPrompt.js";
import { GemIcon, TokenPip } from "./GemIcon.js";

export type { CardAffordance };

function ringFor(affordance: CardAffordance, selected: boolean): string {
  if (selected) return "ring-4 ring-amber-400 shadow-xl shadow-amber-500/30";
  if (affordance === "buyable") return "ring-2 ring-emerald-400 shadow-lg shadow-emerald-500/40";
  if (affordance === "affordable") return "ring-2 ring-emerald-400/40";
  return "";
}

export function DevCard({
  card,
  theme,
  affordance,
  selected = false,
  interactive = false,
  shortfall = null,
  artUrl,
  onSelect,
}: {
  readonly card: EngineCard;
  readonly theme: ThemePack;
  readonly affordance: CardAffordance;
  readonly selected?: boolean;
  /** Whether clicking does anything - i.e. it's your turn and some action applies. */
  readonly interactive?: boolean;
  /** What you still lack, shown on hover/selection. Null when you can afford the card. */
  readonly shortfall?: Shortfall | null;
  /** Illustration for this card. Not wired yet - the art pack (M7) supplies these later, and
   *  the layout already reserves the slot so dropping art in needs no further change. */
  readonly artUrl?: string;
  readonly onSelect?: () => void;
}) {
  const frame = theme.tiers[card.tier];
  const dimmed = affordance === "unaffordable" && !selected;
  const anchorRef = useAnchor(anchors.card(card.id));

  return (
    // No `layout` animation here on purpose: it fights the percentage-height + aspect-ratio
    // sizing and makes cards jitter when a row refills. Row positions are fixed anyway.
    //
    // The enter animation is a flip, not a fade, because the only time a card enters an
    // established row is a refill off the deck - and a flip is what that looks like on a
    // table. Exit is quick and small: the flight layer draws the card actually travelling to
    // its new owner, so this just has to get out of its way.
    <motion.div
      ref={anchorRef}
      style={{ transformPerspective: 900 }}
      initial={{ rotateY: 90, opacity: 0, scale: 0.94 }}
      animate={{ rotateY: 0, opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.88, transition: { duration: 0.14 } }}
      transition={{ duration: 0.34, ease: "easeOut" }}
      className={`dev-card group relative ${interactive ? "cursor-pointer" : ""}`}
    >
      <button
        type="button"
        disabled={!interactive}
        onClick={onSelect}
        aria-label={`Tier ${frame.label} ${card.bonus} card, ${card.points} points`}
        className={`relative flex h-full w-full flex-col overflow-hidden rounded-lg border-2 text-left transition
          ${ringFor(affordance, selected)}
          ${interactive ? "hover:-translate-y-1 focus-visible:-translate-y-1 focus-visible:outline-none" : "cursor-default"}`}
        style={{ background: theme.cardFace, borderColor: frame.border }}
      >
        {/* Shade rather than fade: lowering the whole card's opacity would let the green felt
            show through and make it read as broken instead of merely out of reach. Kept light,
            because it now only appears alongside cards that *are* buyable. */}
        {dimmed && <div className="pointer-events-none absolute inset-0 z-10 bg-stone-800/25" />}
        {/* header: the permanent bonus this card grants, and its prestige */}
        <div className="card-points flex items-start justify-between px-[5cqh] pt-[5cqh]">
          <GemIcon theme={theme} color={card.bonus} size="1.1em" />
          {card.points > 0 && <span className="font-bold text-stone-700">{card.points}</span>}
        </div>

        {/* art slot - fills whatever space the header and cost strip leave over */}
        <div className="relative min-h-0 flex-1">
          {artUrl !== undefined && (
            <img src={artUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          )}
        </div>

        {/* cost strip, on a translucent backdrop so it stays legible over future artwork */}
        <div className="card-pip flex flex-wrap items-center gap-[2cqh] bg-white/70 px-[4cqh] py-[3cqh]">
          {GEM_COLORS.filter((c) => card.cost[c] > 0).map((c) => (
            <TokenPip key={c} theme={theme} color={c} count={card.cost[c]} size="1.1em" className="text-[1em]" />
          ))}
        </div>
      </button>

      {shortfall !== null && (
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-[14%] mx-auto w-fit rounded bg-stone-900/85 px-1.5 py-0.5
            text-[10px] font-semibold text-white transition-opacity
            ${selected ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}
        >
          need{" "}
          {GEM_COLORS.filter((c) => (shortfall.byColor[c] ?? 0) > 0).map((c) => (
            <span key={c} className="ml-0.5 inline-flex items-center gap-0.5">
              <GemIcon theme={theme} color={c} size={10} />
              {shortfall.byColor[c]}
            </span>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export function CardBack({
  theme,
  tier,
  count,
  interactive = false,
  selected = false,
  onSelect,
}: {
  readonly theme: ThemePack;
  readonly tier: Tier;
  readonly count: number;
  readonly interactive?: boolean;
  readonly selected?: boolean;
  readonly onSelect?: () => void;
}) {
  const frame = theme.tiers[tier];
  const anchorRef = useAnchor(anchors.deck(tier));
  return (
    <div className="dev-card" ref={anchorRef}>
      <button
        type="button"
        disabled={!interactive}
        onClick={onSelect}
        aria-label={`Tier ${frame.label} deck, ${count} cards left`}
        className={`flex h-full w-full flex-col items-center justify-center gap-[2cqh] rounded-lg border-2 font-serif text-white transition
          ${selected ? "ring-4 ring-amber-400" : ""}
          ${interactive ? "cursor-pointer hover:-translate-y-1" : "cursor-default"}`}
        style={{ background: frame.border, borderColor: frame.border }}
      >
        <span className="card-deck-label font-bold">{frame.label}</span>
        <span className="card-deck-count opacity-90">{count} left</span>
      </button>
    </div>
  );
}

/** An empty slot left behind once a tier's deck is exhausted. */
export function EmptySlot() {
  return <div className="dev-card rounded-lg border-2 border-dashed border-white/20" />;
}

/** A reserved card belonging to another seat: face down, tier visible, identity secret. */
export function HiddenReservedCard({ theme, tier }: { readonly theme: ThemePack; readonly tier: Tier }) {
  const frame = theme.tiers[tier];
  return (
    <div
      className="flex h-10 w-7 shrink-0 items-center justify-center rounded border font-serif text-[10px] font-bold text-white"
      style={{ background: frame.border, borderColor: frame.border }}
      title={`Tier ${frame.label} card, reserved`}
    >
      {frame.label}
    </div>
  );
}
