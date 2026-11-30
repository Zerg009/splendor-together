import { useState } from "react";
import { copyToClipboard } from "../lib/clipboard.js";

export function CopyButton({ text, label, className }: { readonly text: string; readonly label: string; readonly className?: string }) {
  const [copied, setCopied] = useState(false);

  async function handleClick(): Promise<void> {
    const ok = await copyToClipboard(text);
    if (!ok) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      onClick={handleClick}
      className={
        className ??
        "inline-flex items-center gap-1 rounded border border-stone-300 px-2 py-1 text-xs font-semibold text-stone-600 hover:bg-stone-50"
      }
    >
      {copied ? "Copied!" : label}
    </button>
  );
}
