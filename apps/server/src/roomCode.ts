import { randomInt } from "node:crypto";

/** Excludes 0/O and 1/I, which are easy to misread when a friend reads a code out loud. */
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRoomCode(length = 5): string {
  let code = "";
  for (let i = 0; i < length; i++) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

/** Codes are typed by hand, so accept lowercase and trim whitespace before matching. */
export function normalizeRoomCode(code: string): string {
  return code.trim().toUpperCase();
}
