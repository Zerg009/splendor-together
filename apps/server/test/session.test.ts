import { describe, expect, it } from "vitest";
import { createSessionToken, verifySessionToken } from "../src/session.js";

describe("session tokens", () => {
  it("round-trips roomCode and seat", () => {
    const token = createSessionToken("s3cret", "ABCDE", 2);
    expect(verifySessionToken("s3cret", token)).toEqual({ roomCode: "ABCDE", seat: 2 });
  });

  it("rejects a token signed with a different secret", () => {
    const token = createSessionToken("s3cret", "ABCDE", 0);
    expect(verifySessionToken("other-secret", token)).toBeNull();
  });

  it("rejects a tampered payload even with a valid-looking signature shape", () => {
    const token = createSessionToken("s3cret", "ABCDE", 0);
    const parts = token.split(".");
    const tampered = [parts[0], "9", parts[2], parts[3]].join("."); // seat 0 -> 9
    expect(verifySessionToken("s3cret", tampered)).toBeNull();
  });

  it("rejects a tampered room code", () => {
    const token = createSessionToken("s3cret", "ABCDE", 0);
    const parts = token.split(".");
    const tampered = ["ZZZZZ", parts[1], parts[2], parts[3]].join(".");
    expect(verifySessionToken("s3cret", tampered)).toBeNull();
  });

  it("rejects garbage input without throwing", () => {
    for (const bad of ["", "not-a-token", "a.b.c", "a.b.c.d.e", "....", "a.-1.c.d"]) {
      expect(() => verifySessionToken("s3cret", bad)).not.toThrow();
      expect(verifySessionToken("s3cret", bad)).toBeNull();
    }
  });

  it("produces a different token each time, even for the same room and seat", () => {
    const a = createSessionToken("s3cret", "ABCDE", 0);
    const b = createSessionToken("s3cret", "ABCDE", 0);
    expect(a).not.toBe(b);
    // both still verify to the same payload
    expect(verifySessionToken("s3cret", a)).toEqual(verifySessionToken("s3cret", b));
  });
});
