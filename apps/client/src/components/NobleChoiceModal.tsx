import type { ThemePack } from "@splendor/art";
import { nobleById } from "@splendor/engine";
import { motion } from "motion/react";
import { nobleArtUrl } from "../lib/artPack.js";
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
  const headline = nobleIds.length === 2 ? "Two nobles want to visit" : `${nobleIds.length} nobles want to visit`;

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
        className="w-full max-w-lg overflow-hidden rounded-xl border-2 border-[var(--oxblood)] shadow-2xl"
      >
        <div className="ch-label flex items-center gap-1.5 bg-[var(--oxblood)] px-4 py-1.5 text-xs text-[var(--cream)]">
          <span aria-hidden="true">⚠</span>
          Choose a noble
        </div>

        <div className="ch-body bg-[var(--parchment)] p-4">
          <h2 className="ch-heading mb-1 text-xl text-[var(--ink)]">{headline}</h2>
          <p className="mb-4 text-sm text-[var(--ink)]/70">
            Only one may visit per turn. The other{nobleIds.length > 2 ? "s stay" : " stays"} on the table for anyone
            to earn.
          </p>

          <div className="flex flex-wrap justify-center gap-4">
            {nobleIds.map((id) => {
              const noble = nobleById(id);
              const art = nobleArtUrl(noble);
              return (
                <div key={id} className="flex w-32 flex-col items-center gap-2">
                  <NobleTile
                    noble={noble}
                    theme={theme}
                    selectable
                    {...(art !== undefined ? { artUrl: art } : {})}
                    onSelect={() => onChoose(id)}
                  />
                  <button
                    type="button"
                    onClick={() => onChoose(id)}
                    className="w-full rounded px-2 py-1.5 text-xs font-bold text-[var(--ink)] hover:brightness-105"
                    style={{ background: "var(--gilt)" }}
                  >
                    Welcome {noble.name}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
