const SERVER_URL_KEY = "splendor.serverUrl";
const DEFAULT_URL = "ws://localhost:8080";

function isValid(value: string): boolean {
  return /^wss?:\/\/.+/.test(value);
}

export interface ResolveServerUrlInput {
  /** `window.location.search`, e.g. "?server=wss://xyz.trycloudflare.com". */
  readonly querySearch: string;
  /** Whatever was previously saved via `localStorage`, or null if nothing was. */
  readonly stored: string | null;
  /** `import.meta.env.VITE_SERVER_URL`, a build-time value for a fixed deployment. */
  readonly configured: string | undefined;
}

export interface ResolveServerUrlResult {
  readonly url: string;
  /** True when `url` came from the query param and so should be persisted for next time. */
  readonly shouldPersist: boolean;
}

/**
 * Pure resolution logic, kept separate from `serverUrl()`'s DOM access below so it can be
 * unit-tested without a browser environment. Priority order, each step validated as a
 * `ws://` or `wss://` URL before being accepted:
 *   1. a `?server=` query param - lets a host share one link per session that already points
 *      at that session's server. This matters because a Cloudflare quick tunnel hands out a
 *      brand-new random hostname every time it's started: a value baked into the build at
 *      deploy time would only ever work for the one session it was built for.
 *   2. whatever was used last time, so a bookmarked/reopened tab keeps working without the
 *      query param every time.
 *   3. VITE_SERVER_URL, set at build time for a fixed deployment (e.g. an always-on server).
 *   4. ws://localhost:8080, for local development.
 */
export function resolveServerUrl(input: ResolveServerUrlInput): ResolveServerUrlResult {
  const fromQuery = new URLSearchParams(input.querySearch).get("server");
  if (fromQuery !== null && isValid(fromQuery)) return { url: fromQuery, shouldPersist: true };

  if (input.stored !== null && isValid(input.stored)) return { url: input.stored, shouldPersist: false };

  if (input.configured !== undefined && isValid(input.configured)) {
    return { url: input.configured, shouldPersist: false };
  }

  return { url: DEFAULT_URL, shouldPersist: false };
}

/** The DOM-touching wrapper `GameStore` actually calls. */
export function serverUrl(): string {
  try {
    const resolved = resolveServerUrl({
      querySearch: window.location.search,
      stored: localStorage.getItem(SERVER_URL_KEY),
      configured: import.meta.env.VITE_SERVER_URL,
    });
    if (resolved.shouldPersist) localStorage.setItem(SERVER_URL_KEY, resolved.url);
    return resolved.url;
  } catch {
    // localStorage/URL access can throw in a locked-down environment (private window, blocked
    // site data); the game still needs some address to try, so fall back to the build-time
    // config or the local-dev default rather than letting a thrown error block startup.
    const configured = import.meta.env.VITE_SERVER_URL;
    return typeof configured === "string" && isValid(configured) ? configured : DEFAULT_URL;
  }
}
