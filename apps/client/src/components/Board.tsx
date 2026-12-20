import type { SeatPay } from "./rail/SeatLedger.js";
import type { ThemePack } from "@splendor/art";
import {
  GEM_COLORS,
  type Card as EngineCard,
  type GemColor,
  type Tier,
  type TokenCount,
  cardById,
  nobleById,
  totalTokens,
} from "@splendor/engine";
import type { PlayerView, SeatInfo } from "@splendor/protocol";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnchorProvider, AnchorRegistry } from "../lib/anchors.js";
import { cardArtUrl, nobleArtUrl } from "../lib/artPack.js";
import { anchors } from "../lib/flight.js";
import { useMediaQuery } from "../lib/hooks.js";
import { composePayment, describePayment, paymentChoices } from "../lib/payment.js";
import { loadShowShortfallBadge, saveShowShortfallBadge } from "../lib/preferences.js";
import { playTurnChime } from "../lib/sound.js";
import type { ChatLine, GameStore } from "../lib/store.js";
import {
  type CardAffordance,
  type TurnContext,
  affordanceOf,
  canAfford,
  describeTurn,
  missingGems,
} from "../lib/turnPrompt.js";
import { ActionCard, ActionPrompt, type SelectedCardActions } from "./ActionPrompt.js";
import { CardBack, DeckButton, DevCard, EmptySlot } from "./DevCard.js";
import { FlightLayer, useFlights } from "./FlightLayer.js";
import { DiscardPanel } from "./DiscardPanel.js";
import { GameOverScreen } from "./GameOverScreen.js";
import { NobleChoiceModal } from "./NobleChoiceModal.js";
import { NobleTile, VisitedNobleSlot } from "./NobleTile.js";
import { PhoneBoard } from "./PhoneBoard.js";
import { PlayerRail } from "./rail/PlayerRail.js";
import { SidePanel } from "./SidePanel.js";
import { TabletBoard } from "./TabletBoard.js";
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
  seats,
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
  readonly seats: readonly SeatInfo[];
  readonly chat: readonly ChatLine[];
  readonly roomCode: string | null;
  readonly pendingAction: boolean;
  readonly errorMessage: string | null;
  readonly onDismissError: () => void;
  readonly onNewGame: () => void;
}) {
  // Derived once here rather than threaded as a second prop alongside `seats` - everything
  // downstream that only ever wanted a name still gets exactly that.
  const names = useMemo(() => seats.map((s) => s.name), [seats]);
  const lastSeat = view.config.playerCount - 1;
  const endsAfterName = names[lastSeat] ?? `Seat ${lastSeat}`;

  const [draft, setDraft] = useState<GemColor[]>([]);
  const [selection, setSelection] = useState<Selection>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [sideTab, setSideTab] = useState<"log" | "chat">("log");
  const [seenChatCount, setSeenChatCount] = useState(0);
  const unreadChat = Math.max(0, chat.length - seenChatCount);
  const [payWithGold, setPayWithGold] = useState<ReadonlySet<GemColor>>(new Set());
  // Purely cosmetic, purely client-side - persisted (lib/preferences.ts) rather than kept in
  // GameStore, which only ever holds real game state.
  const [showShortfallBadge, setShowShortfallBadge] = useState(loadShowShortfallBadge);
  // Lets the game-over sheet be dismissed to inspect the finished board underneath - the game
  // stays over either way, this just closes the summary. No reset effect needed: `onNewGame`
  // always navigates away or reloads (see App.tsx/SeedBoard.tsx), so a fresh game always gets a
  // fresh `Board` mount and this starts over at `false` on its own.
  const [gameOverDismissed, setGameOverDismissed] = useState(false);

  // Clears the badge the moment the chat tab is actually open to be read, not merely opened.
  useEffect(() => {
    if (panelOpen && sideTab === "chat") setSeenChatCount(chat.length);
  }, [panelOpen, sideTab, chat.length]);

  const legal = view.legalActions;
  const isMyTurn = view.active === view.seat;
  const canAct = isMyTurn && view.phase === "awaitingAction" && !pendingAction;
  const me = view.players[view.seat];

  // A chime on the false -> true edge only, not on true itself - ref starts already equal to
  // the first render's value, so opening (or reconnecting into) a game that happens to already
  // be your turn stays silent; only a live hand-off while you're watching plays the sound. A
  // user asked for this "maybe"; they also mentioned a turn timer planned for later, which would
  // want its own sound for a different reason (time running out, not time starting) - queued
  // separately since there's no timer to hang it on yet.
  const wasMyTurn = useRef(isMyTurn);
  useEffect(() => {
    if (isMyTurn && !wasMyTurn.current) playTurnChime();
    wasMyTurn.current = isMyTurn;
  }, [isMyTurn]);

  // A one-time "final round" announcement on the false -> true edge only (same shape as the
  // turn chime above) - the persistent ambient version of this lives in RailHeader's own copy
  // (visible the whole final round, not just the moment it starts); this is the "did you notice
  // the game is about to end" flag a glance at the header alone can miss.
  const wasFinalRound = useRef(view.finalRound);
  const [showFinalRoundBanner, setShowFinalRoundBanner] = useState(false);
  useEffect(() => {
    if (view.finalRound && !wasFinalRound.current) {
      setShowFinalRoundBanner(true);
      const timer = setTimeout(() => setShowFinalRoundBanner(false), 3200);
      wasFinalRound.current = view.finalRound;
      return () => clearTimeout(timer);
    }
    wasFinalRound.current = view.finalRound;
  }, [view.finalRound]);

  // specs/04-05's tablet-portrait and phone layouts are their own top-level compositions, not a
  // CSS reflow of the desktop one (see styles.css's `.tablet-board`/`.phone-board` comments) -
  // `isTablet`/`isPhone` pick between the three render branches below. `isTablet` excludes
  // `isPhone`'s range so the two are mutually exclusive, and `docked` (next) excludes both:
  // tablet and phone each have their own dedicated place for the action panel.
  const isNarrowOrPhone = useMediaQuery("(max-width: 1023px)");
  const isPhone = useMediaQuery("(max-width: 767px)");
  const isTablet = isNarrowOrPhone && !isPhone;

  // specs/03: below 1600px wide, on your own turn, the action panel moves from the rail into a
  // dock inside the baize - a render at 1366 showed the rail copy overflowing the screen. Off
  // your own turn it stays in the rail at every width (spec02): the waiting guidance panel is
  // short enough there to never be the overflow risk the confirm/payment panel is. Excludes
  // tablet (and, later, phone): both have their own dedicated place for the action panel, and
  // `narrowRail`'s own threshold (1599px) already covers their widths too.
  const narrowRail = useMediaQuery("(max-width: 1599px)");
  const docked = isMyTurn && narrowRail && !isTablet && !isPhone;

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
      const tierCardFace = cardById(tierCard);
      return {
        card: tierCardFace,
        payment: null,
        shortfall: null,
        prestigeBefore: me?.points ?? 0,
        bonusBefore: me?.bonuses[tierCardFace.bonus] ?? 0,
        tokensHeld: me !== undefined ? totalTokens(me.tokens) : 0,
        breakdown: null,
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
      prestigeBefore: me?.points ?? 0,
      bonusBefore: me?.bonuses[card.bonus] ?? 0,
      tokensHeld: me !== undefined ? totalTokens(me.tokens) : 0,
      breakdown: payment !== null && me !== undefined ? describePayment(card, me, payWithGold) : null,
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
      playerCount: view.config.playerCount,
    } satisfies TurnContext,
    names,
  );

  const selectedActions = buildSelectedActions();
  // The ledger's payment preview: the coins this purchase would spend and the colour it would add,
  // read off the same payment the action panel's "you pay" line shows.
  const seatPay: SeatPay | null =
    selectedActions !== null && selectedActions.payment !== null
      ? { spend: selectedActions.payment, gain: selectedActions.card.bonus }
      : null;

  const actionPanel = (
    <ActionCard
      theme={theme}
      prompt={prompt}
      selected={selectedActions}
      draft={draft}
      onClearDraft={() => setDraft([])}
      canPass={canAct && legal.canPass}
      onPass={() => store.submitAction({ type: "pass" })}
      disabled={pendingAction}
    />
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

  // One tier's four market slots, shared by every layout's own arrangement of them (desktop/
  // tablet's row-with-the-deck-card, phone's row-without-it - specs/05 moves the deck out to
  // its own button to "buy back width").
  function cardsForTier(tier: Tier): ReactNode {
    return (
      <AnimatePresence initial={false}>
        {view.rows[tier].visible.map((cardId, index) => {
          if (cardId === null) return <EmptySlot key={`empty-${tier}-${index}`} />;
          const card = cardById(cardId);
          const buyNow = canAct && buyableVisible(tier, index);
          // Any card is selectable on your turn: one you can neither buy nor reserve (e.g. reserve full)
          // still opens the action panel, which explains the shortfall and why Reserve is blocked.
          const selectable = canAct;
          return (
            <DevCard
              key={cardId}
              card={card}
              theme={theme}
              affordance={affordanceFor(card, buyNow)}
              selected={selection?.kind === "visible" && selection.cardId === cardId}
              interactive={selectable}
              shortfall={me !== undefined ? missingGems(card, me) : null}
              showShortfallBadge={showShortfallBadge}
              {...artProp(cardArtUrl(card))}
              onSelect={() => setSelection({ kind: "visible", tier, index, cardId })}
            />
          );
        })}
      </AnimatePresence>
    );
  }

  // The market: identical markup in the desktop board-center and the tablet baize (specs/04
  // puts the same three tier rows under its own bank+nobles top strip). `docked` is already
  // false whenever `isTablet` is true, so reusing this one node never puts the desktop dock
  // inside the tablet layout by accident. Phone (specs/05) doesn't reuse this node - its deck
  // is a separate button, not inline with the row - but does reuse `cardsForTier` above.
  const marketNode = (
    <main className={`board-center ${docked ? "board-center--docked" : ""}`}>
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
            {cardsForTier(tier)}
          </div>
        ))}
      </div>

      {/* specs/03: below 1600px wide, on your own turn, the action panel docks here instead of
          living in the rail - see `docked` above. */}
      {docked && <div className="action-dock">{actionPanel}</div>}
    </main>
  );

  const tierSections = ([3, 2, 1] as const).map((tier) => ({
    tier,
    deck: (
      <DeckButton
        theme={theme}
        tier={tier}
        count={view.rows[tier].deckCount}
        interactive={canAct && reservableDeck(tier)}
        onSelect={() => setSelection({ kind: "deck", tier })}
      />
    ),
    cards: cardsForTier(tier),
  }));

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
        {/* A user asked for whose-turn-it-is to be visible "without having to look at the
            rail" - the rail's own copy of this same `prompt` is still the one place with full
            detail (the bullet list, the Pass button), this is purely a duplicate glance-check.
            Desktop only (phone/tablet each already put turn status in their own sticky top
            bar); floats above the baize rather than taking a layout slot, so it never pushes
            board content down the one time a headline runs long.

            Centred over the baize column only, not the full screen (which would bias it toward
            the rail) - `right: <rail width + .board-grid's own gap>` shrinks the flex box this
            is centred in down to exactly the baize column's own span, reusing `narrowRail` since
            that's the same 1599px breakpoint `.board-grid`'s own CSS switches the rail's fixed
            width at (420px -> 372px). `.board-screen`'s padding doesn't need accounting for
            here even though this is `position: fixed` (viewport-relative, not board-screen-
            relative): it's identical on the screen's left and right edges, so it shifts both
            ends of the baize column's true span by the same amount and cancels out of the
            midpoint.

            `top-7` (28px) sits it just past the baize panel's own dashed "stitching" hairline
            (`.board-baize::before`, 9px inset into a panel whose own top edge lands around 12px
            down - a user first asked for this above that line, in the ~20px sliver between the
            screen's own edge and it, then asked for it below the line instead, with room to be
            `"large"`-sized (see ActionPrompt) - inside the open felt there's no tight band to
            fit into any more. */}
        {!isTablet && !isPhone && (
          // Inline `position`/`zIndex` rather than the Tailwind `fixed`/`z-40` classes:
          // `.board-screen > *` (above) sets every one of this element's direct children to
          // `position: relative; z-index: 1` - a plain class has the same specificity as that
          // rule and loses once Tailwind's utility layer isn't the one that happens to come
          // last in the compiled stylesheet, silently turning "float above everything" back
          // into "sit inline at the top of the document, tied in stacking order with
          // `.board-grid` and painted first since it comes first in the DOM." Inline styles
          // always win regardless of layer order.
          <div
            className="pointer-events-none left-0 top-7 flex justify-center"
            style={{ position: "fixed", zIndex: 40, right: narrowRail ? 380 : 428 }}
          >
            <div className="pointer-events-auto drop-shadow-lg">
              <ActionPrompt prompt={prompt} headlineOnly size="large" />
            </div>
          </div>
        )}
        {/* Same `.board-screen > *` stacking gotcha as the turn banner above, same fix (inline
            position/z-index). Unlike that banner, shown on every layout (phone/tablet included)
            and gated on `showFinalRoundBanner` rather than a render condition - it's a one-time
            announcement, not an ambient status (RailHeader's own copy is that, shown for the
            whole final round in every layout's header already). */}
        <div className="pointer-events-none left-0 right-0 top-7 flex justify-center" style={{ position: "fixed", zIndex: 45 }}>
          <AnimatePresence>
            {showFinalRoundBanner && (
              <motion.div
                initial={{ opacity: 0, y: -12, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="ch-label rounded-full border border-dashed border-[var(--gilt-hi)] bg-black/80 px-5 py-2 text-sm text-[var(--gilt-hi)] shadow-lg"
              >
                Final round — ends after {endsAfterName}'s turn
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {/* -------------------------------------------------------------- board */}
        {isTablet ? (
          <TabletBoard
            view={view}
            theme={theme}
            names={names}
            me={me}
            roomCode={roomCode}
            unreadChat={unreadChat}
            onLeave={() => {
              if (window.confirm("Leave this game and go back to the menu?")) onNewGame();
            }}
            onOpenChat={() => {
              setSideTab("chat");
              setPanelOpen(true);
            }}
            onOpenMenu={() => setPanelOpen(true)}
            bank={view.bank}
            draft={draft}
            canClickGem={canClickGem}
            onClickGem={clickGem}
            nobleTiles={nobleTiles}
            visitedNobleSlots={visitedNobleSlots}
            marketNode={marketNode}
            actionPanel={actionPanel}
            buyableReservedIds={buyableReservedIds}
            pay={seatPay}
            selectedReservedId={selection?.kind === "reserved" ? selection.cardId : null}
            onSelectReserved={(cardId: string) => {
              if (canAct) setSelection({ kind: "reserved", cardId });
            }}
            localSelectionActive={selection !== null}
          />
        ) : isPhone ? (
          <PhoneBoard
            view={view}
            theme={theme}
            names={names}
            me={me}
            roomCode={roomCode}
            unreadChat={unreadChat}
            onLeave={() => {
              if (window.confirm("Leave this game and go back to the menu?")) onNewGame();
            }}
            onOpenChat={() => {
              setSideTab("chat");
              setPanelOpen(true);
            }}
            onOpenMenu={() => setPanelOpen(true)}
            bank={view.bank}
            draft={draft}
            canClickGem={canClickGem}
            onClickGem={clickGem}
            nobleTiles={nobleTiles}
            visitedNobleSlots={visitedNobleSlots}
            tierSections={tierSections}
            prompt={prompt}
            actionPanel={actionPanel}
            buyableReservedIds={buyableReservedIds}
            pay={seatPay}
            selectedReservedId={selection?.kind === "reserved" ? selection.cardId : null}
            onSelectReserved={(cardId: string) => {
              if (canAct) setSelection({ kind: "reserved", cardId });
            }}
          />
        ) : (
          <div className="board-grid">
            {/* The baize: the raised felt panel framing the bank, the market and the nobles
                together (specs/01), rather than the three of them sitting on bare walnut. */}
            <div className="board-baize">
              {/* The bank: a vertical pile of tokens, on its own now that nobles have their own
                  column rather than sharing a top strip with it. */}
              <aside className="board-bank flex min-h-0 flex-col items-center gap-2 overflow-y-auto">
                <TokenBank theme={theme} bank={view.bank} draft={draft} canClick={canClickGem} onClick={clickGem} />
              </aside>

              {marketNode}

              {/* Nobles: their own column between the market and the player rail, not a top
                  strip - matching the design, and leaving the market's own row heights alone. */}
              <aside className="board-nobles flex min-h-0 flex-col items-center gap-2 overflow-y-auto">
                <span className="ch-label shrink-0 text-[11px] text-[var(--gilt)]">nobles</span>
                {nobleTiles}
                {visitedNobleSlots}
              </aside>
            </div>

            {/* The player rail: every seat, you included, each the same component at a
                different density. Rendering your own seat here - and nowhere else - is what
                keeps every flight anchor claimed exactly once. */}
            <PlayerRail
              view={view}
              theme={theme}
              names={names}
              me={me}
              roomCode={roomCode}
              unreadChat={unreadChat}
              onLeave={() => {
                if (window.confirm("Leave this game and go back to the menu?")) onNewGame();
              }}
              onOpenChat={() => {
                setSideTab("chat");
                setPanelOpen(true);
              }}
              onOpenMenu={() => setPanelOpen(true)}
              buyableReservedIds={buyableReservedIds}
            pay={seatPay}
              selectedReservedId={selection?.kind === "reserved" ? selection.cardId : null}
              onSelectReserved={(cardId: string) => {
                if (canAct) setSelection({ kind: "reserved", cardId });
              }}
              localSelectionActive={selection !== null}
              actionPanel={docked ? null : actionPanel}
            />
          </div>
        )}

        <SidePanel
          theme={theme}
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
          showShortfallBadge={showShortfallBadge}
          onToggleShortfallBadge={(value) => {
            setShowShortfallBadge(value);
            saveShowShortfallBadge(value);
          }}
        />

        {errorMessage !== null && (
          <div
            style={{ position: "fixed", zIndex: 50 }}
            className="ch-body bottom-4 left-1/2 -translate-x-1/2 rounded bg-[var(--oxblood)] px-4 py-2 text-sm text-[var(--cream)] shadow-lg"
          >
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

        {view.phase === "finished" && !gameOverDismissed && (
          <GameOverScreen
            view={view}
            names={names}
            onNewGame={onNewGame}
            onOpenLog={() => {
              setSideTab("log");
              setPanelOpen(true);
            }}
            onClose={() => setGameOverDismissed(true)}
          />
        )}

        {/* Cards, tokens and nobles in transit. A fixed overlay, so it is drawn over
            everything and is not clipped by the board's own overflow. */}
        <FlightLayer flights={flights} theme={theme} onDone={retire} />
      </AnchorProvider>
    </div>
  );
}
