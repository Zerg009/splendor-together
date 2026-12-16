import type { ThemePack } from "@splendor/art";
import type { RedactedLogEntry } from "@splendor/protocol";
import { AnimatePresence, motion } from "motion/react";
import type { ChatLine } from "../lib/store.js";
import { ChatBox } from "./ChatBox.js";
import { GameLog } from "./GameLog.js";

/**
 * The log and chat live in a drawer rather than on the board: together they were taking ~192px
 * of the vertical budget the one-screen layout needs. Putting them here also finally makes chat
 * available during a game - until now it existed only in the lobby.
 *
 * `tab` is controlled by the parent rather than owned here, so a dedicated chat button in the
 * board's header can jump straight to the chat tab (and clear its own unread badge) without this
 * component needing to know anything about unread counts.
 */
export function SidePanel({
  theme,
  open,
  onClose,
  tab,
  onTabChange,
  log,
  names,
  chat,
  mySeat,
  onSendChat,
  onSendEmote,
  showShortfallBadge,
  onToggleShortfallBadge,
}: {
  readonly theme: ThemePack;
  readonly open: boolean;
  readonly onClose: () => void;
  readonly tab: "log" | "chat";
  readonly onTabChange: (tab: "log" | "chat") => void;
  readonly log: readonly RedactedLogEntry[];
  readonly names: readonly string[];
  readonly chat: readonly ChatLine[];
  readonly mySeat: number;
  readonly onSendChat: (text: string) => void;
  readonly onSendEmote: (emote: string) => void;
  /** The one preference this drawer doubles as a settings surface for - see lib/preferences.ts
   *  and DevCard.tsx's `ShortfallTooltip`/`StillNeed`. Not a `log`/`chat` tab of its own: it's a
   *  standing setting, not a feed with content to read, so it sits as a plain row instead. */
  readonly showShortfallBadge: boolean;
  readonly onToggleShortfallBadge: (value: boolean) => void;
}) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            // Inline position/z-index: `.board-screen > *` (unlayered) beats Tailwind utilities.
            style={{ position: "fixed", inset: 0, zIndex: 30 }}
            className="bg-black/40"
          />
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.2 }}
            // `position` is set inline, not just via the `fixed` class: Motion's own transform
            // handling on this element was otherwise winning the cascade and leaving it
            // `position: relative`, collapsing the drawer to its content size in the document
            // flow instead of a full-height panel pinned to the right edge.
            style={{ position: "fixed", width: 400, zIndex: 40 }}
            className="parchment-surface inset-y-0 right-0 flex max-w-full flex-col shadow-2xl"
          >
            <div className="flex items-center gap-1 border-b border-[var(--ink)]/15 p-2">
              <span className="ch-heading flex-1 px-2 text-sm text-[var(--ink)]">Log &amp; chat</span>
              {(["log", "chat"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onTabChange(t)}
                  className={`rounded px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    tab === t ? "bg-[var(--gilt)] text-[var(--ink)]" : "text-[var(--ink)]/50 hover:text-[var(--ink)]/80"
                  }`}
                >
                  {t === "log" ? "Game log" : "Chat"}
                </button>
              ))}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="rounded px-2 py-1.5 text-sm font-semibold text-[var(--ink)]/60 hover:text-[var(--ink)]"
              >
                &times;
              </button>
            </div>

            {/* A standing setting, not a feed - lives as a plain row rather than a third tab
                alongside the log/chat content above. Off by default (lib/preferences.ts): the
                hover tooltip over an out-of-reach card already shows the same "missing gems"
                information without needing this turned on. */}
            <label className="flex cursor-pointer items-center justify-between gap-2 border-b border-[var(--ink)]/15 px-4 py-2 text-xs text-[var(--ink)]/80">
              <span>Show "still need" badge on cards</span>
              <input
                type="checkbox"
                checked={showShortfallBadge}
                onChange={(e) => onToggleShortfallBadge(e.target.checked)}
                className="h-4 w-4 accent-[var(--gilt)]"
              />
            </label>

            <div className="min-h-0 flex-1 p-2">
              {tab === "log" ? (
                <GameLog theme={theme} log={log} names={names} className="h-full" />
              ) : (
                <ChatBox chat={chat} mySeat={mySeat} onSend={onSendChat} onEmote={onSendEmote} className="h-full" />
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
