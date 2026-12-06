import type { ThemePack } from "@splendor/art";
import { TOKEN_COLORS, type Card as EngineCard, type GemColor, type TokenCount } from "@splendor/engine";
import { AnimatePresence, motion } from "motion/react";
import type { PaymentBreakdown, PaymentChoice } from "../lib/payment.js";
import type { Shortfall, TurnOption, TurnPrompt } from "../lib/turnPrompt.js";
import { GemIcon } from "./GemIcon.js";

/*
 * This banner predates "The Counting House" vocabulary - it sat unused until `PhoneBoard.tsx`
 * picked it up for the sticky top-of-screen status strip a player asked for, which is the first
 * time anyone actually saw its old generic Tailwind colours (emerald for "yours", amber for
 * "urgent") next to the rest of the app's candle/oxblood/smoke palette. Matched to `CARD_TONE`
 * (ActionCard, below) rather than invented fresh, so the two agree on what each tone means.
 */
const TONE_STYLES: Record<TurnPrompt["tone"], string> = {
  idle: "bg-[var(--smoke)]/90 text-[var(--ink)]",
  yours: "bg-[var(--candle)] text-[var(--ink)]",
  urgent: "bg-[var(--oxblood)] text-[var(--cream)]",
};

const SIZE_STYLES = {
  compact: { body: "px-2 py-0.5", text: "text-xs" },
  normal: { body: "px-3 py-1.5", text: "text-sm" },
  // The desktop floating duplicate (`Board.tsx`) moved below the baize's dashed "stitching"
  // hairline, into the open felt, and a user asked for it "at least 1.5x" bigger once it had
  // the room - text-2xl/px-4 py-2 was the first attempt, but read as too big once seen live;
  // one step down on both the text size and the padding still reads clearly larger than
  // `normal` (1.25rem/20px vs 0.875rem/14px) without dominating the board.
  large: { body: "px-3 py-1.5", text: "text-xl" },
} as const;

/**
 * The one-line "here is what you can do" banner, built from legal actions only.
 *
 * `headlineOnly` drops the options/hint spans, keeping just the tone chrome and the headline -
 * for the desktop floating duplicate (`Board.tsx`) a user asked to show only whose turn it is,
 * not what they can do with it (that detail already lives in the rail's full `ActionCard`, right
 * below it). `PhoneBoard`'s sticky top bar is the other caller and still wants the full version,
 * so this stays opt-in rather than becoming the only behaviour.
 *
 * `size` picks from `SIZE_STYLES` above; `PhoneBoard` always wants `"normal"` (the default).
 */
