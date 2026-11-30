/** Persists just enough to resume a session after a refresh: who you were, and where. */

const SESSION_KEY = "splendor.session";
const NAME_KEY = "splendor.name";

export interface StoredSession {
  readonly name: string;
  readonly roomCode: string;
  readonly sessionToken: string;
}

function isStoredSession(value: unknown): value is StoredSession {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.name === "string" && typeof v.roomCode === "string" && typeof v.sessionToken === "string";
}

export function loadSession(): StoredSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return isStoredSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveSession(session: StoredSession): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    localStorage.setItem(NAME_KEY, session.name);
  } catch {
    // localStorage can throw in a private window or with site data blocked; a resumable
    // session is a convenience, not a requirement, so failing silently is correct here.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function loadLastName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}
