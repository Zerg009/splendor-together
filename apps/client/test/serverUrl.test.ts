import { describe, expect, it } from "vitest";
import { resolveServerUrl } from "../src/lib/serverUrl.js";

/**
 * This logic exists because a Cloudflare quick tunnel hands out a brand-new random hostname
 * every time it's started, so the client can't have one baked in at build time - it has to
 * come from the link a host shares each session. These tests are the priority order and the
 * validation that keeps a malformed or malicious query param from ever being used as a
 * WebSocket target.
 */

const base = { querySearch: "", stored: null, configured: undefined };

describe("resolveServerUrl", () => {
  it("prefers a valid ?server= query param over everything else", () => {
    const result = resolveServerUrl({
      ...base,
      querySearch: "?server=wss://xyz.trycloudflare.com",
      stored: "wss://stale.trycloudflare.com",
      configured: "wss://configured.example",
    });
    expect(result).toEqual({ url: "wss://xyz.trycloudflare.com", shouldPersist: true });
  });

  it("falls back to the stored value when there is no query param", () => {
    const result = resolveServerUrl({ ...base, stored: "wss://remembered.trycloudflare.com" });
    expect(result).toEqual({ url: "wss://remembered.trycloudflare.com", shouldPersist: false });
  });

  it("falls back to the build-time VITE_SERVER_URL when nothing else is set", () => {
    const result = resolveServerUrl({ ...base, configured: "wss://fixed.example" });
    expect(result).toEqual({ url: "wss://fixed.example", shouldPersist: false });
  });

  it("falls back to localhost when nothing at all is set", () => {
    const result = resolveServerUrl(base);
    expect(result).toEqual({ url: "ws://localhost:8080", shouldPersist: false });
  });

  it("ignores a malformed query param and falls through to the next source", () => {
    const result = resolveServerUrl({
      ...base,
      querySearch: "?server=not-a-websocket-url",
      stored: "wss://remembered.trycloudflare.com",
    });
    expect(result).toEqual({ url: "wss://remembered.trycloudflare.com", shouldPersist: false });
  });

  it("rejects a non-ws(s) scheme even if otherwise URL-shaped (no scheme smuggling)", () => {
    for (const bad of ["https://evil.example", "javascript:alert(1)", "data:text/html,x", "ftp://x"]) {
      const result = resolveServerUrl({ ...base, querySearch: `?server=${encodeURIComponent(bad)}` });
      expect(result.url, bad).toBe("ws://localhost:8080");
      expect(result.shouldPersist, bad).toBe(false);
    }
  });

  it("ignores a stored or configured value that is somehow invalid", () => {
    expect(resolveServerUrl({ ...base, stored: "not-a-url" })).toEqual({
      url: "ws://localhost:8080",
      shouldPersist: false,
    });
    expect(resolveServerUrl({ ...base, configured: "not-a-url" })).toEqual({
      url: "ws://localhost:8080",
      shouldPersist: false,
    });
  });

  it("accepts both ws:// and wss://", () => {
    expect(resolveServerUrl({ ...base, stored: "ws://localhost:9999" }).url).toBe("ws://localhost:9999");
    expect(resolveServerUrl({ ...base, stored: "wss://example.com" }).url).toBe("wss://example.com");
  });

  it("ignores unrelated query params", () => {
    const result = resolveServerUrl({ ...base, querySearch: "?foo=bar&baz=qux" });
    expect(result.url).toBe("ws://localhost:8080");
  });
});
