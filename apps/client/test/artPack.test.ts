import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { CARD_ART_KEYS, NOBLE_ART_KEYS } from "@splendor/art";
import { describe, expect, it } from "vitest";

/**
 * Guards the art pack as a *set*, which is the failure `lib/artPack.ts` deliberately cannot
 * raise: a missing illustration there is not an error, it just renders the card bare.
 *
 * An earlier version of this file failed on any partial pack. That was wrong. The illustrations
 * arrive a bucket at a time over many sittings, and refusing to commit them until all 55 exist
 * would mean weeks of work living in a downloads folder. A card without art renders exactly as
 * it did before M7 - a state this project shipped for months - so a partial pack is a working
 * configuration, not a broken one.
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

const cardsOnDisk = keysOnDisk("cards");
const noblesOnDisk = keysOnDisk("nobles");

describe("art pack", () => {
  it("reports how much of the pack has been drawn", () => {
    const missingCards = [...CARD_ART_KEYS].filter((k) => !cardsOnDisk.includes(k));
    const missingNobles = [...NOBLE_ART_KEYS].filter((k) => !noblesOnDisk.includes(k));

    // Informational on purpose - see the note at the top of this file. The assertion is only
    // that we are counting a sane set; the count itself is progress, not a failure.
    console.log(
      `art pack: ${cardsOnDisk.length}/${CARD_ART_KEYS.length} cards, ` +
        `${noblesOnDisk.length}/${NOBLE_ART_KEYS.length} nobles` +
        (missingCards.length + missingNobles.length > 0 ? ` (${missingCards.length + missingNobles.length} to draw)` : " - complete"),
    );

    expect(cardsOnDisk.length).toBeLessThanOrEqual(CARD_ART_KEYS.length);
    expect(noblesOnDisk.length).toBeLessThanOrEqual(NOBLE_ART_KEYS.length);
  });

  it("ships nothing the game will never ask for", () => {
    const wanted = new Set([...CARD_ART_KEYS]);
    expect(cardsOnDisk.filter((k) => !wanted.has(k))).toEqual([]);
    const wantedNobles = new Set([...NOBLE_ART_KEYS]);
    expect(noblesOnDisk.filter((k) => !wantedNobles.has(k))).toEqual([]);
  });

  it("keeps every illustration under 80 KB, so the whole pack stays a short download", () => {
    const tooBig: string[] = [];
    for (const [folder, keys] of [
      ["cards", cardsOnDisk],
      ["nobles", noblesOnDisk],
    ] as const) {
      for (const key of keys) {
        const bytes = statSync(join(ART_ROOT, folder, `${key}.webp`)).size;
        if (bytes > 80 * 1024) tooBig.push(`${folder}/${key}.webp is ${Math.round(bytes / 1024)} KB`);
      }
    }
    expect(tooBig).toEqual([]);
  });

  it("ships real WebP files rather than placeholders", () => {
    for (const [folder, keys] of [
      ["cards", cardsOnDisk],
      ["nobles", noblesOnDisk],
    ] as const) {
      for (const key of keys) {
        const head = readFileSync(join(ART_ROOT, folder, `${key}.webp`)).subarray(0, 12);
        expect(head.subarray(0, 4).toString("ascii"), `${folder}/${key}`).toBe("RIFF");
        expect(head.subarray(8, 12).toString("ascii"), `${folder}/${key}`).toBe("WEBP");
      }
    }
  });
});
