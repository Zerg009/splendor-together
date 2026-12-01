import type { ThemePack } from "@splendor/art";
import {
  GEM_COLORS,
  type Card as EngineCard,
  type GemColor,
  type Tier,
  type TokenCount,
  cardById,
  nobleById,
} from "@splendor/engine";
import type { PlayerView } from "@splendor/protocol";
import { AnimatePresence } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { AnchorProvider, AnchorRegistry } from "../lib/anchors.js";
import { cardArtUrl, nobleArtUrl } from "../lib/artPack.js";
import { anchors } from "../lib/flight.js";
import type { ChatLine, GameStore } from "../lib/store.js";
import { useMediaQuery } from "../lib/useMediaQuery.js";
import {
  type CardAffordance,
  type TurnContext,
  affordanceOf,
  canAfford,
  describeTurn,
  missingGems,
} from "../lib/turnPrompt.js";
import { ActionBar, ActionPrompt, type SelectedCardActions } from "./ActionPrompt.js";
import { CardBack, DevCard, EmptySlot } from "./DevCard.js";
import { FlightLayer, useFlights } from "./FlightLayer.js";
import { DiscardPanel } from "./DiscardPanel.js";
import { GameOverScreen } from "./GameOverScreen.js";
import { NobleChoiceModal } from "./NobleChoiceModal.js";
import { NobleTile } from "./NobleTile.js";
import { PlayerPanel } from "./PlayerPanel.js";
import { SidePanel } from "./SidePanel.js";
import { TokenBank } from "./TokenBank.js";
import { YourArea } from "./YourArea.js";

/** What the player currently has picked out, driving the action bar. */
type Selection =
  | { readonly kind: "visible"; readonly tier: Tier; readonly index: number; readonly cardId: string }
  | { readonly kind: "deck"; readonly tier: Tier }
  | { readonly kind: "reserved"; readonly cardId: string }
  | null;

/**
 * `exactOptionalPropertyTypes` forbids handing an optional prop an explicit `undefined`, so a
 * card with no illustration has to omit the prop rather than pass nothing to it.
 */
function artProp(url: string | undefined): { readonly artUrl?: string } {
  return url === undefined ? {} : { artUrl: url };
}