export function ActionPrompt({
  prompt,
  headlineOnly = false,
  size = "normal",
}: {
  readonly prompt: TurnPrompt;
  readonly headlineOnly?: boolean;
  readonly size?: keyof typeof SIZE_STYLES;
}) {
  const sizing = SIZE_STYLES[size];
  return (
    <div className={`flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5 rounded-lg ${sizing.body} ${TONE_STYLES[prompt.tone]}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={prompt.headline}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.15 }}
          className={`font-bold ${sizing.text}`}
        >
          {prompt.headline}
        </motion.span>
      </AnimatePresence>
      {!headlineOnly && prompt.options.length > 0 && (
        <span className="text-xs opacity-90">{prompt.options.map((o) => o.label).join(" · ")}</span>
      )}
      {!headlineOnly && prompt.hint !== undefined && <span className="text-xs italic opacity-80">{prompt.hint}</span>}
    </div>
  );
}

/**
 * The three tones a turn can be in, named the way the design names them: **smoke** while
 * someone else decides, **candle** while it's genuinely your move, **oxblood** when the game
 * will not advance until you act (a forced discard, a noble to choose). All three now draw the
 * same two-part shape - a header bar over a body - rather than only oxblood getting one; the
 * design puts the headline (and, on your own turn, who it passes to next) on its own strip for
 * every tone, not only the most urgent one.
 */
/**
 * All three tones share the same opaque parchment body (`.parchment-surface`, applied on the
 * card root) - only the border and header bar change colour. `yours` used to tint the body
 * itself with `bg-[var(--candle)]/25`, a translucent fill that read as "no background at all"
 * once it sat over the rail's own dark leather rather than a light page behind it; every tone
 * draws on the same solid paper now.
 */
const CARD_TONE: Record<TurnPrompt["tone"], { border: string; bar: string; barText: string }> = {
  idle: {
    border: "border-[var(--cream-2)]/70",
    bar: "bg-[var(--ink)]/10",
    barText: "text-[var(--ink)]/70",
  },
  yours: {
    border: "border-[var(--candle)]",
    bar: "bg-[var(--candle)]",
    barText: "text-[var(--ink)]",
  },
  urgent: {
    border: "border-[var(--oxblood)]",
    bar: "bg-[var(--oxblood)]",
    barText: "text-[var(--cream)]",
  },
};

export interface SelectedCardActions {
  readonly card: EngineCard;
  /** Present when buying is legal right now; carries the exact tokens that would be spent. */
  readonly payment: TokenCount | null;
  /** What's still missing when `payment` is null, so the panel can spell out "need 2 more ruby"
   *  instead of a bare "can't afford" - the same figure the card's own hover badge already uses. */
  readonly shortfall: Shortfall | null;
  /** Your prestige and your bonus count in this card's own colour, both *before* buying it, so
   *  the panel can show the delta ("8 → 11", "2 → 3") rather than just the result. */
  readonly prestigeBefore: number;
  readonly bonusBefore: number;
  /** How many gems you're holding right now, for "N of your M gems" - M is this, N is however
   *  much `payment`/`breakdown` actually spends. */
  readonly tokensHeld: number;
  /** The per-colour gem/gold split behind `payment`, for the "1 gold for emerald" line - null
   *  exactly when `payment` is, since there's nothing to break down for a card you can't buy. */
  readonly breakdown: PaymentBreakdown | null;
  readonly canReserve: boolean;
  /** Why reserving isn't offered, when it isn't. */
  readonly reserveBlockedReason: string | null;
  readonly onBuy: () => void;
  readonly onReserve: () => void;
  readonly onCancel: () => void;
  /** Colours where gold could genuinely substitute the player's own gem. Empty = no choice. */
  readonly paymentChoices: readonly PaymentChoice[];
  readonly payWithGold: ReadonlySet<GemColor>;
  readonly onTogglePayWithGold: (colour: GemColor) => void;
}

/**
 * One colour's gem-or-gold toggle: "1 ruby — your ruby / gold instead." Two buttons rather
 * than a single switch, so both options and which one is current are visible without having
 * to remember what the other state looks like.
 */
function PayWithGoldToggle({
  theme,
  choice,
  usingGold,
  onToggle,
}: {
  readonly theme: ThemePack;
  readonly choice: PaymentChoice;
  readonly usingGold: boolean;
  readonly onToggle: () => void;
}) {
  const optionClass = (active: boolean): string =>
    `rounded px-1.5 py-0.5 text-[11px] font-semibold transition ${
      active ? "bg-[var(--gilt)] text-[var(--ink)]" : "bg-black/20 text-white/70 hover:bg-black/30"
    }`;
  return (
    <div className="flex items-center gap-1.5 text-xs text-white/90">
      <span className="inline-flex items-center gap-1">
        {choice.need} <GemIcon theme={theme} color={choice.colour} size={12} />
      </span>
      <button type="button" onClick={() => usingGold && onToggle()} className={optionClass(!usingGold)}>
        your {choice.colour}
      </button>
      <button type="button" onClick={() => !usingGold && onToggle()} className={optionClass(usingGold)}>
        gold instead
      </button>
    </div>
  );
}

/**
 * "YOU PAY · 6 of your 7 gems" with a chip per colour actually spent - a plain gem chip for
 * whatever came from your own stock, a gilt one annotated "for emerald" wherever gold is
 * standing in for a colour, whether you deliberately diverted it there or simply didn't hold
 * enough of the gem to begin with.
 */
function PaymentBreakdownView({
  theme,
  breakdown,
  tokensHeld,
}: {
  readonly theme: ThemePack;
  readonly breakdown: PaymentBreakdown;
  readonly tokensHeld: number;
}) {
  const totalPaid = TOKEN_COLORS.reduce((n, c) => n + breakdown.tokens[c], 0);
  return (
    <div className="flex flex-col gap-1 rounded bg-black/10 px-2 py-1.5">
      <div className="flex items-center justify-between text-[10px] text-[var(--ink)]/70">
        <span className="ch-label">you pay</span>
        <span>
          {totalPaid} of your {tokensHeld} gems
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {breakdown.perColour.map((part) => (
          <span key={part.colour} className="inline-flex items-center gap-1">
            {part.fromGem > 0 && (
              <span className="inline-flex items-center gap-0.5 text-xs text-[var(--ink)]">
                <GemIcon theme={theme} color={part.colour} size={13} />
                {part.fromGem}
              </span>
            )}
            {part.fromGold > 0 && (
              <span className="inline-flex items-center gap-0.5 rounded bg-[var(--gilt)]/30 px-1 py-0.5 text-xs text-[var(--ink)]">
                <GemIcon theme={theme} color="gold" size={13} />
                {part.fromGold} for {part.colour}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * The icon in front of each turn-option bullet, picked from `option.kind` rather than parsed out
 * of its text - a user pointed at a reference design where each line of guidance carries its own
 * glyph (a filled check for buying, the gems themselves for taking, a card-back for reserving)
 * instead of the flat "▸" triangle every line used to share, which was a real part of why the
 * panel "looks pretty empty" next to that reference. No emoji anywhere in this app (specs/07),
 * so these are small hand-drawn SVGs rather than a Unicode card-back/checkmark glyph.
 */
function TurnOptionIcon({ theme, option }: { readonly theme: ThemePack; readonly option: TurnOption }) {
  switch (option.kind) {
    case "buy":
      return (
        <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" className="shrink-0">
          <circle cx={12} cy={12} r={11} fill="var(--gilt)" />
          <path d="M7 12.5l3.2 3.2L17 8.5" stroke="var(--ink)" strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "takeDifferent":
    case "takeTwo":
      return (
        <span className="inline-flex shrink-0 items-center gap-0.5">
          {(option.colors ?? []).slice(0, 3).map((c, i) => (
            <GemIcon key={`${c}-${i}`} theme={theme} color={c} size={14} />
          ))}
        </span>
      );
    case "reserve":
      return (
        <svg viewBox="0 0 24 24" width={16} height={18} aria-hidden="true" className="shrink-0">
          <rect x={3} y={1.5} width={18} height={21} rx={3} fill="var(--leather)" stroke="var(--gilt)" strokeWidth={1.3} />
          <circle cx={9} cy={12} r={1.6} fill="var(--gilt)" />
          <circle cx={15} cy={12} r={1.6} fill="var(--gilt)" />
        </svg>
      );
    case "pass":
      return (
        <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true" className="shrink-0">
          <path
            d="M4 12h15M13 6l6 6-6 6"
            stroke="var(--ink)"
            strokeOpacity={0.7}
            strokeWidth={2.2}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

/** A gem still missing from a shortfall, as "need 2 more ⬟" rather than a bare count. */
function ShortfallLine({ theme, shortfall }: { readonly theme: ThemePack; readonly shortfall: Shortfall }) {
  const colours = Object.entries(shortfall.byColor).filter(([, n]) => (n ?? 0) > 0) as [GemColor, number][];
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-1">
      need
      {colours.map(([c, n]) => (
        <span key={c} className="inline-flex items-center gap-0.5">
          {n} <GemIcon theme={theme} color={c} size={11} />
        </span>
      ))}
    </span>
  );
}

/**
 * The single place actions are confirmed, and the panel the rest of the rail defers to. One
 * frame (the same tone chrome `CARD_TONE` always drew) whose body switches between: a card
 * selected for purchase/reserve, gems mid-draft, or - the default - the plain bulleted guidance
 * `describeTurn` already produces, with a Pass button appended whenever it's legal. Card-selected
 * and draft states only ever arise on your own turn with a real action pending, which is exactly
 * the "yours" tone's territory, so no separate styling is needed for them.
 *
 * This replaces the old split between a narrow `ActionCard` (guidance only) and a full-width
 * `ActionBar` (everything else) - the design puts all of it in one place, in the rail, under your
 * own seat, not spread across a second strip at the bottom of the whole screen.
 */
export function ActionCard({
  theme,
  prompt,
  selected,
  draft,
  onClearDraft,
  canPass,
  onPass,
  disabled,
}: {
  readonly theme: ThemePack;
  readonly prompt: TurnPrompt;
  readonly selected: SelectedCardActions | null;
  readonly draft: readonly GemColor[];
  readonly onClearDraft: () => void;
  readonly canPass: boolean;
  readonly onPass: () => void;
  readonly disabled: boolean;
}) {
  const tone = CARD_TONE[prompt.tone];

  const bodyKey = selected !== null ? `selected:${selected.card.id}` : draft.length > 0 ? "draft" : "idle";
  // The "Or:" footer in the selected-card body reuses the same legal-action phrasing the idle
  // body shows, minus "buy a card" - you're already looking at buying one, so repeating that
  // here would just be noise.
  const orOptions = prompt.options.filter((o) => o.kind !== "buy");

  return (
    <div
      className={`action-card parchment-surface ch-body flex flex-col overflow-hidden rounded-lg border-2 shadow-lg ${tone.border}
        ${
          // specs/11: active player pulse, candle, 2.4s loop - the turn guidance panel is the
          // other place specs/07 calls out "your turn" as the candle tone, alongside the rail.
          prompt.tone === "yours" ? "[animation:candle_2.4s_ease-in-out_infinite]" : ""
        }`}
    >
      <div className={`flex items-center justify-between gap-2 px-3 py-1.5 ${tone.bar}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={prompt.headline}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className={`ch-label text-sm ${tone.barText}`}
          >
            {prompt.headline}
          </motion.span>
        </AnimatePresence>
        {prompt.passesTo !== undefined && (
          <span className={`shrink-0 text-[10px] ${tone.barText} opacity-80`}>one action, then it passes to {prompt.passesTo}</span>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={bodyKey}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.15 }}
          className="flex flex-col gap-1.5 px-3 pb-2 pt-1.5"
        >
          {selected !== null ? (
            <>
              <span className="ch-heading text-sm text-[var(--ink)]">
                {selected.payment !== null ? "Buy" : "Select"} this Tier {theme.tiers[selected.card.tier].label} card
              </span>

              <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink)]/80">
                {selected.card.points > 0 && (
                  <span>
                    +{selected.card.points} prestige ({selected.prestigeBefore} → {selected.prestigeBefore + selected.card.points})
                  </span>
                )}
                {selected.card.points > 0 && <span aria-hidden="true">·</span>}
                <span className="inline-flex items-center gap-1">
                  <GemIcon theme={theme} color={selected.card.bonus} size={11} />
                  {selected.card.bonus} bonus {selected.bonusBefore} → {selected.bonusBefore + 1}
                </span>
              </div>

              {/*
                Gold-vs-gem, one toggle per colour that genuinely offers a choice. Shown above the
                breakdown rather than inside it, since it is information about the payment Buy is
                about to make, not a second control competing with it - toggling one changes what
                Buy will do, it never submits anything by itself.
              */}
              {selected.payment !== null && selected.paymentChoices.length > 0 && (
                <div className="flex flex-col gap-1 rounded bg-black/10 px-2 py-1.5">
                  {selected.paymentChoices.map((choice) => (
                    <PayWithGoldToggle
                      key={choice.colour}
                      theme={theme}
                      choice={choice}
                      usingGold={selected.payWithGold.has(choice.colour)}
                      onToggle={() => selected.onTogglePayWithGold(choice.colour)}
                    />
                  ))}
                </div>
              )}

              {selected.payment !== null && selected.breakdown !== null && (
                <PaymentBreakdownView theme={theme} breakdown={selected.breakdown} tokensHeld={selected.tokensHeld} />
              )}

              {selected.payment !== null ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={selected.onBuy}
                  className="flex w-full items-center justify-center gap-1.5 rounded bg-[var(--gilt)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:brightness-105 disabled:opacity-50"
                >
                  ✓ Buy
                </button>
              ) : (
                <div className="flex w-full flex-col items-center gap-0.5 rounded bg-black/10 px-2 py-1.5 text-center text-xs text-[var(--ink)]/70">
                  <span>Can't afford this yet</span>
                  {selected.shortfall !== null && <ShortfallLine theme={theme} shortfall={selected.shortfall} />}
                </div>
              )}

              {selected.canReserve ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={selected.onReserve}
                  className="flex w-full items-center justify-center gap-1.5 rounded bg-[var(--cream)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] hover:brightness-95 disabled:opacity-50"
                >
                  Reserve <span className="font-normal opacity-70">+1 gold</span>
                </button>
              ) : (
                selected.reserveBlockedReason !== null && (
                  <div className="w-full rounded bg-black/10 px-2 py-1 text-center text-[11px] text-[var(--ink)]/70">
                    {selected.reserveBlockedReason}
                  </div>
                )
              )}

              <button
                type="button"
                onClick={selected.onCancel}
                className="text-center text-xs font-semibold text-[var(--ink)]/60 hover:text-[var(--ink)]"
              >
                Cancel
              </button>

              {orOptions.length > 0 && (
                <p className="border-t border-[var(--cream-2)]/60 pt-1.5 text-[10px] leading-snug text-[var(--ink)]/60">
                  <span className="ch-label">or:</span> {orOptions.map((o) => o.label).join(" · ")}
                </p>
              )}
            </>
          ) : draft.length > 0 ? (
            <>
              <span className="inline-flex flex-wrap items-center gap-1 text-xs font-semibold text-[var(--ink)]">
                Taking
                {draft.map((c, i) => (
                  <GemIcon key={`${c}-${i}`} theme={theme} color={c} size={14} />
                ))}
              </span>
              <button
                type="button"
                onClick={onClearDraft}
                className="w-full rounded bg-black/10 px-2 py-1 text-xs font-semibold text-[var(--ink)]/80 hover:bg-black/20"
              >
                Clear
              </button>
            </>
          ) : (
            <>
              {prompt.options.length > 0 && (
                <ul className="flex flex-col gap-1.5">
                  {prompt.options.map((option) => (
                    <li key={option.kind} className="flex items-center gap-2 rounded bg-black/[0.06] px-1.5 py-1">
                      <TurnOptionIcon theme={theme} option={option} />
                      <span className="text-sm leading-snug text-[var(--ink)]">
                        <span className="font-bold">{option.label[0]?.toUpperCase()}{option.label.slice(1)}</span>
                        {option.detail !== undefined && <span className="text-[var(--ink)]/70"> — {option.detail}</span>}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {prompt.hint !== undefined && (
                <p
                  className={`text-[11px] italic leading-snug ${
                    prompt.options.length > 0 ? "border-t border-[var(--cream-2)]/70 pt-1.5" : ""
                  } text-[var(--ink)]/60`}
                >
                  {prompt.hint}
                </p>
              )}

              {canPass && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onPass}
                  className="w-full rounded bg-[var(--ink)] px-3 py-3 text-xs font-bold text-[var(--cream)] hover:brightness-110 disabled:opacity-50"
                >
                  Pass
                </button>
              )}
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
