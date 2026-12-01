import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { BACK_ART_KEYS, CARD_ART_KEYS, GEM_ART_KEYS, NOBLE_ART_KEYS } from "@splendor/art";
import { describe, expect, it } from "vitest";

/**
 * Guards the art pack as a *set*, which is the failure `lib/artPack.ts` deliberately cannot
 * raise: a missing illustration there is not an error, it just renders the card bare.
 *
 * An earlier version of this file failed on any partial pack. That was wrong. The illustrations
 * arrive a bucket at a time over many sittings, and refusing to commit them until all of them
 * exist would mean weeks of work living in a downloads folder. A card without art renders
 * exactly as it did before M7 - a state this project shipped for months - so a partial pack is
 * a working configuration, not a broken one.
 *
 * What is still worth failing over is a file that will never be used or will not load: a
 * filename that is not a real art key, something that is not actually WebP, or an image heavy
 * enough to matter on a phone. Those are hard. Completeness is reported, not enforced.
 */

const ART_ROOT = join(import.meta.dirname, "..", "src", "art");

/** Art keys actually on disk, i.e. `t1-ruby-a.webp` -> `t1-ruby-a`. */
function keysOnDisk(folder: string): readonly string[] {
  try {
    return readdirSync(join(ART_ROOT, folder))
      .filter((name) => name.endsWith(".webp"))
      .map((name) => name.replace(/\.webp$/, ""))
      .sort();
  } catch {
    return [];
  }
}

const SETS = [
  { folder: "cards", keys: CARD_ART_KEYS },
  { folder: "nobles", keys: NOBLE_ART_KEYS },
  { folder: "gems", keys: GEM_ART_KEYS },
  { folder: "backs", keys: BACK_ART_KEYS },
].map((set) => ({ ...set, onDisk: keysOnDisk(set.folder) }));

describe("art pack", () => {
  it("reports how much of the pack has been drawn", () => {
    // Informational on purpose - see the note at the top of this file. The count is progress,
    // not a failure; the assertion is only that we are counting a sane set.
    const summary = SETS.map((s) => `${s.onDisk.length}/${s.keys.length} ${s.folder}`).join(", ");
    const missing = SETS.flatMap((s) => s.keys.filter((k) => !s.onDisk.includes(k)));
    console.log(`art pack: ${summary}${missing.length > 0 ? ` (${missing.length} to draw)` : " - complete"}`);

    for (const set of SETS) {
      expect(set.onDisk.length, set.folder).toBeLessThanOrEqual(set.keys.length);
    }
  });

  it("ships nothing the game will never ask for", () => {
    for (const set of SETS) {
      const wanted = new Set([...set.keys]);
      expect(set.onDisk.filter((k) => !wanted.has(k)), set.folder).toEqual([]);
    }
  });

  it("keeps every image under 80 KB, so the whole pack stays a short download", () => {
    const tooBig: string[] = [];
    for (const set of SETS) {
      for (const key of set.onDisk) {
        const bytes = statSync(join(ART_ROOT, set.folder, `${key}.webp`)).size;
        if (bytes > 80 * 1024) tooBig.push(`${set.folder}/${key}.webp is ${Math.round(bytes / 1024)} KB`);
      }
    }
    expect(tooBig).toEqual([]);
  });

  it("ships real WebP files rather than placeholders", () => {
    for (const set of SETS) {
      for (const key of set.onDisk) {
        const head = readFileSync(join(ART_ROOT, set.folder, `${key}.webp`)).subarray(0, 12);
        expect(head.subarray(0, 4).toString("ascii"), `${set.folder}/${key}`).toBe("RIFF");
        expect(head.subarray(8, 12).toString("ascii"), `${set.folder}/${key}`).toBe("WEBP");
      }
    }
  });
});
