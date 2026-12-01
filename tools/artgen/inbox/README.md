# Drop generated images here

Name each file after its art key, exactly as [`../QUEUE.md`](../QUEUE.md) heads each prompt:

```
t1-diamond-a.jpg      t2-ruby-c.png       charles-v.jpg
```

`.jpg`, `.jpeg`, `.png` and `.webp` are all accepted, and the aspect ratio does not need to be
7:10 - the installer crops to the card shape, keeping the most visually interesting region.

Then, from anywhere in the repo:

```bash
pnpm --filter @splendor/artgen install-art
```

It crops, resizes, encodes WebP into `apps/client/src/art/`, prints each file's size, names
anything that is not a valid art key, and lists what is still to draw. Safe to re-run, and safe
to run with only a few images present - cards without art simply render bare.

Worth running afterwards:

```bash
pnpm --filter @splendor/artgen check-contrast
```

which measures whether the white prestige numeral still reads against each new painting.

Nothing in this folder is committed. The WebP files it produces are.
