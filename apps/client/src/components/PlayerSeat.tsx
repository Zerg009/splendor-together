/**
 * `PlayerSeat` itself has been split into `rail/OpponentSeat.tsx` and `rail/YourSeat.tsx` - this
 * file now only re-exports the owned-card column geometry so `test/ownedStacks.test.ts` keeps
 * building. It goes away once that geometry is retargeted for the new per-colour bonus columns
 * (the design's five fixed columns make `splitIntoColumns`'s "spill into a second column"
 * obsolete), at which point the test moves with it.
 */
export { COLUMN_CAP, MIN_READABLE_STRIP, STACK_LIMIT, columnHeight, splitIntoColumns, stripForColumn } from "./rail/YourSeat.js";
