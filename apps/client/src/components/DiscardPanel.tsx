import type { ThemePack } from "@splendor/art";
import { TOKEN_COLORS, type TokenColor, type TokenCount } from "@splendor/engine";
import { motion } from "motion/react";
import { useState } from "react";
import { GemIcon, GemImage } from "./GemIcon.js";

/** Forces discarding down to the token limit: pick exactly `mustDiscard` tokens, then submit. */
export function DiscardPanel({
  theme,
  tokens,
  mustDiscard,
  onSubmit,
  disabled,
}: {
  readonly theme: ThemePack;
  readonly tokens: TokenCount;
  readonly mustDiscard: number;
  readonly onSubmit: (discard: TokenCount) => void;
  readonly disabled: boolean;
}) {
  const [picked, setPicked] = useState<Record<TokenColor, number>>({
    diamond: 0,
    sapphire: 0,
    emerald: 0,
    ruby: 0,
    onyx: 0,
    gold: 0,
  });

  const total = TOKEN_COLORS.reduce((n, c) => n + picked[c], 0);
  const held = TOKEN_COLORS.reduce((n, c) => n + tokens[c], 0);
  const ready = total === mustDiscard;

  function adjust(color: TokenColor, delta: 1 | -1): void {
    setPicked((prev) => {
      const next = prev[color] + delta;
      if (next < 0 || next > tokens[color]) return prev;
      if (delta > 0 && total >= mustDiscard) return prev;
      return { ...prev, [color]: next };
    });
  }

  const returning = TOKEN_COLORS.filter((c) => picked[c] > 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/50 p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="w-full max-w-md overflow-hidden rounded-xl border-2 border-[var(--oxblood)] shadow-2xl"
      >
        <div className="ch-label flex items-center gap-1.5 bg-[var(--oxblood)] px-4 py-1.5 text-xs text-[var(--cream)]">
          <span aria-hidden="true">⚠</span>
          Return {mustDiscard} gem{mustDiscard === 1 ? "" : "s"} to end your turn
        </div>

        <div className="ch-body bg-[var(--parchment)] p-4">
          <h2 className="ch-heading mb-1 text-xl text-[var(--ink)]">
            You hold {held} — the limit is {held - mustDiscard}
          </h2>
          <p className="mb-3 text-sm text-[var(--ink)]/70">
            Choose which gems go back to the bank. This can't be skipped; everyone waits on it.
          </p>

          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TOKEN_COLORS.filter((c) => tokens[c] > 0).map((c) => (
              <div
                key={c}
                className="flex items-center gap-1.5 rounded-lg border border-[var(--cream-2)] bg-[var(--cream)] px-2 py-1.5"
              >
                <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--cream-2)] bg-[var(--parchment)]">
                  <GemImage theme={theme} color={c} size={22} />
                  <span className="ch-numeral absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--ink)] text-[9px] text-[var(--cream)]">
                    {tokens[c]}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => adjust(c, -1)}
                  disabled={picked[c] === 0}
                  className="h-6 w-6 shrink-0 rounded bg-[var(--parchment)] font-bold text-[var(--ink)] hover:brightness-95 disabled:opacity-40"
                >
                  −
                </button>
                <span className="ch-numeral w-4 shrink-0 text-center text-sm text-[var(--ink)]">
                  {picked[c] > 0 ? picked[c] : "○"}
                </span>
                <button
                  type="button"
                  onClick={() => adjust(c, 1)}
                  disabled={picked[c] >= tokens[c] || total >= mustDiscard}
                  className="h-6 w-6 shrink-0 rounded bg-[var(--parchment)] font-bold text-[var(--ink)] hover:brightness-95 disabled:opacity-40"
                >
                  +
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-[var(--ink)]/70">
              {returning.length === 0 ? (
                "Nothing picked yet"
              ) : (
                <>
                  Returning{" "}
                  {returning.map((c) => (
                    <span key={c} className="mr-1 inline-flex items-center gap-0.5 font-semibold">
                      <GemIcon theme={theme} color={c} size={12} />
                      {picked[c]}
                    </span>
                  ))}
                  · keeping {held - total}
                </>
              )}
            </p>
            <button
              type="button"
              disabled={!ready || disabled}
              onClick={() => onSubmit(picked)}
              className="shrink-0 rounded px-4 py-2 text-sm font-bold text-[var(--ink)] disabled:opacity-40"
              style={{ background: "var(--gilt)" }}
            >
              Return {mustDiscard} gem{mustDiscard === 1 ? "" : "s"}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