function sameColors(a: readonly GemColor[], b: readonly GemColor[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  return sa.every((c, i) => c === sb[i]);
}

export function Board({
  view,
  theme,
  store,
  names,
  chat,
  pendingAction,
  errorMessage,
  onDismissError,
  onNewGame,
}: {
  readonly view: PlayerView;
  readonly theme: ThemePack;
  readonly store: GameStore;
  readonly names: readonly string[];
  readonly chat: readonly ChatLine[];
  readonly pendingAction: boolean;
  readonly errorMessage: string | null;
  readonly onDismissError: () => void;
  readonly onNewGame: () => void;
}) {
  const [draft, setDraft] = useState<GemColor[]>([]);
  const [selection, setSelection] = useState<Selection>(null);
  const [panelOpen, setPanelOpen] = useState(false);

  const legal = view.legalActions;
  const isMyTurn = view.active === view.seat;
  const canAct = isMyTurn && view.phase === "awaitingAction" && !pendingAction;
  const me = view.players[view.seat];

  // A selection only makes sense during your own turn; drop it when the turn moves on so the
  // action bar can't offer a stale card.
  useEffect(() => {
    if (!canAct) setSelection(null);
  }, [canAct]);

  // ---------------------------------------------------------------- gems

  function canClickGem(colour: GemColor): boolean {
    if (!canAct) return false;
    if (view.bank[colour] <= 0) return false;
    if (draft.length === 0) return true;
    if (draft.length === 1 && draft[0] === colour) return legal.takeTwo.includes(colour);
    if (draft.includes(colour)) return false;
    return legal.takeDifferent.some((combo) => [...draft, colour].every((c) => combo.includes(c)));
  }

  function clickGem(colour: GemColor): void {
    if (!canClickGem(colour)) return;
    setSelection(null);
    const next = [...draft, colour];

    if (next.length === 2 && next[0] === next[1]) {
      store.submitAction({ type: "takeTwo", color: colour });
      setDraft([]);
      return;
    }
    const complete = legal.takeDifferent.find((combo) => sameColors(combo, next));
    if (complete !== undefined) {
      store.submitAction({ type: "takeDifferent", colors: complete });
      setDraft([]);
      return;
    }
    setDraft(next);
  }

  // ------------------------------------------------------------- lookups

  const purchaseFor = (sel: Exclude<Selection, null>) =>
    legal.purchase.find((p) =>
      sel.kind === "reserved"
        ? p.source.kind === "reserved" && p.source.cardId === sel.cardId
        : sel.kind === "visible" && p.source.kind === "visible" && p.source.tier === sel.tier && p.source.index === sel.index,
    );

  const reservableVisible = (tier: Tier, index: number): boolean =>
    legal.reserve.some((s) => s.kind === "visible" && s.tier === tier && s.index === index);
  const reservableDeck = (tier: Tier): boolean => legal.reserve.some((s) => s.kind === "deck" && s.tier === tier);
  const buyableVisible = (tier: Tier, index: number): boolean =>
    legal.purchase.some((p) => p.source.kind === "visible" && p.source.tier === tier && p.source.index === index);

  const buyableReservedIds = new Set(
    legal.purchase.flatMap((p) => (p.source.kind === "reserved" ? [p.source.cardId] : [])),
  );
  const reserveFull = (me?.reserved.length ?? 0) >= view.config.maxReserved;

  // Shading what you can't afford is only worth doing when a brighter card sits next to it to
  // compare against - so only on your own turn, and only if anything at all is buyable.
  const judging = canAct && legal.purchase.length > 0;

  function affordanceFor(card: EngineCard, buyableNow: boolean): CardAffordance {
    return affordanceOf({ buyableNow, affordable: me !== undefined && canAfford(card, me), judging });
  }

  // ------------------------------------------------------- action bar wiring

  function buildSelectedActions(): SelectedCardActions | null {
    if (selection === null) return null;

    // A blind deck reserve has no face to show, so it only ever offers Reserve.
    if (selection.kind === "deck") {
      const tierCard = view.rows[selection.tier].visible.find((id): id is string => id !== null);
      if (tierCard === undefined) return null;
      return {
        card: cardById(tierCard),
        payment: null,
        canReserve: reservableDeck(selection.tier),
        reserveBlockedReason: reserveFull ? `Reserve full (${view.config.maxReserved})` : null,
        onBuy: () => undefined,
        onReserve: () => {
          store.submitAction({ type: "reserve", source: { kind: "deck", tier: selection.tier } });
          setSelection(null);
        },
        onCancel: () => setSelection(null),
      };
    }

    const option = purchaseFor(selection);
    const card = cardById(selection.cardId);
    const canReserveThis = selection.kind === "visible" && reservableVisible(selection.tier, selection.index);

    return {
      card,
      payment: option?.payment ?? null,
      canReserve: canReserveThis,
      reserveBlockedReason:
        selection.kind === "reserved" ? null : reserveFull ? `Reserve full (${view.config.maxReserved})` : null,
      onBuy: () => {
        if (option === undefined) return;
        store.submitAction({ type: "purchase", source: option.source, payment: option.payment });
        setSelection(null);
      },
      onReserve: () => {
        if (selection.kind !== "visible") return;
        store.submitAction({ type: "reserve", source: { kind: "visible", tier: selection.tier, index: selection.index } });
        setSelection(null);
      },
      onCancel: () => setSelection(null),
    };
  }

  const prompt = describeTurn(
    {
      seat: view.seat,
      active: view.active,
      phase: view.phase,
      legalActions: legal,
      reservedCount: me?.reserved.length ?? 0,
      maxReserved: view.config.maxReserved,
    } satisfies TurnContext,
    names,
  );

  const emptyTokens: TokenCount = { diamond: 0, sapphire: 0, emerald: 0, ruby: 0, onyx: 0, gold: 0 };

  // Built once and placed in exactly one of two parents, so no anchor is ever claimed twice.
  const nobleTiles = view.nobles.map((id) => {
    const noble = nobleById(id);
    const qualified = me !== undefined && GEM_COLORS.every((c) => me.bonuses[c] >= noble.requires[c]);
    return (
      <NobleTile
        key={id}
        noble={noble}
        theme={theme}
        compact
        qualified={qualified}
        anchor={anchors.noble(id)}
        {...artProp(nobleArtUrl(noble))}
      />
    );
  });

  /*
   * Nobles across the top, as on a real table. The plan hedged this behind a 1000px height
   * because the strip looked expensive, but measuring both paths at 1371x753 put cards at
   * 112px with the nobles in the column and 104px with them on top - eight pixels, because
   * the strip already existed to hold the pool and the nobles only make it taller, not new.
   * Eight pixels is not worth withholding the layout from every laptop, so the threshold is
   * now just a floor for genuinely short windows.
   *
   * Decided in JS rather than with a media query and two copies in the markup: a hidden copy
   * still mounts, and both would register `anchors.noble(id)` in a Map keyed by that string -
   * the second mount wins silently and nobles then fly from wherever the hidden one sits.
   */
  const noblesOnTop = useMediaQuery("(min-height: 680px)");

  // Where everything on the board currently is, and what is currently flying between those
  // places. One registry per mounted board, so leaving and rejoining starts clean.
  const registry = useMemo(() => new AnchorRegistry(), []);
  const { flights, retire } = useFlights(view, registry);

  return (
    <div
      className="board-screen bg-[var(--felt)] p-2 sm:p-3"
      style={{ "--felt": theme.boardFelt } as React.CSSProperties}
    >
      <AnchorProvider value={registry}>
        {/* ------------------------------------------------------------ header */}
        <header className="sticky top-0 z-20 mb-2 flex shrink-0 items-center gap-2">
          <button
            onClick={() => {
              if (window.confirm("Leave this game and go back to the menu?")) onNewGame();
            }}
            className="shrink-0 rounded px-2 py-1 text-xs font-semibold text-white/60 hover:bg-white/10 hover:text-white"
          >
            &larr; Leave
          </button>
          <span className="shrink-0 text-xs text-white/60">
            Round {view.round + 1}
            {view.finalRound ? " · final round" : ""}
          </span>

          <div className="min-w-0 flex-1">
            <ActionPrompt prompt={prompt} />
          </div>

          <button
            onClick={() => setPanelOpen(true)}
            aria-label="Open game log and chat"
            className="shrink-0 rounded px-2 py-1 text-lg leading-none text-white/60 hover:bg-white/10 hover:text-white"
          >
            &#9776;
          </button>
        </header>

        {/* --------------------------------------------- nobles + pool, up top */}
        <div className="board-top">
          {noblesOnTop && <div className="noble-row">{nobleTiles}</div>}
          <TokenBank theme={theme} bank={view.bank} draft={draft} canClick={canClickGem} onClick={clickGem} />
        </div>

        {/* -------------------------------------------------------------- board */}
        <div className="board-grid">
          {/* On short screens the nobles live here instead; the column keeps the grid
              symmetric either way, which is what holds the card rows centred. */}
          <aside className="board-left flex gap-2 overflow-auto lg:flex-col lg:items-center lg:justify-center">
            {!noblesOnTop && nobleTiles}
          </aside>

          {/* tiers + bank */}
          <main className="board-center">
            <div className="tier-stack">
              {([3, 2, 1] as const).map((tier) => (
                <div key={tier} className="tier-row">
                  <CardBack
                    theme={theme}
                    tier={tier}
                    count={view.rows[tier].deckCount}
                    interactive={canAct && reservableDeck(tier)}
                    selected={selection?.kind === "deck" && selection.tier === tier}
                    onSelect={() => setSelection({ kind: "deck", tier })}
                  />
                  <AnimatePresence initial={false}>
                    {view.rows[tier].visible.map((cardId, index) => {
                      if (cardId === null) return <EmptySlot key={`empty-${tier}-${index}`} />;
                      const card = cardById(cardId);
                      const buyNow = canAct && buyableVisible(tier, index);
                      const selectable = canAct && (buyNow || reservableVisible(tier, index));
                      return (
                        <DevCard
                          key={cardId}
                          card={card}
                          theme={theme}
                          affordance={affordanceFor(card, buyNow)}
                          selected={selection?.kind === "visible" && selection.cardId === cardId}
                          interactive={selectable}
                          shortfall={me !== undefined ? missingGems(card, me) : null}
                          {...artProp(cardArtUrl(card))}
                          onSelect={() => setSelection({ kind: "visible", tier, index, cardId })}
                        />
                      );
                    })}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </main>

          {/* Opponents only - you are in the bottom band. Rendering the local seat in both
              would put two elements under one flight anchor name. */}
          <aside className="board-right flex gap-2 overflow-auto lg:flex-col lg:justify-center">
            {view.players
              .filter((p) => p.seat !== view.seat)
              .map((p) => (
                <div key={p.seat} className="min-w-44 flex-1 lg:min-w-0 lg:flex-none">
                  {/* Keyed on whether this seat is the active one, so the CSS pulse restarts
                      on each handoff instead of staying stuck in its finished state. */}
                  <div
                    key={`${p.seat}:${p.seat === view.active}`}
                    className={p.seat === view.active ? "turn-pop" : undefined}
                  >
                    <PlayerPanel
                      player={p}
                      name={names[p.seat] ?? `Seat ${p.seat}`}
                      theme={theme}
                      isActive={p.seat === view.active}
                    />
                  </div>
                </div>
              ))}
          </aside>
        </div>

        {/* ------------------------------------------------------- your own side */}
        {me !== undefined && (
          <div key={`you:${view.active === view.seat}`} className={view.active === view.seat ? "turn-pop" : undefined}>
            <YourArea
              player={me}
              name={names[view.seat] ?? `Seat ${view.seat}`}
              theme={theme}
              isActive={view.active === view.seat}
              buyableReservedIds={buyableReservedIds}
              selectedReservedId={selection?.kind === "reserved" ? selection.cardId : null}
              onSelectReserved={(cardId: string) => {
                if (canAct) setSelection({ kind: "reserved", cardId });
              }}
            />
          </div>
        )}

        {/* ---------------------------------------------------------- action bar */}
        <div className="mt-2 shrink-0">
          <ActionBar
            theme={theme}
            selected={buildSelectedActions()}
            draft={draft}
            onClearDraft={() => setDraft([])}
            canPass={canAct && legal.canPass}
            onPass={() => store.submitAction({ type: "pass" })}
            disabled={pendingAction}
          />
        </div>

        <SidePanel
          open={panelOpen}
          onClose={() => setPanelOpen(false)}
          log={view.log}
          names={names}
          chat={chat}
          mySeat={view.seat}
          onSendChat={(text) => store.sendChat(text)}
          onSendEmote={(emote) => store.sendEmote(emote)}
        />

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
            tokens={me?.tokens ?? emptyTokens}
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

        {/* Cards, tokens and nobles in transit. A fixed overlay, so it is drawn over
            everything and is not clipped by the board's own overflow. */}
        <FlightLayer flights={flights} theme={theme} onDone={retire} />
      </AnchorProvider>
    </div>
  );
}
