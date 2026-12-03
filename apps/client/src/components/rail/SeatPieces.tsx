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
