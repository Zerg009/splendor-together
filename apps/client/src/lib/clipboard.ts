/** Copies `text` to the clipboard, falling back to the legacy execCommand approach for a
 *  browser/context where the modern Clipboard API is unavailable. Returns whether it worked. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText !== undefined) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the legacy fallback below
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

/** Pure logic, kept separate from `buildInviteLink`'s DOM access below so it can be
 *  unit-tested without a browser environment. Sets `room` on the given URL, preserving every
 *  other param already there (notably `?server=`, carried over from a `pnpm play` link). */
export function withRoomParam(href: string, roomCode: string): string {
  const url = new URL(href);
  url.searchParams.set("room", roomCode);
  return url.toString();
}

/** The current page URL with `room` set, so a pasted link skips typing the code by hand. */
export function buildInviteLink(roomCode: string): string {
  return withRoomParam(window.location.href, roomCode);
}
