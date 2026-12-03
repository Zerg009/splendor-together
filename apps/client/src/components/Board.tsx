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
import { composePayment, paymentChoices } from "../lib/payment.js";
import type { ChatLine, GameStore } from "../lib/store.js";
import {
  type CardAffordance,
  type TurnContext,
  affordanceOf,
  canAfford,
  describeTurn,
  missingGems,
} from "../lib/turnPrompt.js";
import { ActionCard, type SelectedCardActions } from "./ActionPrompt.js";
import { CardBack, DevCard, EmptySlot } from "./DevCard.js";
import { FlightLayer, useFlights } from "./FlightLayer.js";
import { DiscardPanel } from "./DiscardPanel.js";
import { GameOverScreen } from "./GameOverScreen.js";
import { NobleChoiceModal } from "./NobleChoiceModal.js";
import { NobleTile, VisitedNobleSlot } from "./NobleTile.js";
import { PlayerSeat } from "./PlayerSeat.js";
import { SidePanel } from "./SidePanel.js";
import { TokenBank } from "./TokenBank.js";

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
  roomCode,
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
  readonly roomCode: string | null;
  readonly pendingAction: boolean;
  readonly errorMessage: string | null;
  readonly onDismissError: () => void;
  readonly onNewGame: () => void;
}) {
  const [draft, setDraft] = useState<GemColor[]>([]);
  const [selection, setSelection] = useState<Selection>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [sideTab, setSideTab] = useState<"log" | "chat">("log");
  const [seenChatCount, setSeenChatCount] = useState(0);
  const unreadChat = Math.max(0, chat.length - seenChatCount);
  const [payWithGold, setPayWithGold] = useState<ReadonlySet<GemColor>>(new Set());

  // Clears the badge the moment the chat tab is actually open to be read, not merely opened.
  useEffect(() => {
    if (panelOpen && sideTab === "chat") setSeenChatCount(chat.length);
  }, [panelOpen, sideTab, chat.length]);

  const legal = view.legalActions;
  const isMyTurn = view.active === view.seat;
  const canAct = isMyTurn && view.phase === "awaitingAction" && !pendingAction;
  const me = view.players[view.seat];

  // A selection only makes sense during your own turn; drop it when the turn moves on so the
  // action bar can't offer a stale card.
  useEffect(() => {
    if (!canAct) setSelection(null);
  }, [canAct]);

  // A gold-vs-gem toggle only means something for the card it was set on; carrying it to a
  // different card selected next would silently change how *that* card gets paid for.
  const selectionId =
    selection === null ? null : selection.kind === "deck" ? `deck-${selection.tier}` : selection.cardId;
  useEffect(() => {
    setPayWithGold(new Set());
  }, [selectionId]);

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

    // A blind deck reserve has no face to show, so it only ever offers Reserve - buying,
    // and so the gold-vs-gem choice, never applies here.
    if (selection.kind === "deck") {
      const tierCard = view.rows[selection.tier].visible.find((id): id is string => id !== null);
      if (tierCard === undefined) return null;
      return {
        card: cardById(tierCard),
        payment: null,
        shortfall: null,
        canReserve: reservableDeck(selection.tier),
        reserveBlockedReason: reserveFull ? `Reserve full (${view.config.maxReserved})` : null,
        onBuy: () => undefined,
        onReserve: () => {
          store.submitAction({ type: "reserve", source: { kind: "deck", tier: selection.tier } });
          setSelection(null);
        },
        onCancel: () => setSelection(null),
        paymentChoices: [],
        payWithGold: new Set(),
        onTogglePayWithGold: () => undefined,
      };
    }

    const option = purchaseFor(selection);
    const card = cardById(selection.cardId);
    const canReserveThis = selection.kind === "visible" && reservableVisible(selection.tier, selection.index);

    // The canonical cheapest payment stays the floor; a gold-vs-gem toggle only ever composes
    // an alternative on top of it, and falls back to it if the composed one is somehow invalid.
    const choices = option !== undefined && me !== undefined ? paymentChoices(card, me) : [];
    const payment =
      option === undefined ? null : me === undefined ? option.payment : (composePayment(card, me, payWithGold) ?? option.payment);

    return {
      card,
      payment,
      shortfall: payment === null && me !== undefined ? missingGems(card, me) : null,
      canReserve: canReserveThis,
      reserveBlockedReason:
        selection.kind === "reserved" ? null : reserveFull ? `Reserve full (${view.config.maxReserved})` : null,
      onBuy: () => {
        if (option === undefined || payment === null) return;
        store.submitAction({ type: "purchase", source: option.source, payment });
        setSelection(null);
      },
      onReserve: () => {
        if (selection.kind !== "visible") return;
        store.submitAction({ type: "reserve", source: { kind: "visible", tier: selection.tier, index: selection.index } });
        setSelection(null);
      },
      onCancel: () => setSelection(null),
      paymentChoices: choices,
      payWithGold,
      onTogglePayWithGold: (colour) => {
        if (me === undefined) return;
        const next = new Set(payWithGold);
        if (next.has(colour)) next.delete(colour);
        else next.add(colour);
        // The one authoritative check: a toggle that would overspend the shared gold pool
        // simply does not apply, rather than submitting (or even displaying) a bad payment.
        if (composePayment(card, me, next) === null) return;
        setPayWithGold(next);
      },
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

  // A claimed noble never returns to the board, so every one still visible in a player's own
  // `nobles` list is one the column's slot for it should keep, rather than close up - it just
  // stops being a noble to earn and starts being a record of who already did.
  const visitedNobleSlots = view.players.flatMap((p) =>
    p.nobles.map((nobleId) => (
      <VisitedNobleSlot key={`visited-${nobleId}`} name={names[p.seat] ?? `Seat ${p.seat}`} />
    )),
  );

  // Where everything on the board currently is, and what is currently flying between those
  // places. One registry per mounted board, so leaving and rejoining starts clean.
  const registry = useMemo(() => new AnchorRegistry(), []);
  const { flights, retire } = useFlights(view, registry);

  return (
    <div
      className="board-screen p-2 sm:p-3"
      style={
        {
          "--table": theme.walnutTable,
          "--baize": theme.greenBaize,
          "--parchment": theme.parchment,
          "--leather": theme.leatherBlotter,
          "--ink": theme.palette.ink,
          "--cream": theme.palette.cream,
          "--cream-2": theme.palette.cream2,
          "--gilt": theme.palette.gilt,
          "--candle": theme.palette.candle,
          "--oxblood": theme.palette.oxblood,
          "--smoke": theme.palette.smoke,
        } as React.CSSProperties
      }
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
          {roomCode !== null && (
            <span className="ch-label shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/70">
              Room {roomCode}
            </span>
          )}
          <span className="shrink-0 text-xs text-white/60">
            Round {view.round + 1}
            {view.finalRound ? " · final round" : ""}
          </span>

          <div className="min-w-0 flex-1" />

          <button
            onClick={() => {
              setSideTab("chat");
              setPanelOpen(true);
            }}
            aria-label="Open chat"
            className="relative shrink-0 rounded px-2 py-1 text-lg leading-none text-white/60 hover:bg-white/10 hover:text-white"
          >
            &#128172;
            {unreadChat > 0 && (
              <span className="ch-numeral absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--gilt)] px-1 text-[10px] text-[var(--ink)]">
                {unreadChat}
              </span>
            )}
          </button>

          <button
            onClick={() => setPanelOpen(true)}
            aria-label="Open game log and chat"
            className="shrink-0 rounded px-2 py-1 text-lg leading-none text-white/60 hover:bg-white/10 hover:text-white"
          >
            &#9776;
          </button>
        </header>

        {/* -------------------------------------------------------------- board */}
        <div className="board-grid">
          {/* The bank: a vertical pile of tokens, on its own now that nobles have their own
              column rather than sharing a top strip with it. */}
          <aside className="board-bank flex min-h-0 flex-col items-center gap-2 overflow-y-auto">
            <TokenBank theme={theme} bank={view.bank} draft={draft} canClick={canClickGem} onClick={clickGem} />
          </aside>

          {/* tiers - the market, on baize */}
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

          {/* Nobles: their own column between the market and the player rail, not a top
              strip - matching the design, and leaving the market's own row heights alone. */}
          <aside className="board-nobles flex min-h-0 flex-col items-center gap-2 overflow-y-auto">
            {nobleTiles}
            {visitedNobleSlots}
          </aside>

          {/* The player rail: every seat, you included, each the same component at a
              different density. Rendering your own seat here - and nowhere else - is what
              keeps every flight anchor claimed exactly once. */}
          <aside className="board-rail flex min-h-0 flex-col gap-2">
            {/* Opponents only, and only this part scrolls. Your own seat sits outside this
                scrolling ancestor on purpose: its reserved-card preview pops out to the left
                via `position: absolute`, and a scrolling ancestor forces that overflow to clip
                even on the axis that was never set to scroll - the exact bug a comment in the
                previous layout already names once. There is also always exactly one of you, so
                nothing about "you" ever needed to be part of a scrollable list. */}
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
              {view.players
                .filter((p) => p.seat !== view.seat)
                .map((p) => (
                  // Keyed on whether this seat is the active one, so the CSS pulse restarts
                  // on each handoff instead of staying stuck in its finished state.
                  <div
                    key={`${p.seat}:${p.seat === view.active}`}
                    className={p.seat === view.active ? "turn-pop" : undefined}
                  >
                    <PlayerSeat player={p} name={names[p.seat] ?? `Seat ${p.seat}`} theme={theme} isActive={p.seat === view.active} isMe={false} />
                  </div>
                ))}
            </div>

            {me !== undefined && (
              <div key={`you:${view.active === view.seat}`} className={view.active === view.seat ? "turn-pop" : undefined}>
                <PlayerSeat
                  player={me}
                  name={names[view.seat] ?? `Seat ${view.seat}`}
                  theme={theme}
                  isActive={view.active === view.seat}
                  isMe
                  maxReserved={view.config.maxReserved}
                  buyableReservedIds={buyableReservedIds}
                  selectedReservedId={selection?.kind === "reserved" ? selection.cardId : null}
                  onSelectReserved={(cardId: string) => {
                    if (canAct) setSelection({ kind: "reserved", cardId });
                  }}
                />
              </div>
            )}

            <ActionCard
              theme={theme}
              prompt={prompt}
              selected={buildSelectedActions()}
              draft={draft}
              onClearDraft={() => setDraft([])}
              canPass={canAct && legal.canPass}
              onPass={() => store.submitAction({ type: "pass" })}
              disabled={pendingAction}
            />
          </aside>
        </div>

        <SidePanel
          open={panelOpen}
          onClose={() => setPanelOpen(false)}
          tab={sideTab}
          onTabChange={setSideTab}
          log={view.log}
          names={names}
          chat={chat}
          mySeat={view.seat}
          onSendChat={(text) => store.sendChat(text)}
          onSendEmote={(emote) => store.sendEmote(emote)}
        />

        {errorMessage !== null && (
          <div className="ch-body fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded bg-[var(--oxblood)] px-4 py-2 text-sm text-[var(--cream)] shadow-lg">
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
