/** A seat's prestige, the number a game is actually won on - large, with a small-caps label
 *  underneath rather than beside it, so it reads as a figure first and a label second. */
export function PrestigeNumeral({ points }: { readonly points: number }) {
  return (
    <div className="flex shrink-0 flex-col items-center">
      <span className="ch-numeral text-3xl leading-none text-[var(--ink)]">{points}</span>
      <span className="ch-label text-[9px] leading-none text-[var(--ink)]/60">prestige</span>
    </div>
  );
}

/** A seat's identity: a coloured circle carrying just its first initial. Colour is keyed on
 *  seat index (see `lib/seatColour.ts`), not drawn from the name, so it survives a rename. */
export function SeatAvatar({ name, colour }: { readonly name: string; readonly colour: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className="ch-numeral flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] text-[var(--cream)]"
      style={{ background: colour }}
    >
      {initial}
    </span>
  );
}

/** "11 cards · 1 noble" - the one-line summary of how far along a seat is. */
export function CardsNobleLine({ cards, nobles }: { readonly cards: number; readonly nobles: number }) {
  return (
    <span className="ch-body text-[10px] text-[var(--ink)]/70">
      {cards} card{cards === 1 ? "" : "s"}
      {nobles > 0 ? ` · ${nobles} noble${nobles === 1 ? "" : "s"}` : ""}
    </span>
  );
}

/** A zero in the ledger, per the shape grammar: a dashed outline, never a written "0". */
export function EmptyCell({ round }: { readonly round: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`block h-[14px] w-[14px] border border-dashed border-[var(--ink)]/30 ${round ? "rounded-full" : "rounded-[3px]"}`}
    />
  );
}

/**
 * How many cards an opponent has reserved, as small filled marks rather than a bare number -
 * closer to the shape grammar's spirit of showing quantity as shapes. Identity stays hidden
 * (reserved cards are secret), so this is a count only, never a tier or colour.
 */
export function ReservedMarks({ count }: { readonly count: number }) {
  return (
    <span className="flex items-center gap-1.5 text-[10px] text-[var(--ink)]/60">
      <span className="ch-label text-[9px]">reserved</span>
      {count === 0 ? (
        <span>none</span>
      ) : (
        <span className="flex items-center gap-0.5">
          {Array.from({ length: count }, (_, i) => (
            <span key={i} aria-hidden="true" className="block h-[10px] w-[8px] rounded-[1px] bg-[var(--ink)]/50" />
          ))}
        </span>
      )}
    </span>
  );
}
