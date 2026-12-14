import type { ThemePack } from "@splendor/art";
import { GEM_COLORS, type Card as EngineCard, type Tier } from "@splendor/engine";
import { motion } from "motion/react";
import type { CSSProperties } from "react";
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
 *
 * The box-shadow/transform pairs are the handoff's own `--card-buy`/`--card-selected` tokens
 * (specs/06), used literally rather than approximated with Tailwind ring utilities - those
 * compose a single flat ring, while the tokens are each a layered composite (rim + glow +
 * drop shadow) that a `ring-*` class can't reproduce.
 *
 * `CARD_RIM` is the card's own stock edge (specs/06: "inset 2px cream + 1px dark edge, so
 * cards separate on the baize like card stock") - present in every state, not an affordance
 * signal, so it's prepended to whichever state shadow applies rather than switched on its own.
 * It replaces the old per-tier `border-2` (`frame.border`): the handoff doesn't vary this rim by
 * tier, and tier is already legible from row position and the deck's own pips (specs/08).
 */
const CARD_RIM = "inset 0 0 0 2px #efe2c2, inset 0 0 0 3px rgba(0,0,0,.45)";

function stateStyle(affordance: CardAffordance, selected: boolean): CSSProperties {
  if (selected) return { boxShadow: `${CARD_RIM}, var(--card-selected)`, transform: "var(--lift-selected)" };
  if (affordance === "buyable") return { boxShadow: `${CARD_RIM}, var(--card-buy)`, transform: "var(--lift-buy)" };
  return { boxShadow: `${CARD_RIM}, var(--card-neutral)` };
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
 * "Still need" replaces the seal whenever a card is out of reach - the one other corner badge a
 * card ever shows, so it and the seal never compete for the same spot. Deliberately not gated on
 * `dimmed` (unlike the painting's own desaturate): `dimmed` only triggers once `judging` does (at
 * least one *other* card is buyable right now - see `affordanceOf`), which read as the badge
 * "only showing on the first buyable card" to a user turning this preference on to see shortfalls
 * generally, not just during a buy/buy comparison. `shortfall !== null` alone already implies the
 * card is genuinely unaffordable (`missingGems` returns null once it isn't), so this never
 * collides with `Seal`, which only ever renders for buyable/affordable.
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

/**
 * A hover-only supplement to `StillNeed`'s persistent corner badge, for a user who found that
 * corner easy to miss and asked for something closer to where they're already looking. Floats
 * above the card, in the outer `motion.div` rather than inside the button's own
 * `overflow-hidden` face - the whole point is to sit clear of the card, not clip into it.
 * Desktop only (`.shortfall-tooltip`, styles.css's `(hover: hover)` rule): there's no pointer to
 * hover with on a touchscreen, and the corner badge already covers that case there.
 */
function ShortfallTooltip({ theme, shortfall }: { readonly theme: ThemePack; readonly shortfall: Shortfall }) {
  const colours = GEM_COLORS.filter((c) => (shortfall.byColor[c] ?? 0) > 0);
  return (
    <div className="shortfall-tooltip pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2">
      <div className="parchment-surface flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--gilt)]/70 px-2.5 py-1.5 text-xs text-[var(--ink)] shadow-lg">
        <span className="ch-label text-[10px] opacity-70">you're missing</span>
        {colours.map((c) => (
          <span key={c} className="inline-flex items-center gap-0.5 font-semibold">
            <GemIcon theme={theme} color={c} size={13} />
            {shortfall.byColor[c]}
          </span>
        ))}
      </div>
      {/* A small downward tail, so the bubble visibly belongs to the card beneath it rather
          than reading as an unrelated floating label. */}
      <div className="-mt-1 mx-auto h-2 w-2 rotate-45 border-b border-r border-[var(--gilt)]/70 bg-[var(--parchment)]" />
    </div>
  );
}

export function DevCard({
  card,
  theme,
  affordance,
  selected = false,
  interactive = false,
  shortfall = null,
  showShortfallBadge = false,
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
  /** What you still lack, shown on hover and (optionally) the corner badge. Null when you can
   *  afford the card. */
  readonly shortfall?: Shortfall | null;
  /**
   * Whether the persistent `StillNeed` corner badge shows at all - a user preference
   * (`lib/preferences.ts`), off by default now that `ShortfallTooltip` (hover, always on)
   * carries the same information. `shortfall` itself still has to be passed either way: the
   * tooltip reads it independently of this flag.
   */
  readonly showShortfallBadge?: boolean;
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
  /* specs/06 -> Semantics: "Tier II card, 2 prestige, diamond bonus, costs ruby 5, onyx 3". */
  const costLabel = costs.map((c) => `${c} ${card.cost[c]}`).join(", ");
  const accessibleName =
    `Tier ${frame.label} card, ${card.points} prestige, ${card.bonus} bonus` +
    (costLabel.length > 0 ? `, costs ${costLabel}` : "");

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
      // specs/11: "replacement flips in - 420ms" (was 340ms). The spec's own 200ms-into-the-
      // flight start offset isn't applied: every DevCard mount plays this flip, including the
      // very first board render, where a flat 200ms delay would just be 200ms of looking at an
      // empty market for no benefit - and this component has no way yet to tell "a refill" apart
      // from "the board just mounted."
      transition={{ duration: 0.42, ease: "easeOut" }}
      className={`dev-card relative ${interactive ? "cursor-pointer" : ""}`}
    >
      <button
        type="button"
        disabled={!interactive}
        onClick={onSelect}
        aria-label={accessibleName}
        aria-disabled={affordance === "unaffordable" && !selected ? true : undefined}
        aria-pressed={selected}
        className={`dev-card-face relative flex h-full w-full flex-col overflow-hidden rounded-lg text-left transition
          ${interactive ? "hover:-translate-y-1 focus-visible:-translate-y-1 focus-visible:outline-none" : "cursor-default"}`}
        style={{ background: theme.cardFace, ...stateStyle(affordance, selected) }}
      >
        {/* The illustration, full bleed behind everything. Dimming an illustrated card is a
            desaturate rather than an overlay: a scrim is invisible over a dark painting,
            whereas draining the colour out of it is unmistakable at any card size. The exact
            filter is specs/06's own `--dim-art` token. */}
        {hasArt && (
          <img
            src={artUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover transition"
            style={dimmed ? { filter: "var(--dim-art)" } : undefined}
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
        <div className="card-header-band card-points relative z-[1] flex items-center justify-between gap-[2cqh] px-[5cqh]">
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
            Bottom right, opposite the costs, so neither ever has to share its corner.
            `showShortfallBadge` off (the default) just falls through to `Seal`, which already
            renders nothing for an unaffordable card on its own - no separate "badge disabled"
            branch needed. */}
        <div className="absolute bottom-[4cqh] right-[4cqh] z-[1]">
          {showShortfallBadge && shortfall !== null ? (
            <StillNeed theme={theme} shortfall={shortfall} />
          ) : (
            <Seal affordance={affordance} />
          )}
        </div>
      </button>
      {/* Not gated on `dimmed`, deliberately: `dimmed` only triggers once `judging` does (at
          least one *other* card is buyable right now - see affordanceOf), which read as the
          tooltip "not working" to a user hovering a card at a moment nothing at all is
          affordable yet. Hovering any card you can't currently afford should always say why. */}
      {shortfall !== null && <ShortfallTooltip theme={theme} shortfall={shortfall} />}
    </motion.div>
  );
}

/**
 * How many offset sheets show behind the deck's top card (specs/08: ">12 -> 3, 5-12 -> 2,
 * 1-4 -> 1"), separate from `stackDepth` in TokenBank.tsx - gem piles and card decks don't
 * share thresholds, and keeping two one-line functions is clearer than one parameterised by a
 * step table only one caller ever varies.
 */
function deckStackDepth(count: number): number {
  if (count > 12) return 3;
  if (count >= 5) return 2;
  if (count >= 1) return 1;
  return 0;
}

/** An empty deck: specs/08 "dashed outline, 'Tier I deck empty', not clickable." */
function EmptyDeck({ label }: { readonly label: string }) {
  return (
    <div className="dev-card relative flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-white/25 text-center">
      <span className="ch-label text-[9cqh] leading-tight text-white/60">Tier {label} deck empty</span>
    </div>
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
  const depth = deckStackDepth(count);

  if (depth === 0) {
    return (
      <div ref={anchorRef}>
        <EmptyDeck label={frame.label} />
      </div>
    );
  }

  return (
    <div className="dev-card relative" ref={anchorRef}>
      {/* The sheets behind the top card - specs/08's "stack of 1-3 sheets... depending on how
          many cards remain," offset by a constant cqh step so it reads at any card size. */}
      {Array.from({ length: depth - 1 }, (_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="absolute inset-0 rounded-lg border-2"
          style={{
            transform: `translate(${(i + 1) * 2.5}cqh, ${(i + 1) * 2.5}cqh)`,
            background: frame.border,
            borderColor: frame.border,
            zIndex: -i - 1,
          }}
        />
      ))}
      <button
        type="button"
        disabled={!interactive}
        onClick={onSelect}
        aria-label={`Tier ${frame.label} deck, ${count} cards left. Reserve the top card blind.`}
        title="Reserve blind · +1 gold"
        className={`relative flex h-full w-full flex-col items-center justify-end overflow-hidden rounded-lg border-2 transition
          ${selected ? "ring-4 ring-amber-400" : ""}
          ${interactive ? "cursor-pointer hover:-translate-y-1 focus-visible:-translate-y-1 focus-visible:outline-none focus-visible:[box-shadow:var(--card-focus)]" : "cursor-default"}`}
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

/**
 * The deck, as a horizontal button rather than a card-shaped stack - specs/05: "Decks leave the
 * row on phones to buy back width." Same capability as `CardBack` (reserve the top card blind),
 * different shape: a tiny card-back thumbnail, the count, and the same "reserve blind" hint
 * `CardBack` only offers as a hover tooltip - there's no hover on phones, so it's always visible
 * text here instead.
 */
export function DeckButton({
  theme,
  tier,
  count,
  interactive = false,
  onSelect,
}: {
  readonly theme: ThemePack;
  readonly tier: Tier;
  readonly count: number;
  readonly interactive?: boolean;
  readonly onSelect?: () => void;
}) {
  const frame = theme.tiers[tier];
  const back = backArtUrl(tier);
  const anchorRef = useAnchor(anchors.deck(tier));

  if (count <= 0) {
    return (
      <div className="flex min-h-11 items-center justify-center rounded-lg border-2 border-dashed border-white/25 px-3 text-center">
        <span className="ch-label text-xs text-white/60">Tier {frame.label} deck empty</span>
      </div>
    );
  }

  return (
    <button
      ref={anchorRef}
      type="button"
      disabled={!interactive}
      onClick={onSelect}
      aria-label={`Tier ${frame.label} deck, ${count} cards left. Reserve the top card blind.`}
      className={`flex min-h-11 items-center gap-2 rounded-lg border-2 px-2 py-1 text-left transition
        ${interactive ? "cursor-pointer hover:brightness-110" : "cursor-default opacity-80"}`}
      style={{ background: frame.border, borderColor: frame.border }}
    >
      <span className="relative block h-11 w-8 shrink-0 overflow-hidden rounded">
        {back !== undefined && <img src={back} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      </span>
      <span className="ch-body text-sm text-white/90">
        {count} in deck · <span className="font-semibold">reserve blind</span>
      </span>
    </button>
  );
}

/** An empty slot left behind once a tier's deck is exhausted. */
export function EmptySlot() {
  return <div className="dev-card rounded-lg border-2 border-dashed border-white/20" />;
}

/**
 * A reserved card belonging to another seat: face down, tier shown as dots, identity secret.
 *
 * `width` replaced a fixed `h-7 w-5` once docs/OPPONENT_ROW_V2.md needed this same thumbnail at
 * two more sizes (11px wide in the opponent row, 22px with a "tier III" caption in its details
 * sheet) - the old fixed size's own 7:10 aspect (28/20) is kept exactly, just parametrized.
 * `caption` adds that tier label underneath, for the sheet only.
 */
export function HiddenReservedCard({
  theme,
  tier,
  width = 20,
  caption = false,
}: {
  readonly theme: ThemePack;
  readonly tier: Tier;
  readonly width?: number;
  readonly caption?: boolean;
}) {
  const frame = theme.tiers[tier];
  const back = backArtUrl(tier);
  const height = Math.round(width * 1.4);
  const card = (
    <div
      // Solid black border (was the tier's own frame colour) - once the real deck-back art
      // fills the thumbnail edge to edge, a tier-coloured border reads as part of that art
      // rather than as the card's own edge; a user asked for a solid outline specifically so
      // gem/card thumbnails never blend into whatever is behind them.
      className="relative flex shrink-0 items-center justify-center gap-0.5 overflow-hidden rounded border border-black"
      style={{ width, height, background: frame.border }}
      title={`Tier ${frame.label} card, reserved`}
    >
      {/* The real deck-back art, same as `CardBack`/`DeckButton` use - a user asked for this
          to read as "the tier's own deck," not an abstract colour block with dots. */}
      {back !== undefined && <img src={back} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
      <div className="relative z-[1] flex gap-0.5">
        {Array.from({ length: tier }, (_, i) => (
          <span key={i} className="block h-1 w-1 rounded-full bg-white/90" />
        ))}
      </div>
    </div>
  );
  if (!caption) return card;
  return (
    <span className="flex flex-col items-center gap-0.5">
      {card}
      <span className="ch-label text-[10px] text-[var(--ink)]/70">tier {frame.label}</span>
    </span>
  );
}
