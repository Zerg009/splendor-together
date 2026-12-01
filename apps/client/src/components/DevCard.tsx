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
  /** Illustration for this card, from `lib/artPack.ts`. Optional throughout: a card with no
   *  art renders on the plain face, which is how the whole board looked before M7. */
  readonly artUrl?: string;
  readonly onSelect?: () => void;
}) {
  const frame = theme.tiers[card.tier];
  const dimmed = affordance === "unaffordable" && !selected;
  const anchorRef = useAnchor(anchors.card(card.id));
  const hasArt = artUrl !== undefined;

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
        {/* The illustration, full bleed behind everything. Dimming an illustrated card is a
            desaturate rather than an overlay: a 25% scrim is invisible over a dark painting,
            whereas draining the colour out of it is unmistakable at any card size. */}
        {hasArt && (
          <img
            src={artUrl}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover transition
              ${dimmed ? "grayscale-[0.85] brightness-[0.6]" : ""}`}
          />
        )}

        {/* Scrims, only over art: the stats need a dark ground to stay legible, and a gradient
            keeps the painting visible rather than boxing it in the way a solid band would. */}
        {hasArt && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[30cqh] bg-gradient-to-b from-black/70 via-black/25 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[42cqh] bg-gradient-to-t from-black/85 via-black/50 to-transparent" />
          </>
        )}

        {/* Shade rather than fade on a bare card: lowering the whole card's opacity would let
            the green felt show through and make it read as broken instead of out of reach. */}
        {dimmed && !hasArt && <div className="pointer-events-none absolute inset-0 z-10 bg-stone-800/25" />}

        {/* header: the permanent bonus this card grants, and its prestige */}
        <div
          className={`card-points relative z-[1] flex items-start justify-between px-[5cqh] pt-[5cqh]
            ${hasArt ? "card-ink" : ""}`}
        >
          {/* Over art the gem sits in a light chip - the same device the printed card uses,
              and the only thing that keeps the near-black onyx silhouette visible on a dark
              painting without abandoning the colourblind-safe shapes. */}
          <span className={hasArt ? "rounded-md bg-white/85 p-[2cqh] leading-none" : "leading-none"}>
            <GemIcon theme={theme} color={card.bonus} size="1.1em" />
          </span>
          {/* Over art the numeral gets its own dark pill, matching the cost pips below. It used
              to float with only the scrim and a text-shadow behind it, which measured fine on
              dark paintings and failed on a pale limestone one at 2.80:1. Backing it means no
              future illustration can break it, and it costs nothing on the dark ones. */}
          {card.points > 0 && (
            <span
              className={`font-bold leading-none ${
                hasArt ? "rounded-md bg-black/60 px-[4cqh] py-[2cqh] text-white" : "text-stone-700"
              }`}
            >
              {card.points}
            </span>
          )}
        </div>

        {/* spacer: the art is absolutely positioned, so this just pushes the cost strip down */}
        <div className="min-h-0 flex-1" />

        {/* cost strip */}
        <div
          className={`card-pip relative z-[1] flex flex-wrap items-center gap-[2cqh] px-[4cqh] py-[3cqh]
            ${hasArt ? "" : "bg-white/70"}`}
        >
          {GEM_COLORS.filter((c) => card.cost[c] > 0).map((c) => (
            <TokenPip
              key={c}
              theme={theme}
              color={c}
              count={card.cost[c]}
              size="1.1em"
              className="text-[1em]"
              tone={hasArt ? "onArt" : "onPaper"}
            />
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
