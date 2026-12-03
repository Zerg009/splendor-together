import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type Card as EngineCard, type Tier } from "@splendor/engine";
import { motion } from "motion/react";
import { useAnchor } from "../lib/anchors.js";
import { backArtUrl } from "../lib/artPack.js";
import { anchors } from "../lib/flight.js";
import type { CardAffordance, Shortfall } from "../lib/turnPrompt.js";
import { CostDisc, GemIcon, GemImage } from "./GemIcon.js";

export type { CardAffordance };

/**
 * Gilt is the one colour in this palette that means "you can act" - the design reserves it
 * for exactly that, so every afford-signal on a card runs through it rather than a separate
 * green. Selected adds ink on top of the gilt (a double rim) and a candle glow, since
 * selecting a card is also what puts you on your own turn's action.
 *
 * Ring alone used to carry every state, and a 2px ring at 45% opacity next to one at full
 * opacity reads as "roughly the same card" from across the table - the design instead puts the
 * afford-signal on a seal badge (see `Seal` below) and reserves the rim/glow/lift for "buyable
 * now", so "affordable, not your turn" can stay visually quiet on purpose.
 */
function ringFor(affordance: CardAffordance, selected: boolean): string {
  if (selected) {
    return "ring-4 ring-[var(--gilt)] shadow-xl shadow-[var(--candle)]/50 outline outline-2 outline-offset-[-6px] outline-[var(--ink)]/70 -translate-y-2";
  }
  if (affordance === "buyable") return "ring-2 ring-[var(--gilt)] shadow-lg shadow-[var(--candle)]/45 -translate-y-[3px]";
  return "";
}

/**
 * The corner mark the design calls a seal: solid gilt with a dark check when the card is
 * buyable this instant, a hollow gilt ring with a gilt check when you could afford it but it
 * isn't your move - "you can plan ahead without the board competing for attention," per the
 * design's own note. Drawn nowhere else, so a glance at this one corner answers "can I buy it."
 */
function Seal({ affordance }: { readonly affordance: CardAffordance }) {
  if (affordance === "buyable") {
    return (
      <span className="flex aspect-square w-[15cqh] items-center justify-center rounded-full bg-[var(--gilt)] text-[var(--ink)] shadow">
        <span className="text-[9cqh] leading-none">✓</span>
      </span>
    );
  }
  if (affordance === "affordable") {
    return (
      <span className="flex aspect-square w-[15cqh] items-center justify-center rounded-full border-2 border-[var(--gilt)] bg-black/20 text-[var(--gilt)]">
        <span className="text-[9cqh] leading-none">✓</span>
      </span>
    );
  }
  return null;
}

/**
 * "Still need" replaces the seal once a card is out of reach *and* that's worth saying (the
 * same `dimmed` condition the painting itself desaturates for) - the one other corner badge a
 * card ever shows, so it and the seal never compete for the same spot.
 */
function StillNeed({ theme, shortfall }: { readonly theme: ThemePack; readonly shortfall: Shortfall }) {
  const colours = GEM_COLORS.filter((c) => (shortfall.byColor[c] ?? 0) > 0);
  return (
    <span className="flex flex-col items-center gap-[1cqh] rounded bg-[var(--ink)]/90 px-[4cqh] py-[2cqh] text-[var(--cream)] shadow">
      <span className="ch-label text-[6cqh] leading-none opacity-80">still need</span>
      <span className="flex items-center gap-[2cqh]">
        {colours.map((c) => (
          <span key={c} className="flex items-center gap-[1cqh] text-[8cqh] leading-none">
            <GemIcon theme={theme} color={c} size="1em" />
            {shortfall.byColor[c]}
          </span>
        ))}
      </span>
    </span>
  );
}

