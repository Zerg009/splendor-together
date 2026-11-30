import { useState } from "react";
import type { ChatLine } from "../lib/store.js";

const EMOTES = ["👍", "😂", "😮", "🤔", "😤", "🎉"];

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
    <div className={`flex flex-col rounded-lg border border-stone-300 bg-white/90 ${className}`}>
      <div className="flex-1 overflow-y-auto p-2 text-sm">
        {chat.length === 0 && <p className="text-stone-400">No messages yet.</p>}
        {chat.map((line, i) => (
          <p key={i} className="mb-1">
            <span className={`font-semibold ${line.seat === mySeat ? "text-emerald-700" : "text-stone-700"}`}>
              {line.name}:
            </span>{" "}
            <span className="text-stone-800">{line.text}</span>
          </p>
        ))}
      </div>
      <div className="flex gap-1 border-t border-stone-200 p-1.5">
        {EMOTES.map((e) => (
          <button key={e} onClick={() => onEmote(e)} className="rounded px-1 text-lg hover:bg-stone-100">
            {e}
          </button>
        ))}
      </div>
      <div className="flex gap-1 border-t border-stone-200 p-1.5">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="Say something..."
          maxLength={500}
          className="flex-1 rounded border border-stone-300 px-2 py-1 text-sm"
        />
        <button onClick={submit} className="rounded bg-stone-700 px-3 py-1 text-sm font-semibold text-white">
          Send
        </button>
      </div>
    </div>
  );
}
