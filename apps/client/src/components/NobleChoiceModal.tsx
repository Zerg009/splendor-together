import type { ThemePack } from "@splendor/art";
import { nobleById } from "@splendor/engine";
import { useState } from "react";
import { nobleArtUrl } from "../lib/artPack.js";
import { DialogShell } from "./DialogShell.js";
import { NobleTile } from "./NobleTile.js";

/**
 * A visit can't be refused, but with two nobles qualifying at once, the player picks one.
 *
 * specs/10: a `role="radiogroup"` of big (176px) tiles - arrow keys move which one is
 * `selected`, Enter confirms it, and there's one shared "Welcome <name>" primary button for
 * whichever is currently selected, rather than the old one-button-per-tile layout (which had no
 * real selection state at all - clicking anywhere on a tile chose it immediately).
 */
export function NobleChoiceModal({
  theme,
  nobleIds,
  onChoose,
}: {
  readonly theme: ThemePack;
  readonly nobleIds: readonly string[];
  readonly onChoose: (nobleId: string) => void;
}) {
  const [selected, setSelected] = useState(nobleIds[0] ?? null);
  const selectedNoble = selected !== null ? nobleById(selected) : null;
  const headline = nobleIds.length === 2 ? "Two nobles want to visit" : `${nobleIds.length} nobles want to visit`;

  function move(delta: 1 | -1): void {
    const i = selected === null ? 0 : nobleIds.indexOf(selected);
    const next = (i + delta + nobleIds.length) % nobleIds.length;
    setSelected(nobleIds[next] ?? null);
  }

  return (
    <DialogShell labelId="noble-choice-title" tone="urgent" header="Choose a noble" maxWidthClassName="max-w-2xl">
      <h2 id="noble-choice-title" className="ch-heading mb-1 text-xl text-[var(--ink)]">
        {headline}
      </h2>
      <p className="mb-4 text-sm text-[var(--ink)]/70">
        Only one may visit per turn. The other{nobleIds.length > 2 ? "s stay" : " stays"} on the table for anyone to
        earn.
      </p>

      <div
        role="radiogroup"
        aria-labelledby="noble-choice-title"
        className="mb-4 flex flex-wrap justify-center gap-4"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            e.preventDefault();
            move(1);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            e.preventDefault();
            move(-1);
          } else if (e.key === "Enter" && selected !== null) {
            e.preventDefault();
            onChoose(selected);
          }
        }}
      >
        {nobleIds.map((id) => {
          const noble = nobleById(id);
          const art = nobleArtUrl(noble);
          return (
            <div key={id} className="flex flex-col items-center gap-2" style={{ width: 176 }}>
              <NobleTile
                noble={noble}
                theme={theme}
                compact
                selectable
                selected={selected === id}
                {...(art !== undefined ? { artUrl: art } : {})}
                onSelect={() => setSelected(id)}
              />
              <span className="ch-body text-xs font-semibold text-[var(--ink)]">{noble.name}</span>
              <span className="ch-label text-[10px] text-[var(--ink)]/60">+{noble.points} prestige</span>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={selectedNoble === null}
        onClick={() => selected !== null && onChoose(selected)}
        className="w-full rounded px-3 py-2.5 text-sm font-bold text-[var(--ink)] hover:brightness-105 disabled:opacity-50"
        style={{ background: "var(--gilt)" }}
      >
        Welcome {selectedNoble?.name ?? ""}
      </button>
    </DialogShell>
  );
}
