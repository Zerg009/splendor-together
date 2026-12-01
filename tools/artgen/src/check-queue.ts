import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { BACK_ART_KEYS, CARD_ART_KEYS, GEM_ART_KEYS, NOBLE_ART_KEYS } from "@splendor/art";

/**
 * Checks QUEUE.md against the real art keys.
 *
 * The queue is the only place the filenames are written out by hand, and a typo there does not
 * surface until an image has been drawn, downloaded and rejected by `install-art` - or worse,
 * silently never used. Cheap to verify, so verify it.
 */
const queuePath = resolve(import.meta.dirname, "..", "QUEUE.md");
const keys = [...readFileSync(queuePath, "utf8").matchAll(/^### \d+ [-—] `([^`]+)`$/gm)].map((m) => m[1]);

const expected = [...CARD_ART_KEYS, ...NOBLE_ART_KEYS, ...GEM_ART_KEYS, ...BACK_ART_KEYS];
const missing = expected.filter((k) => !keys.includes(k));
const unknown = keys.filter((k) => k !== undefined && !expected.includes(k));
const duplicated = keys.filter((k, i) => keys.indexOf(k) !== i);

console.log(`prompts in queue: ${keys.length}   expected keys: ${expected.length}`);
console.log(`missing a prompt: ${missing.length > 0 ? missing.join(", ") : "none"}`);
console.log(`not a real key:   ${unknown.length > 0 ? unknown.join(", ") : "none"}`);
console.log(`duplicated:       ${duplicated.length > 0 ? duplicated.join(", ") : "none"}`);

if (missing.length > 0 || unknown.length > 0 || duplicated.length > 0) process.exitCode = 1;
