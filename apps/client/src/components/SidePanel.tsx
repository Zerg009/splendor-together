import type { RedactedLogEntry } from "@splendor/protocol";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import type { ChatLine } from "../lib/store.js";
import { ChatBox } from "./ChatBox.js";
import { GameLog } from "./GameLog.js";

/**
 * The log and chat live in a drawer rather than on the board: together they were taking ~192px
 * of the vertical budget the one-screen layout needs. Putting them here also finally makes chat
 * available during a game - until now it existed only in the lobby.
 */
export function SidePanel({
  open,
  onClose,
  log,
  names,
  chat,
  mySeat,
  onSendChat,
  onSendEmote,
}: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly log: readonly RedactedLogEntry[];
  readonly names: readonly string[];
  readonly chat: readonly ChatLine[];
  readonly mySeat: number;
  readonly onSendChat: (text: string) => void;
  readonly onSendEmote: (emote: string) => void;
}) {
  const [tab, setTab] = useState<"log" | "chat">("log");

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
            className="fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col bg-[#102a1c] shadow-2xl"
          >
            <div className="flex items-center gap-1 border-b border-white/10 p-2">
              {(["log", "chat"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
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
