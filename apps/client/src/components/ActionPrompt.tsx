import type { ThemePack } from "@splendor/art";
import { TOKEN_COLORS, type Card as EngineCard, type GemColor, type TokenCount } from "@splendor/engine";
import { AnimatePresence, motion } from "motion/react";
import type { TurnPrompt } from "../lib/turnPrompt.js";
import { GemIcon } from "./GemIcon.js";

const TONE_STYLES: Record<TurnPrompt["tone"], string> = {
  idle: "bg-black/30 text-white/80",
  yours: "bg-emerald-600/90 text-white",
  urgent: "bg-amber-500/95 text-stone-900",
};

/** The one-line "here is what you can do" banner, built from legal actions only. */
export function ActionPrompt({ prompt }: { readonly prompt: TurnPrompt }) {
  return (
    <div className={`flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5 rounded-lg px-3 py-1.5 ${TONE_STYLES[prompt.tone]}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={prompt.headline}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.15 }}
          className="text-sm font-bold"
        >
          {prompt.headline}
        </motion.span>
      </AnimatePresence>
      {prompt.options.length > 0 && <span className="text-xs opacity-90">{prompt.options.join(" · ")}</span>}
      {prompt.hint !== undefined && <span className="text-xs italic opacity-80">{prompt.hint}</span>}
    </div>
  );
}

/** Heading colour per tone; the card itself stays cream so it reads as paper on the table. */
const CARD_TONE: Record<TurnPrompt["tone"], string> = {
  idle: "text-stone-500",
  yours: "text-emerald-800",
  urgent: "text-amber-700",
};

/**
 * The same prompt as a reference card lying on the table, rather than a banner across the top.
 *
 * It renders exactly what `describeTurn` returns - that function is pure and tested and stays
 * untouched - but as a list rather than a `·`-joined line, which is what makes it readable
 * down a narrow column. Every option still comes from `legalActions`, so an action the rules
 * do not currently allow is never printed here.
 */
export function ActionCard({ prompt }: { readonly prompt: TurnPrompt }) {
  return (
    <div className="action-card flex flex-col gap-1.5 rounded-lg border-2 border-stone-400/60 bg-[#fdf8ec] px-3 py-2 shadow-lg">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={prompt.headline}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 4 }}
          transition={{ duration: 0.15 }}
          className={`text-sm font-bold uppercase tracking-wide ${CARD_TONE[prompt.tone]}`}
        >
          {prompt.headline}
        </motion.span>
      </AnimatePresence>

      {prompt.options.length > 0 && (
        <ul className="flex flex-col gap-0.5 border-t border-stone-300/70 pt-1.5">
          {prompt.options.map((option) => (
            <li key={option} className="flex gap-1.5 text-xs leading-snug text-stone-700">
              <span aria-hidden="true" className="text-stone-400">
                ▸
              </span>
              <span>{option}</span>
            </li>
          ))}
        </ul>
      )}

      {prompt.hint !== undefined && (
        <p className="border-t border-stone-300/70 pt-1.5 text-[11px] italic leading-snug text-stone-500">
          {prompt.hint}
        </p>
      )}
    </div>
  );
}

/** Spells out a payment, e.g. "pays ⬟2 ●1 ★1", so there's no doubt what a purchase costs. */
function PaymentSummary({ theme, payment }: { readonly theme: ThemePack; readonly payment: TokenCount }) {
  const spent = TOKEN_COLORS.filter((c) => payment[c] > 0);
  if (spent.length === 0) return <span className="text-xs opacity-80">free</span>;
  return (
    <span className="inline-flex items-center gap-1 text-xs">
      {spent.map((c) => (
        <span key={c} className="inline-flex items-center gap-0.5">
          <GemIcon theme={theme} color={c} size={13} />
          {payment[c]}
        </span>
      ))}
    </span>
  );
}

export interface SelectedCardActions {
  readonly card: EngineCard;
  /** Present when buying is legal right now; carries the exact tokens that would be spent. */
  readonly payment: TokenCount | null;
  readonly canReserve: boolean;
  /** Why reserving isn't offered, when it isn't. */
  readonly reserveBlockedReason: string | null;
  readonly onBuy: () => void;
  readonly onReserve: () => void;
  readonly onCancel: () => void;
}

/**
 * The single place actions are confirmed. Replaces the per-card buttons, which cost ~90px of
 * vertical space and could not show a payment breakdown; routing everything through one bar
 * also means touch devices get the same affordances as a mouse.
 */
export function ActionBar({
  theme,
  selected,
  draft,
  onClearDraft,
  canPass,
  onPass,
  disabled,
}: {
  readonly theme: ThemePack;
  readonly selected: SelectedCardActions | null;
  readonly draft: readonly GemColor[];
  readonly onClearDraft: () => void;
  readonly canPass: boolean;
  readonly onPass: () => void;
  readonly disabled: boolean;
}) {
  const hasContent = selected !== null || draft.length > 0 || canPass;

  return (
    <div className="flex min-h-[3rem] shrink-0 flex-wrap items-center justify-center gap-2 rounded-lg bg-black/30 px-3 py-2">
      {!hasContent && (
        <span className="text-xs text-white/50">Select a card to buy or reserve it, or click gems to take them.</span>
      )}

      {draft.length > 0 && (
        <>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-white">
            Taking
            {draft.map((c, i) => (
              <GemIcon key={`${c}-${i}`} theme={theme} color={c} size={16} />
            ))}
          </span>
          <button
            type="button"
            onClick={onClearDraft}
            className="rounded bg-white/15 px-2 py-1 text-xs font-semibold text-white hover:bg-white/25"
          >
            Clear
          </button>
        </>
      )}

      {selected !== null && (
        <>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
            <GemIcon theme={theme} color={selected.card.bonus} size={16} />
            Tier {selected.card.tier}
            {selected.card.points > 0 && <span className="opacity-80">{selected.card.points} pt</span>}
          </span>

          {selected.payment !== null ? (
            <button
              type="button"
              disabled={disabled}
              onClick={selected.onBuy}
              className="inline-flex items-center gap-1.5 rounded bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-400 disabled:opacity-50"
            >
              Buy <PaymentSummary theme={theme} payment={selected.payment} />
            </button>
          ) : (
            <span className="rounded bg-white/10 px-2 py-1 text-xs text-white/60">Can't afford this yet</span>
          )}

          {selected.canReserve ? (
            <button
              type="button"
              disabled={disabled}
              onClick={selected.onReserve}
              className="rounded bg-stone-200 px-3 py-1.5 text-xs font-bold text-stone-800 hover:bg-white disabled:opacity-50"
            >
              Reserve <span className="font-normal opacity-70">+1 gold</span>
            </button>
          ) : (
            selected.reserveBlockedReason !== null && (
              <span className="rounded bg-white/10 px-2 py-1 text-xs text-white/60">{selected.reserveBlockedReason}</span>
            )
          )}

          <button
            type="button"
            onClick={selected.onCancel}
            className="rounded px-2 py-1 text-xs font-semibold text-white/70 hover:text-white"
          >
            Cancel
          </button>
        </>
      )}

      {canPass && selected === null && draft.length === 0 && (
        <button
          type="button"
          disabled={disabled}
          onClick={onPass}
          className="rounded bg-stone-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-600 disabled:opacity-50"
        >
          Pass turn
        </button>
      )}
    </div>
  );
}
