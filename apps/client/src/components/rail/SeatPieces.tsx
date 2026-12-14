/**
 * Your own progress toward the game's actual win condition: an arc filling in as `value`
 * approaches `target`, with the raw number large in the centre since that's what you're
 * actually tracking turn to turn, and "of 15" small underneath for context.
 */
export function ProgressRing({ value, target, size = 56 }: { readonly value: number; readonly target: number; readonly size?: number }) {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(243 231 201 / 0.25)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--gilt)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="ch-numeral text-lg leading-none text-[var(--cream)]">{value}</span>
        <span className="ch-label text-[7px] leading-none text-[var(--cream)]/60">of {target}</span>
      </div>
    </div>
  );
}

/** A seat's prestige, the number a game is actually won on - large, with a small-caps label
 *  underneath rather than beside it, so it reads as a figure first and a label second. `k` is
 *  the opponent row's own scale (docs/OPPONENT_ROW_V2.md: 30px numeral / 10px caption at k=1). */
export function PrestigeNumeral({ points, k = 1 }: { readonly points: number; readonly k?: number }) {
  return (
    <div className="flex shrink-0 flex-col items-center" style={{ minWidth: Math.round(34 * k) }}>
      <span className="ch-numeral leading-none text-[var(--ink)]" style={{ fontSize: Math.round(30 * k) }}>
        {points}
      </span>
      <span className="ch-label leading-none text-[var(--ink)]/60" style={{ fontSize: Math.max(10, Math.round(10 * k)) }}>
        prestige
      </span>
    </div>
  );
}

/** A seat's identity: a flat-coloured circle carrying just its first initial. Colour is keyed
 *  on seat index (see `lib/seatColour.ts`), not drawn from the name, so it survives a rename.
 *  Used by the chat log, game-over standings and the phone top bar - everywhere a seat's
 *  identity shows up outside the opponent row/sheet, which use the wax-seal look (`WaxSeal`)
 *  below instead. */
export function SeatAvatar({ name, colour }: { readonly name: string; readonly colour: string }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className="ch-numeral flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[9px] text-[var(--cream)]"
      style={{ background: colour }}
    >
      {initial}
    </span>
  );
}

/** A seat's identity on the opponent row and its details sheet: a wax-seal disc (radial red-wax
 *  gradient + a pressed-in highlight ring) carrying the first initial, per
 *  docs/OPPONENT_ROW_V2.md/reference/lib.py's `wax()`. `colour` is the same per-seat accent
 *  `SeatAvatar` uses - here it's the gradient's mid-stop rather than a flat fill. */
export function WaxSeal({ name, colour, size }: { readonly name: string; readonly colour: string; readonly size: number }) {
  const initial = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden="true"
      className="ch-heading grid shrink-0 place-items-center rounded-full"
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 35% 30%, #c0503f 0%, ${colour} 55%, #4e130c 100%)`,
        boxShadow: `0 0 0 2px rgba(78,19,12,.5), 0 2px 3px rgba(0,0,0,.4), inset 0 0 0 ${Math.max(2, Math.round(size * 0.09))}px rgba(255,210,180,.18)`,
        fontSize: Math.round(size * 0.5),
        lineHeight: 1,
        color: "#fbe9d2",
      }}
    >
      {initial}
    </span>
  );
}

/** A zero, per the shape grammar: a dashed outline, never a written "0". Defaults to the
 *  ledger's small size; the gems-in-hand row asks for a larger one of its own. */
export function EmptyCell({ round, size = 14 }: { readonly round: boolean; readonly size?: number | string }) {
  return (
    <span
      aria-hidden="true"
      className={`block border border-dashed border-[var(--ink)]/30 ${round ? "rounded-full" : "rounded-[3px]"}`}
      style={{ width: size, height: size }}
    />
  );
}

