/**
 * Purely cosmetic, purely client-side preferences - nothing here is game state, so it lives in
 * localStorage the same way `session.ts` persists a resumable session, not in the server's own
 * `GameStore`. Each getter/setter fails silently (private window, blocked site data): a
 * preference not sticking across reloads is a minor inconvenience, never a reason to break.
 */

const SHOW_SHORTFALL_BADGE_KEY = "splendor.showShortfallBadge";

/**
 * Whether a card out of reach shows its persistent "still need" corner badge. Off by default: a
 * user asked for this once the hover tooltip (`ShortfallTooltip`, DevCard.tsx) existed as the
 * always-on way to see the same information - the corner badge becomes an opt-in for players who
 * specifically want it visible without hovering.
 */
export function loadShowShortfallBadge(): boolean {
  try {
    return localStorage.getItem(SHOW_SHORTFALL_BADGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveShowShortfallBadge(value: boolean): void {
  try {
    localStorage.setItem(SHOW_SHORTFALL_BADGE_KEY, String(value));
  } catch {
    // ignore - see module doc comment.
  }
}
