import type { ThemePack } from "@splendor/art";
import { cardById, nobleById } from "@splendor/engine";
import type { PlayerView } from "@splendor/protocol";
import { type TargetAndTransition, motion } from "motion/react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { AnchorRegistry, Spot } from "../lib/anchors.js";
import { cardArtUrl } from "../lib/artPack.js";
import {
  REDUCED_MOTION_DURATION,
  type Flight,
  type FlightBody,
  type FlightScene,
  pendingRange,
  planFlights,
} from "../lib/flight.js";
import { GemIcon } from "./GemIcon.js";

/**
 * The moving parts. Cards fly out of the row into the buyer's tableau, tokens arc between the
 * bank and the player panels, nobles walk over to whoever earned them.
 *
 * This is the one piece of the board that is deliberately *not* laid out: it is a fixed
 * overlay drawing throwaway copies of things, because a source and its destination live in
 * different parts of the tree (and the source is usually unmounted by then), so there is no
 * shared element for a layout animation to interpolate.
 */

export interface ResolvedFlight extends Flight {
  readonly origin: Spot;
  readonly size: { readonly w: number; readonly h: number };
  /**
   * The whole animation, built once here rather than during render. `motion` re-evaluates an
   * animation when its target prop changes, and a keyframe array built inline is a new array
   * on every render - and the board re-renders often while a flight is in the air (every
   * selection, every bank count, every chat line). A flight is immutable once it exists, so
   * nothing about it belongs in render; `FlightItem` is memoised for the same reason.
   */
  readonly keyframes: TargetAndTransition;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function bodySize(body: FlightBody, from: Spot): { readonly w: number; readonly h: number } {
  if (body.shape === "token") return { w: 26, h: 26 };
  // Cards and nobles fly at the size they left at, so the copy does not visibly pop.
  return {
    w: from.w > 8 ? Math.min(from.w, 130) : 72,
    h: from.h > 8 ? Math.min(from.h, 185) : 103,
  };
}

function resolve(flight: Flight, registry: AnchorRegistry, reduced: boolean): ResolvedFlight | null {
  // Origin comes from the snapshot (where it was *before* this update), destination from the
  // live element. Each falls back to the other, which covers a card that is still mid-exit.
  const origin = registry.past(flight.from) ?? registry.live(flight.from);
  const target = registry.live(flight.to) ?? registry.past(flight.to);
  if (origin === null || target === null) return null;

  const distance = Math.hypot(target.x - origin.x, target.y - origin.y);
  if (distance < 16) return null; // same place - a flight here would just be a flicker

  // specs/11: "every flight becomes a ~150ms crossfade at the destination" under reduced
  // motion - no travel, no arc, just the body appearing where it ends up.
  if (reduced) {
    return {
      ...flight,
      duration: REDUCED_MOTION_DURATION,
      origin: target,
      size: bodySize(flight.body, target),
      keyframes: { x: [target.x, target.x], y: [target.y, target.y], opacity: [0, 1], scale: [1, 1] },
    };
  }

  // Arc the mid-point upward, so a token lobs across the table rather than sliding over it.
  const lift = -flight.arc * distance;

  return {
    ...flight,
    origin,
    size: bodySize(flight.body, origin),
    keyframes: {
      x: [origin.x, (origin.x + target.x) / 2, target.x],
      y: [origin.y, (origin.y + target.y) / 2 + lift, target.y],
      opacity: [0, 1, 1, 0],
      scale: [0.75, 1, 0.45],
    },
  };
}

/**
 * Watches the game log for things that moved and keeps a list of in-flight copies.
 *
 * Keyed on `view.version`, which the engine bumps once per applied action: that is exactly
 * when something has moved, and it is also when the position snapshot must advance - so the
 * ordering inside the effect matters. Flights are planned against the *old* snapshot first,
 * and only then is a new one taken.
 */
export function useFlights(
  view: PlayerView,
  registry: AnchorRegistry,
): { readonly flights: readonly ResolvedFlight[]; readonly retire: (id: string) => void } {
  const [flights, setFlights] = useState<readonly ResolvedFlight[]>([]);
  const seenRef = useRef<number | null>(null);
  const rowsRef = useRef<FlightScene["before"] | null>(null);
  const timersRef = useRef<number[]>([]);

  const retire = useCallback((id: string) => {
    setFlights((current) => (current.some((f) => f.id === id) ? current.filter((f) => f.id !== id) : current));
  }, []);

  // A flight normally retires itself when its animation ends, but a backgrounded tab never
  // fires that, so every flight also carries a hard expiry.
  useEffect(() => {
    const timers = timersRef;
    return () => {
      for (const id of timers.current) window.clearTimeout(id);
    };
  }, []);

  useEffect(() => {
    const onResize = (): void => registry.snapshot();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [registry]);

  useEffect(() => {
    const range = pendingRange(seenRef.current, view.log.length);
    const before = rowsRef.current;

    // Still planned under reduced motion, just resolved differently (a crossfade at the
    // destination, `resolve`'s `reduced` branch) rather than skipped outright - skipping
    // entirely would mean nothing at all marks the change, which specs/11 doesn't ask for.
    if (range !== null && before !== null) {
      const reduced = prefersReducedMotion();
      const scene: FlightScene = { before, after: view.rows };
      const planned: Flight[] = [];
      for (let i = range.start; i < range.end; i += 1) {
        const entry = view.log[i];
        if (entry !== undefined) planned.push(...planFlights(entry, i, scene));
      }

      const resolved = planned.flatMap((f) => {
        const r = resolve(f, registry, reduced);
        return r === null ? [] : [r];
      });

      if (resolved.length > 0) {
        setFlights((current) => [...current, ...resolved]);
        for (const f of resolved) {
          timersRef.current.push(window.setTimeout(() => retire(f.id), (f.delay + f.duration + 0.4) * 1000));
        }
      }
    }

    seenRef.current = view.log.length;
    rowsRef.current = view.rows;
    registry.snapshot();
  }, [view.version, view.log, view.rows, registry, retire]);

  return { flights, retire };
}

function FlightBodyView({ body, theme }: { readonly body: FlightBody; readonly theme: ThemePack }) {
  if (body.shape === "token") {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-full bg-white/95 shadow-md">
        <GemIcon theme={theme} color={body.colour} size="78%" />
      </div>
    );
  }

  if (body.shape === "noble") {
    const noble = nobleById(body.nobleId);
    return (
      <div
        className="flex h-full w-full items-center justify-center rounded-md border-2 text-xs font-bold text-stone-800 shadow-lg"
        style={{ background: theme.nobleFrame.background, borderColor: theme.nobleFrame.border }}
      >
        {noble.points} pt
      </div>
    );
  }

  if (body.shape === "cardBack") {
    const frame = theme.tiers[body.tier];
    return (
      <div
        className="flex h-full w-full items-center justify-center rounded-lg border-2 font-serif text-sm font-bold text-white shadow-lg"
        style={{ background: frame.border, borderColor: frame.border }}
      >
        {frame.label}
      </div>
    );
  }

  const card = cardById(body.cardId);
  const frame = theme.tiers[card.tier];
  const art = cardArtUrl(card);
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-lg border-2 shadow-lg"
      style={{ background: theme.cardFace, borderColor: frame.border }}
    >
      {/* A card in flight carries its own picture, so you can see *which* card moved. */}
      {art !== undefined && (
        <>
          <img src={art} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-black/40" />
        </>
      )}
      <div className="relative z-[1] flex flex-col items-center gap-1">
        <GemIcon theme={theme} color={card.bonus} size="42%" />
        {card.points > 0 && (
          <span className={`text-sm font-bold ${art === undefined ? "text-stone-700" : "card-ink text-white"}`}>
            {card.points}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * One flight, memoised: the board re-renders constantly while a flight is in the air, and none
 * of those renders have anything to say about it. See `ResolvedFlight.keyframes`.
 */
const FlightItem = memo(function FlightItem({
  flight,
  theme,
  onDone,
}: {
  readonly flight: ResolvedFlight;
  readonly theme: ThemePack;
  readonly onDone: (id: string) => void;
}) {
  const { size, origin } = flight;
  return (
    <motion.div
      // x/y move the element's top-left, so pull it back by half its size to fly centred.
      style={{ width: size.w, height: size.h, marginLeft: -size.w / 2, marginTop: -size.h / 2 }}
      className="absolute left-0 top-0"
      initial={{ x: origin.x, y: origin.y, opacity: 0, scale: 0.75 }}
      animate={flight.keyframes}
      transition={{ duration: flight.duration, delay: flight.delay, ease: "easeInOut" }}
      onAnimationComplete={() => onDone(flight.id)}
    >
      <FlightBodyView body={flight.body} theme={theme} />
    </motion.div>
  );
});

export function FlightLayer({
  flights,
  theme,
  onDone,
}: {
  readonly flights: readonly ResolvedFlight[];
  readonly theme: ThemePack;
  readonly onDone: (id: string) => void;
}) {
  if (flights.length === 0) return null;

  return (
    // Inline, not Tailwind classes: `.board-screen > *` (styles.css) is unlayered and so beats
    // every Tailwind utility, which would turn this into a zero-height relative box that clips
    // every flight. Same gotcha as the turn banner in Board.tsx.
    <div
      className="pointer-events-none overflow-hidden"
      style={{ position: "fixed", inset: 0, zIndex: 40 }}
      aria-hidden="true"
    >
      {flights.map((f) => (
        <FlightItem key={f.id} flight={f} theme={theme} onDone={onDone} />
      ))}
    </div>
  );
}
