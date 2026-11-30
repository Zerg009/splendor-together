import type { ThemePack } from "@splendor/art";
import {
  GEM_COLORS,
  type Card as EngineCard,
  type GemColor,
  type Tier,
  cardById,
  effectiveCost,
  nobleById,
} from "@splendor/engine";
import type { PlayerView, RedactedPlayer } from "@splendor/protocol";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { GameStore } from "../lib/store.js";
import { CardBack, DevCard } from "./DevCard.js";
import { DiscardPanel } from "./DiscardPanel.js";
import { GameLog } from "./GameLog.js";
import { GameOverScreen } from "./GameOverScreen.js";
import { GemIcon, TokenPip } from "./GemIcon.js";
import { NobleChoiceModal } from "./NobleChoiceModal.js";
import { NobleTile } from "./NobleTile.js";
import { PlayerPanel } from "./PlayerPanel.js";

function sameColors(a: readonly GemColor[], b: readonly GemColor[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((c, i) => c === sb[i]);
}

/** Whether `player` could afford `card` right now, independent of whose turn it is - this
 *  lets a player plan ahead while watching an opponent play, not only on their own turn. */
function wouldAfford(card: EngineCard, player: RedactedPlayer): boolean {
  const need = effectiveCost(card, player.bonuses);
  let shortfall = 0;
  for (const colour of GEM_COLORS) shortfall += Math.max(0, need[colour] - player.tokens[colour]);
  return shortfall <= player.tokens.gold;
}

export function Board({
  view,
  theme,
  store,
  names,
  pendingAction,
  errorMessage,
  onDismissError,
  onNewGame,
}: {
  readonly view: PlayerView;
  readonly theme: ThemePack;
  readonly store: GameStore;
  readonly names: readonly string[];
  readonly pendingAction: boolean;
  readonly errorMessage: string | null;
  readonly onDismissError: () => void;
  readonly onNewGame: () => void;
}) {
  const [draft, setDraft] = useState<GemColor[]>([]);
  const legal = view.legalActions;
  const isMyTurn = view.active === view.seat;
  const canAct = isMyTurn && view.phase === "awaitingAction" && !pendingAction;
  const me = view.players[view.seat];

  function resetDraft(): void {
    setDraft([]);
  }

  function canClickGem(color: GemColor): boolean {
    if (!canAct) return false;
    if (view.bank[color] <= 0) return false;
    if (draft.length === 0) return true;
    if (draft.length === 1 && draft[0] === color) return legal.takeTwo.includes(color);
    if (draft.includes(color)) return false;
    const next = [...draft, color];
    return legal.takeDifferent.some((combo) => next.every((c) => combo.includes(c)));
  }

  function clickGem(color: GemColor): void {
    if (!canClickGem(color)) return;
    const next = [...draft, color];

    if (next.length === 2 && next[0] === next[1]) {
      store.submitAction({ type: "takeTwo", color });
      resetDraft();
      return;
    }
    const complete = legal.takeDifferent.find((combo) => sameColors(combo, next));
    if (complete !== undefined) {
      store.submitAction({ type: "takeDifferent", colors: complete });
      resetDraft();
      return;
    }
    setDraft(next);
  }

  function reserveVisible(tier: Tier, index: number): void {
    store.submitAction({ type: "reserve", source: { kind: "visible", tier, index } });
  }
  function reserveDeck(tier: Tier): void {
    store.submitAction({ type: "reserve", source: { kind: "deck", tier } });
  }
  function buyVisible(tier: Tier, index: number): void {
    const option = legal.purchase.find((p) => p.source.kind === "visible" && p.source.tier === tier && p.source.index === index);
    if (option !== undefined) store.submitAction({ type: "purchase", source: option.source, payment: option.payment });
  }
  function buyReserved(cardId: string): void {
    const option = legal.purchase.find((p) => p.source.kind === "reserved" && p.source.cardId === cardId);
    if (option !== undefined) store.submitAction({ type: "purchase", source: option.source, payment: option.payment });
  }

  const reservableVisible = (tier: Tier, index: number): boolean =>
    legal.reserve.some((s) => s.kind === "visible" && s.tier === tier && s.index === index);
  const reservableDeck = (tier: Tier): boolean => legal.reserve.some((s) => s.kind === "deck" && s.tier === tier);
  const buyableVisible = (tier: Tier, index: number): boolean =>
    legal.purchase.some((p) => p.source.kind === "visible" && p.source.tier === tier && p.source.index === index);

  const myOwnReservedIds = new Set(
    legal.purchase.filter((p) => p.source.kind === "reserved").map((p) => (p.source.kind === "reserved" ? p.source.cardId : "")),
  );

  const myReservedFull = (me?.reserved.length ?? 0) >= view.config.maxReserved;

  return (
    <div className="relative min-h-screen bg-[var(--felt)] p-2 sm:p-4" style={{ "--felt": theme.boardFelt } as React.CSSProperties}>
      {/* banner */}
      <div className="mb-3 flex items-center justify-between gap-2 rounded-lg bg-black/30 px-3 py-2 text-sm text-white">
        <button
          onClick={() => {
            if (window.confirm("Leave this game and go back to the menu?")) onNewGame();
          }}
          className="shrink-0 font-semibold text-white/60 hover:text-white"
        >
          &larr; Leave
        </button>
        <span>
          Round {view.round + 1}
          {view.finalRound ? " · final round" : ""}
        </span>
        <AnimatePresence mode="wait">
          <motion.span
            key={view.active}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.2 }}
            className="font-semibold"
          >
            {isMyTurn ? "Your turn" : `${names[view.active] ?? `Seat ${view.active}`}'s turn`}
          </motion.span>
        </AnimatePresence>
      </div>

      {/* nobles */}
      <div className="mb-3 flex flex-wrap justify-center gap-2">
        {view.nobles.map((id) => (
          <NobleTile key={id} noble={nobleById(id)} theme={theme} />
        ))}
      </div>

      {/* tiers, III at top as on the physical board */}
      <div className="mb-3 flex flex-col gap-2">
        {([3, 2, 1] as const).map((tier) => (
          <div key={tier} className="flex gap-2 overflow-x-auto rounded-lg bg-black/15 p-2">
            <CardBack
              theme={theme}
              tier={tier}
              count={view.rows[tier].deckCount}
              canReserve={canAct && !myReservedFull && reservableDeck(tier)}
              onReserve={() => reserveDeck(tier)}
            />
            <AnimatePresence mode="popLayout" initial={false}>
              {view.rows[tier].visible.map((cardId, index) =>
                cardId === null ? (
                  <div key={`empty-${index}`} className="h-40 w-28 shrink-0 rounded-lg border-2 border-dashed border-white/20" />
                ) : (
                  <DevCard
                    key={cardId}
                    card={cardById(cardId)}
                    theme={theme}
                    canReserve={canAct && !myReservedFull && reservableVisible(tier, index)}
                    canBuy={canAct && buyableVisible(tier, index)}
                    affordable={me !== undefined && wouldAfford(cardById(cardId), me)}
                    onReserve={() => reserveVisible(tier, index)}
                    onBuy={() => buyVisible(tier, index)}
                  />
                ),
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      {/* bank */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2 rounded-lg bg-black/20 p-2">
        {GEM_COLORS.map((c) => (
          <button
            key={c}
            onClick={() => clickGem(c)}
            disabled={!canClickGem(c) && !draft.includes(c)}
            className={`flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full border-2 bg-white/90 transition ${
              draft.includes(c) ? "border-amber-400 ring-2 ring-amber-300" : "border-transparent"
            } disabled:opacity-40`}
          >
            <GemIcon theme={theme} color={c} size={22} />
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={view.bank[c]}
                initial={{ scale: 1.4, opacity: 0.4 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="text-xs font-bold text-stone-700"
              >
                {view.bank[c]}
              </motion.span>
            </AnimatePresence>
          </button>
        ))}
        <div className="flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full border-2 border-transparent bg-white/60">
          <GemIcon theme={theme} color="gold" size={22} />
          <span className="text-xs font-bold text-stone-700">{view.bank.gold}</span>
        </div>
        {draft.length > 0 && (
          <button onClick={resetDraft} className="rounded bg-white/80 px-2 py-1 text-xs font-semibold text-stone-700">
            Clear selection
          </button>
        )}
        {canAct && legal.canPass && (
          <button
            onClick={() => store.submitAction({ type: "pass" })}
            className="rounded bg-stone-700 px-3 py-2 text-xs font-semibold text-white"
          >
            Pass
          </button>
        )}
      </div>

      {/* players + log */}
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-5">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:col-span-4 xl:grid-cols-4">
          {view.players.map((p) => (
            <PlayerPanel
              key={p.seat}
              player={p}
              name={names[p.seat] ?? `Seat ${p.seat}`}
              theme={theme}
              isActive={p.seat === view.active}
              isMe={p.seat === view.seat}
              onBuyReserved={buyReserved}
              legalReservedCardIds={myOwnReservedIds}
            />
          ))}
        </div>
        <GameLog log={view.log} names={names} />
      </div>

      {errorMessage !== null && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded bg-red-700 px-4 py-2 text-sm text-white shadow-lg">
          {errorMessage}
          <button onClick={onDismissError} className="ml-3 underline">
            dismiss
          </button>
        </div>
      )}

      {view.phase === "discarding" && isMyTurn && (
        <DiscardPanel
          theme={theme}
          tokens={me?.tokens ?? { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 }}
          mustDiscard={legal.mustDiscard}
          disabled={pendingAction}
          onSubmit={(discard) => store.submitAction({ type: "discardTokens", tokens: discard })}
        />
      )}

      {view.phase === "choosingNoble" && isMyTurn && (
        <NobleChoiceModal
          theme={theme}
          nobleIds={legal.chooseNoble}
          onChoose={(nobleId) => store.submitAction({ type: "chooseNoble", nobleId })}
        />
      )}

      {view.phase === "finished" && <GameOverScreen view={view} names={names} onNewGame={onNewGame} />}
    </div>
  );
}
