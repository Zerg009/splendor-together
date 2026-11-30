import type { ThemePack } from "@splendor/art";
import { TOKEN_COLORS, type TokenColor, type TokenCount } from "@splendor/engine";
import { motion } from "motion/react";
import { useState } from "react";
import { GemIcon } from "./GemIcon.js";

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
  const ready = total === mustDiscard;

  function adjust(color: TokenColor, delta: 1 | -1): void {
    setPicked((prev) => {
      const next = prev[color] + delta;
      if (next < 0 || next > tokens[color]) return prev;
      if (delta > 0 && total >= mustDiscard) return prev;
      return { ...prev, [color]: next };
    });
  }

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
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl"
      >
        <h2 className="mb-1 text-lg font-bold text-stone-800">Discard down to 10</h2>
        <p className="mb-4 text-sm text-stone-600">
          Choose {mustDiscard} token{mustDiscard === 1 ? "" : "s"} to return to the bank ({total}/{mustDiscard} picked).
        </p>
        <div className="mb-4 flex flex-col gap-2">
          {TOKEN_COLORS.filter((c) => tokens[c] > 0).map((c) => (
            <div key={c} className="flex items-center justify-between rounded border border-stone-200 px-2 py-1.5">
              <span className="flex items-center gap-2 text-sm">
                <GemIcon theme={theme} color={c} size={18} />
                {c} ({tokens[c]} held)
              </span>
              <span className="flex items-center gap-2">
                <button
                  onClick={() => adjust(c, -1)}
                  disabled={picked[c] === 0}
                  className="h-7 w-7 rounded bg-stone-200 font-bold text-stone-700 disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-5 text-center font-semibold">{picked[c]}</span>
                <button
                  onClick={() => adjust(c, 1)}
                  disabled={picked[c] >= tokens[c] || total >= mustDiscard}
                  className="h-7 w-7 rounded bg-stone-200 font-bold text-stone-700 disabled:opacity-40"
                >
                  +
                </button>
              </span>
            </div>
          ))}
        </div>
        <button
          disabled={!ready || disabled}
          onClick={() => onSubmit(picked)}
          className="w-full rounded bg-emerald-700 py-2 font-semibold text-white disabled:opacity-40"
        >
          Confirm discard
        </button>
      </motion.div>
    </motion.div>
  );
}
