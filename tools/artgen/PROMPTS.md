# The art pack recipe

Everything needed to produce the 45 card illustrations and 10 noble portraits, written down so
the run can be resumed, redone, or handed to a different image generator without re-deriving any
of it.

## The one decision that matters

**The gem colour must come from what is physically in the scene, not from a filter over it.**

Four approaches were generated and compared before settling on this:

| | result |
|---|---|
| Dusk scene + heavy colour wash | Dramatic, but near-monochrome and gloomy across twelve cards at once, and fine detail turns to mush at 187px |
| Daylight, subtle tint | The best painting of the four, but the colour stops coding the gem, which loses the board a signal |
| Daylight restyled through a colour filter | Composition survives perfectly (image-reference restyling works), but it reads as a filter laid over a picture |
| **Daylight, built from coloured materials** | **Chosen.** Red brick and crimson banners rather than red light. Stays a painting, still reads as its gem instantly |

## Style suffix — append to every card prompt

> Painterly Renaissance-era oil illustration, visible brushwork, naturalistic colour with real
> shadows and highlights, late afternoon light, one strong focal subject, uncluttered and
> readable from a distance, small distant figures in period dress. No text, no lettering, no
> numbers, no borders or frame. Vertical composition.

Aspect ratio `PORTRAIT_2_3` — the closest available to the card's 7:10, and the installer crops
the difference.

"Uncluttered and readable from a distance" is doing real work: cards draw at about 190px on a
1366×768 laptop, so a busy facade becomes noise. Strong silhouette, clear focal subject.

## Subject by tier

Grandeur scales with tier, the way it does in the physical game.

| variant | tier 1 — humble work | tier 2 — trade | tier 3 — wealth |
|---|---|---|---|
| **a** | a quarry or mine working | a merchant house or guild hall | a palace facade |
| **b** | a craftsman's workshop or forge | a river quay with barges | a cathedral |
| **c** | a market stall or small street | a caravan on a road | a grand harbour or treasury |

## Materials by colour

The colour clause for each bucket. Pick the ones that suit the subject.

| colour | materials and light |
|---|---|
| **diamond** | pale limestone, whitewashed walls, chalk, white stone dust, snow, bleached linen, cool silver-grey sky |
| **sapphire** | blue-grey slate, indigo-dyed cloth, cobalt tiles, deep blue shadows on wet stone, dusk sky, river water |
| **emerald** | verdigris copper roofs, ivy and moss, green glazed tiles, forest canopy, green-stained water |
| **ruby** | red brick, rose-coloured stone, crimson banners and awnings, terracotta roof tiles, warm red-gold sky |
| **onyx** | dark basalt, wet black slate, charcoal and soot, iron and ironwork, heavy grey-black sky, night |

### Worked example (`t1-diamond-a`, generated and approved)

> A chalk and pale limestone quarry cut into a hillside, whitewashed sheds, drifts of white stone
> dust, bleached cut blocks stacked on the ground, cool silver-grey sky. *[style suffix]*

### Nobles

Ten portraits, keyed by noble id. Dignified half-length figures in sixteenth-century European
court dress against a plain dark ground, each distinct in age, bearing and costume colour.
**Not** portraits of real historical people, even though the nobles carry historical names — the
names are the engine's data, the faces are ours. The tile crops to the top of the image, so put
the face in the upper third.

## Workflow

Image generation and design wrapping both consume the same Canva credit quota, and that quota
is what stopped the first run after five images. The per-image cost is one generation; the
download is what to batch.

1. **Generate** each illustration (`generate-image`, `PORTRAIT_2_3`). Fire several in one go and
   poll them together — each takes two or three polls.
2. **Wrap for download.** Generated media has no direct download URL: its only public URL is a
   signed 133×200 thumbnail, and editing the dimensions into that URL returns 403. The way out
   is a design. `create-design` accepts **up to 10 references**, so wrap ten images in one
   multi-page design — brief: *one supplied image per page, filling the page edge to edge, no
   text, no borders, no decoration of any kind.* This was verified to come back clean, with
   nothing added.
3. **Export** that design once (`export-design`, jpg, width 960). It returns **one download URL
   per page**, in reference order.
4. **Download** them to a folder, named after their art keys: `t2-ruby-a.jpg`, `charles-v.jpg`.
5. **Install:**
   ```bash
   pnpm --filter @splendor/artgen install-art <that-folder>
   ```
   It crops to 7:10, resizes, encodes WebP, prints each file's size, reports anything not named
   after a real art key, and lists what is still missing. `apps/client/test/artPack.test.ts`
   then enforces that the pack is complete rather than half-installed.

Any other generator works just as well — the installer only cares about filenames.
