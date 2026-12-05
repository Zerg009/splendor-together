# 11 · Motion

Image: `images/11-motion.png`

**These timings are proposals.** The app already has these animations (card to owner, payment arcs, gems lobbed, noble crossing, replacement flip-in, active-player pulse). Measure what exists first; change durations only if they differ materially, and keep the existing engine.

## The six moves
| Move | Proposed timing | Notes |
|---|---|---|
| Bought card flies to owner | 380ms, `cubic-bezier(.2,.8,.2,1)` | shrinks from market size into the fan column, lands as a header strip; the fan opens a gap 80ms earlier |
| Payment arcs back to the pool | 320ms each, 60ms stagger | low arcs (~15% of distance); a pile's count ticks **as each gem lands** |
| Taken gems lobbed to player | 340ms each, 70ms stagger | higher arc; your counter / the opponent's ledger ticks on landing |
| Noble crosses to its owner | 600ms, after card motion settles | slowest, highest, with a gilt trail; a log line appears as it lands |
| Replacement flips in | 420ms, starts 200ms into the flight | rises off the deck, turns face-up into the empty slot; gilt sheen in the last 120ms |
| Active player pulse | `candle` 2.4s loop | next player's panel takes the glow; first pulse slightly brighter |

## One turn end to end (a purchase that also earns a noble)
card flies 0–380 · payment returns 120–560 · replacement flips 200–620 · noble crosses 640–1240 · next player glows from 1240. Total ≈1.6s; **the next player can act from 640ms and later motion never blocks input.**

## Reduced motion
`prefers-reduced-motion: reduce`: every flight becomes a ~150ms crossfade at the destination, flips become a crossfade, pulses become a steady ring. `tokens.css` already neutralises the keyframes; the flights need to be handled in the animation code.

## Check
Remote players should be able to follow what happened without reading the log. If two moves compete visually (e.g. noble and replacement flip), the sequence above is the tiebreak.
