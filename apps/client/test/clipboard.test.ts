import { describe, expect, it } from "vitest";
import { withRoomParam } from "../src/lib/clipboard.js";

describe("withRoomParam", () => {
  it("adds a room param to a bare URL", () => {
    expect(withRoomParam("https://zerg009.github.io/splendor-together/", "ABCDE")).toBe(
      "https://zerg009.github.io/splendor-together/?room=ABCDE",
    );
  });

  it("preserves an existing ?server= param alongside the new room param", () => {
    const result = withRoomParam("https://zerg009.github.io/splendor-together/?server=wss%3A%2F%2Fxyz.trycloudflare.com", "ABCDE");
    const url = new URL(result);
    expect(url.searchParams.get("server")).toBe("wss://xyz.trycloudflare.com");
    expect(url.searchParams.get("room")).toBe("ABCDE");
  });

  it("overwrites a stale room param rather than duplicating it", () => {
    const result = withRoomParam("https://example.com/?room=OLD123", "NEW456");
    const url = new URL(result);
    expect(url.searchParams.getAll("room")).toEqual(["NEW456"]);
  });

  it("preserves the path and leaves other params untouched", () => {
    const result = withRoomParam("https://example.com/splendor-together/?foo=bar", "ABCDE");
    const url = new URL(result);
    expect(url.pathname).toBe("/splendor-together/");
    expect(url.searchParams.get("foo")).toBe("bar");
    expect(url.searchParams.get("room")).toBe("ABCDE");
  });
});
