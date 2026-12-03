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
}: {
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
            className="fixed inset-0 z-30 bg-black/40"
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
            style={{ position: "fixed" }}
            className="inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col bg-[#102a1c] shadow-2xl"
          >
            <div className="flex items-center gap-1 border-b border-white/10 p-2">
              {(["log", "chat"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onTabChange(t)}
                  className={`flex-1 rounded px-3 py-1.5 text-sm font-semibold capitalize transition ${
                    tab === t ? "bg-white/15 text-white" : "text-white/50 hover:text-white/80"
                  }`}
                >
                  {t === "log" ? "Game log" : "Chat"}
                </button>
              ))}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close panel"
                className="rounded px-2 py-1.5 text-sm font-semibold text-white/60 hover:text-white"
              >
                &times;
              </button>
            </div>

            <div className="min-h-0 flex-1 p-2">
              {tab === "log" ? (
                <GameLog log={log} names={names} className="h-full" />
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
