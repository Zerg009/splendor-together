import { useState } from "react";
import type { ChatLine } from "../lib/store.js";

/** specs/10: "Emotes are wax-stamp buttons with words (e.g. 'Well played', 'Ouch!'), not emoji."
 *  specs/07 repeats the same rule generally: no emoji anywhere in the UI. */
const EMOTES = ["Well played", "Nice!", "Ouch!", "Thinking…", "GG", "Oops!"];

export function ChatBox({
  chat,
  mySeat,
  onSend,
  onEmote,
  className = "h-56",
}: {
  readonly chat: readonly ChatLine[];
  readonly mySeat: number | null;
  readonly onSend: (text: string) => void;
  readonly onEmote: (emote: string) => void;
  readonly className?: string;
}) {
  const [draft, setDraft] = useState("");

  function submit(): void {
    if (draft.trim().length === 0) return;
    onSend(draft);
    setDraft("");
  }

  return (
    <div className={`parchment-surface flex flex-col rounded-lg ${className}`}>
      <div className="flex-1 overflow-y-auto p-2 text-sm">
        {chat.length === 0 && <p className="text-[var(--ink)]/50">No messages yet.</p>}
        {chat.map((line, i) => {
          const mine = line.seat === mySeat;
          return (
            <div key={i} className={`mb-1.5 flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-lg px-2.5 py-1.5 ${
                  mine ? "bg-[var(--leather)] text-[var(--cream)]" : "border border-[var(--cream-2)] bg-[var(--cream)] text-[var(--ink)]"
                }`}
              >
                {!mine && <p className="ch-label text-[10px] opacity-60">{line.name}</p>}
                <p className={line.emote === true ? "ch-label text-xs italic" : "text-sm leading-snug"}>{line.text}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Wax-stamp emotes: a dashed-edged, stamped look rather than a flat button, so they read
          as their own thing and not as one more text-entry control. */}
      <div className="flex flex-wrap gap-1 border-t border-[var(--ink)]/15 p-1.5">
        {EMOTES.map((e) => (
          <button
            key={e}
            onClick={() => onEmote(e)}
            className="ch-label rounded-full border border-dashed border-[var(--oxblood)]/50 px-2 py-1 text-[10px] text-[var(--oxblood)] hover:bg-[var(--oxblood)]/10"
          >
            {e}
          </button>
        ))}
      </div>
      <div className="flex gap-1 border-t border-[var(--ink)]/15 p-1.5">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="Say something…"
          maxLength={500}
          className="min-h-11 flex-1 rounded border border-[var(--cream-2)] bg-[var(--cream)] px-2 py-1 text-sm text-[var(--ink)]"
        />
        <button
          onClick={submit}
          className="min-h-11 shrink-0 rounded bg-[var(--ink)] px-3 py-1 text-sm font-semibold text-[var(--cream)]"
        >
          Send
        </button>
      </div>
    </div>
  );
}