export function DevCard({
  card,
  theme,
  affordance,
  selected = false,
  interactive = false,
  shortfall = null,
  artUrl,
  registerAnchor = true,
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
  /**
   * Whether this copy claims the card's flight anchor. A card can be drawn more than once -
   * a reserved thumbnail and the full-size preview of the same card - and the registry is a
   * Map keyed by anchor name, so a second copy would silently win and flights would start
   * from whichever mounted last. The persistent copy keeps the anchor; previews opt out.
   */
  readonly registerAnchor?: boolean;
  readonly onSelect?: () => void;
}) {
  const frame = theme.tiers[card.tier];
  const dimmed = affordance === "unaffordable" && !selected;
  const anchorRef = useAnchor(registerAnchor ? anchors.card(card.id) : undefined);
  const hasArt = artUrl !== undefined;
  const costs = GEM_COLORS.filter((c) => card.cost[c] > 0);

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
      className={`dev-card relative ${interactive ? "cursor-pointer" : ""}`}
    >
      <button
        type="button"
        disabled={!interactive}
        onClick={onSelect}
        aria-label={`Tier ${frame.label} ${card.bonus} card, ${card.points} points`}
        className={`relative flex h-full w-full flex-col overflow-hidden rounded-lg border-2 text-left transition
          ${ringFor(affordance, selected)}
          ${
            interactive
              ? "hover:-translate-y-1 focus-visible:-translate-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--cream)]"
              : "cursor-default"
          }`}
        style={{ background: theme.cardFace, borderColor: frame.border }}
      >
        {/* The illustration, full bleed behind everything. Dimming an illustrated card is a
            desaturate rather than an overlay: a scrim is invisible over a dark painting,
            whereas draining the colour out of it is unmistakable at any card size. */}
        {hasArt && (
          <img
            src={artUrl}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover transition
              ${dimmed ? "grayscale-[0.85] brightness-[0.6]" : ""}`}
          />
        )}

        {/* Shade rather than fade on a bare card: lowering the whole card's opacity would let
            the green felt show through and make it read as broken instead of out of reach. */}
        {dimmed && !hasArt && <div className="pointer-events-none absolute inset-0 z-10 bg-stone-800/25" />}

        {/*
          The printed card's light header band: prestige left, bonus gem right.
          This replaced a white numeral floating on a dark scrim and is strictly better - dark
          ink on an 85%-white band clears roughly 14:1 against *any* painting, bright or dark,
          so legibility stops depending on what was generated. The old floating numeral had
          measured 2.80:1 over a pale limestone scene.
        */}
        <div className="card-points relative z-[1] flex items-center justify-between gap-[2cqh] bg-[var(--parchment)]/90 px-[5cqh] py-[2cqh]">
          <span className="ch-numeral text-[var(--ink)]">{card.points > 0 ? card.points : ""}</span>
          {/* 1.45em, not 1.15em. The box was already most of the header band, but the
              stone inside it is letterboxed by `object-contain` and carries a small margin
              from the installer, so what you actually saw was far smaller than the box. */}
          <GemImage theme={theme} color={card.bonus} size="1.45em" />
        </div>

        {/* The art owns the middle; costs sit on top of it rather than in a band of their own. */}
        <div className="min-h-0 flex-1" />

        {/* A soft foot, so the discs sit on something and the card feels grounded. */}
        {hasArt && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[38cqh] bg-gradient-to-t from-black/55 to-transparent" />
        )}

        {/* Costs run down the lower left, the way the printed card stacks them. */}
        <div className="card-cost absolute bottom-[4cqh] left-[4cqh] z-[1] flex flex-col items-start gap-[2cqh]">
          {costs.map((c) => (
            <CostDisc key={c} theme={theme} color={c} count={card.cost[c]} className="text-[1em]" />
          ))}
        </div>

        {/* The corner mark: seal or "still need", never both - see `Seal`/`StillNeed` above.
            Bottom right, opposite the costs, so neither ever has to share its corner. */}
        <div className="absolute bottom-[4cqh] right-[4cqh] z-[1]">
          {dimmed && shortfall !== null ? (
            <StillNeed theme={theme} shortfall={shortfall} />
          ) : (
            <Seal affordance={affordance} />
          )}
        </div>
      </button>
    </motion.div>
  );
}

/** A deck: its back, and the tier as one, two or three dots exactly like the printed deck. */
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
  const back = backArtUrl(tier);
  return (
    <div className="dev-card" ref={anchorRef}>
      <button
        type="button"
        disabled={!interactive}
        onClick={onSelect}
        aria-label={`Tier ${frame.label} deck, ${count} cards left`}
        className={`relative flex h-full w-full flex-col items-center justify-end overflow-hidden rounded-lg border-2 transition
          ${selected ? "ring-4 ring-amber-400" : ""}
          ${interactive ? "cursor-pointer hover:-translate-y-1" : "cursor-default"}`}
        style={{ background: frame.border, borderColor: frame.border }}
      >
        {back !== undefined && <img src={back} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Tier as dots - one, two, three - which is how the physical deck marks itself. */}
        <div className="card-deck-dots relative z-[1] mb-[6cqh] flex gap-[3cqh]">
          {Array.from({ length: tier }, (_, i) => (
            <span key={i} className="block aspect-square w-[1em] rounded-full bg-white shadow" />
          ))}
        </div>
        <span className="card-deck-count relative z-[1] mb-[4cqh] text-white/85">{count} left</span>
      </button>
    </div>
  );
}

/** An empty slot left behind once a tier's deck is exhausted. */
export function EmptySlot() {
  return <div className="dev-card rounded-lg border-2 border-dashed border-white/20" />;
}

/** A reserved card belonging to another seat: face down, tier shown as dots, identity secret. */
export function HiddenReservedCard({ theme, tier }: { readonly theme: ThemePack; readonly tier: Tier }) {
  const frame = theme.tiers[tier];
  return (
    <div
      className="flex h-10 w-7 shrink-0 items-center justify-center gap-0.5 rounded border"
      style={{ background: frame.border, borderColor: frame.border }}
      title={`Tier ${frame.label} card, reserved`}
    >
      {Array.from({ length: tier }, (_, i) => (
        <span key={i} className="block h-1 w-1 rounded-full bg-white/90" />
      ))}
    </div>
  );
}
