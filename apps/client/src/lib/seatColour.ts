/**
 * Four avatar colours, one per seat, drawn from the same desaturated, candlelit family as the
 * rest of "The Counting House" rather than introducing a bright, modern set just for this.
 * Oxblood and the table's own baize green are already named tokens elsewhere in the palette and
 * happen to match the two opponents the design itself shows (a warm red, a cool green); the
 * other two are new but chosen to sit comfortably beside them - a slate blue and a muted plum,
 * picked so two seats never read as "the same colour, roughly."
 */
const SEAT_COLOURS: readonly string[] = ["#7e231b", "#1f6b43", "#3d5a73", "#6b3f54"];

/**
 * A seat's identity colour for its avatar circle. Keyed on seat index, not name, so a seat keeps
 * its colour even if the player renames themselves mid-game.
 */
export function seatColour(seat: number): string {
  return SEAT_COLOURS[seat % SEAT_COLOURS.length]!;
}
