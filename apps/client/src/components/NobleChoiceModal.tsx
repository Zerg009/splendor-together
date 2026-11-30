import type { ThemePack } from "@splendor/art";
import { nobleById } from "@splendor/engine";
import { motion } from "motion/react";
import { NobleTile } from "./NobleTile.js";

/** A visit can't be refused, but with two nobles qualifying at once, the player picks one. */
export function NobleChoiceModal({
  theme,
  nobleIds,
  onChoose,
}: {
  readonly theme: ThemePack;
  readonly nobleIds: readonly string[];
  readonly onChoose: (nobleId: string) => void;
}) {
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
        className="w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl"
      >
        <h2 className="mb-1 text-lg font-bold text-stone-800">Two nobles wish to visit</h2>
        <p className="mb-4 text-sm text-stone-600">Choose which one joins your court.</p>
        <div className="flex justify-center gap-3">
          {nobleIds.map((id) => (
            <NobleTile key={id} noble={nobleById(id)} theme={theme} selectable onSelect={() => onChoose(id)} />
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
