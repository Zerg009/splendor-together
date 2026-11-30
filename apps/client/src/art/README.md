# Card and noble illustrations

Generated for this project, not taken from the published game — see `docs/ROADMAP.md`.

Filenames are art *keys*, defined by `artKeyFor` / `nobleArtKey` in `packages/art`:

- `cards/t<tier>-<colour>-<variant>.webp` — 45 of them, 3 variants for each of the
  15 (tier × gem colour) buckets. Several cards share one illustration, the same way the
  physical game does.
- `nobles/<nobleId>.webp` — one portrait per noble, 10 in total.

`lib/artPack.ts` resolves a key to a bundled URL. A missing file is not an error: the card
simply renders without art, exactly as it did before M7. `test/artPack.test.ts` is what
notices, so a gap is caught in CI rather than as a blank card mid-game.
