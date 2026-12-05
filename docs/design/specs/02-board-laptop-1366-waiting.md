# 02 · Board — laptop 1366×768, waiting on another player

Image: `images/02-board-laptop-1366-waiting.png`

## Purpose
The hard-constraint case. Same structure as spec 01, scaled by `k = 0.84`, with smaller gutters.

## Numbers
| Thing | 1920 | **1366** |
|---|---|---|
| outer padding | 24 | **16** |
| rail width | 420 | **372** |
| baize | 1428×1032 | **946×736** |
| inner padding | 28 | **18** |
| bank column / token | 96 / 66 | **64 / 44** |
| noble tile | 168 | **116** |
| card gap / row gap | 16 / 22 | **12 / 14** |
| market width | 1052 | **694** |
| **card** | 195×273 | **127×178** |

Card size is **width-limited** here: three rows need 3·178 + 2·14 = 562px but 700px is available, so ~**138px of vertical slack** remains on the baize. That slack is intentional and is what the your-turn dock (spec 03) occupies. (An earlier note of mine said "about 100px"; 138 is the measured figure.)

## Rail contents (k = 0.84)
Header 44 → opponents → your seat (flex:1). While waiting, the bottom of the seat shows the **waiting** guidance panel (smoke band, "<name> is choosing…", one line explaining the hollow seal). The opponent whose turn it is has the candle glow, an "choosing · m:ss" pill, and the **"Last turn: …"** line with the gems they took.

## States visible
Affordable cards show the **hollow seal** (within reach) but no glow, lift or dimming. Nothing else on the board competes with the waiting panel.

## Check
At 1366×768 no scroll, card width 127px, rail not clipped with 2 opponents. **3 or 4 players: not verified** (see DESIGN.md, known gaps).
