# Generation queue — 55 prompts

Paste-ready for Gemini (or any image generator). Every entry is headed by the **exact filename**
the image must be saved as; `install-art` matches on filename alone and ignores anything else.

The reasoning behind the style is in [PROMPTS.md](PROMPTS.md). This file is just the work.

---

## How to run it

1. **Start one new chat and keep all 55 in it.** Style consistency across the pack comes from the
   model holding context, so a fresh chat per image is the one thing that will wreck it.
2. **Paste the style brief below first**, on its own, before any scene.
3. Then paste scenes one at a time. Save each result as its filename: `t1-diamond-a.png` and so on.
   Extension doesn't matter — `.png`, `.jpg` and `.webp` are all accepted.
4. **Re-paste the style reminder every ten or so images**, and any time one comes back looking
   different. If one drifts badly, attach an earlier good image and ask for the same treatment.
5. Aspect ratio: ask for vertical/portrait. It does **not** need to be exactly 7:10 — the
   installer crops to the card shape, keeping the most visually interesting region.
6. When the folder is full:
   ```bash
   pnpm --filter @splendor/artgen install-art <folder>
   ```
   It reports each file's size, names anything that isn't a valid art key, and lists what's
   still missing. The pack can be installed in stages — cards without art just render bare.

### Paste this first

> I'm going to ask you for a series of 55 illustrations for a Renaissance-themed board game
> about gem merchants. They must all share one consistent style, so please hold this style brief
> for the whole conversation:
>
> Painterly Renaissance-era oil illustration. Visible brushwork and canvas texture. Naturalistic
> colour with real shadows and highlights — never a flat colour filter over the scene. Late
> afternoon light. One strong focal subject with a clear silhouette, uncluttered, readable at a
> glance when shrunk very small. Small distant figures in period dress for scale. Vertical
> portrait composition. No text, no lettering, no numbers, no signatures, no borders or frames.
>
> One rule matters more than the rest: **each image has a dominant colour, and that colour must
> come from the materials actually in the scene — red brick, blue slate, green copper — never
> from a coloured light or filter laid over the picture.**
>
> Reply "ready" and I'll send the first scene.

### Style reminder (re-paste when it drifts)

> Same style as before: painterly Renaissance oil, visible brushwork, naturalistic light, strong
> simple composition, vertical, no text. Colour from the materials in the scene, not a filter.

---

## Tier 1 — humble work (15)

Quarries, workshops, street markets. Plain, working scenes.

### 01 — `t1-diamond-a`
> A chalk and pale limestone quarry cut into a hillside, whitewashed sheds, drifts of white stone dust, bleached cut blocks stacked on the ground, cool silver-grey sky.

### 02 — `t1-diamond-b`
> A stonecutter's workshop, pale limestone blocks half-carved on trestles, white dust hanging in the light from a high window, whitewashed walls, chisels and mallets.

### 03 — `t1-diamond-c`
> A narrow street of whitewashed houses, bleached linen drying on lines overhead, a salt seller's stall with white crystal heaps, pale flagstones, soft overcast light.

### 04 — `t1-sapphire-a`
> A blue-grey slate quarry at the end of the day, split slate stacked in leaning piles, workers in indigo-dyed cloth, deep blue shadows across wet stone, cobalt dusk sky.

### 05 — `t1-sapphire-b`
> A dyer's workshop, great vats of indigo, lengths of blue-stained cloth hanging to dry overhead, blue-splashed stone floor, hands and aprons stained deep blue.

### 06 — `t1-sapphire-c`
> A fishmonger's stall on a canal quay at blue dusk, silver-blue fish on slate slabs, blue-painted shutters, dark blue water reflecting the last light.

### 07 — `t1-emerald-a`
> A green-stone quarry in a forest clearing, moss and ivy spilling over the cut rock face, ferns at the quarry lip, still green-stained water pooled at the bottom.

### 08 — `t1-emerald-b`
> A glassblower's workshop making green glass, racks of green bottles and flasks catching the light, a glowing furnace mouth, green reflections across the stone floor.

### 09 — `t1-emerald-c`
> A herb and vegetable market against ivy-covered walls, baskets of greens and cabbages, green canvas awnings, a mossy fountain, dappled light through leaves.

### 10 — `t1-ruby-a`
> A red clay pit with brick kilns smoking at its edge, stacks of fresh terracotta bricks, red earth tracked everywhere, a warm red-gold evening sky.

### 11 — `t1-ruby-b`
> A blacksmith's forge, red-hot iron on the anvil, glowing coals throwing red light across red brick walls, sparks, a leather-aproned smith at work.

### 12 — `t1-ruby-c`
> A street of red brick houses with crimson awnings, a spice seller's stall heaped with red paprika and saffron, terracotta roof tiles, warm low sun.

### 13 — `t1-onyx-a`
> A dark basalt quarry, black rock faces, wet black stone, iron tools and chains, a heavy grey-black sky threatening rain.

### 14 — `t1-onyx-b`
> A charcoal burner's yard, black conical charcoal mounds smoking, soot-stained sheds, baskets of charcoal, everything dusted dark grey-black.

### 15 — `t1-onyx-c`
> A night street of dark slate houses, a single lantern throwing warm light onto wet black cobbles, an ironmonger's stall of dark metalwork, deep shadow.

---

## Tier 2 — trade (15)

Merchant houses, quays, caravans. More substantial, more prosperous.

### 16 — `t2-diamond-a`
> A pale limestone merchant's house on a town square, white stone facade with tall windows, a white stone staircase, bleached awnings, bright soft daylight.

### 17 — `t2-diamond-b`
> A river quay of white stone, barges with pale canvas sails tied up, bales of bleached linen stacked on the dock, gulls, a wide silver sky.

### 18 — `t2-diamond-c`
> A merchant caravan crossing a high snowy pass, laden pack animals and muffled figures in a line, white drifts and bare pale rock, cold flat winter light.

### 19 — `t2-sapphire-a`
> A merchant's house with steep blue-grey slate roofs and blue-painted shutters, cobalt tiles set above the door, deep blue shadow in the street below.

### 20 — `t2-sapphire-b`
> A river quay at blue dusk, barges low in dark blue water, bales of indigo cloth on the dock, blue lanterns beginning to light, slate warehouses behind.

### 21 — `t2-sapphire-c`
> A merchant caravan following a river at twilight, the water deep blue, riders in indigo cloaks, blue-grey hills fading into a cobalt sky.

### 22 — `t2-emerald-a`
> A merchant's house with a verdigris copper roof gone bright green with age, ivy climbing the stonework, green shutters, a small walled garden.

### 23 — `t2-emerald-b`
> A river quay below a forested bank, moss-covered stone steps down to green water, barges loaded with timber, overhanging branches, green reflected light.

### 24 — `t2-emerald-c`
> A merchant caravan on a forest road, pack animals under a green canopy, moss and ferns along the verge, shafts of green-filtered sunlight.

### 25 — `t2-ruby-a`
> A red brick merchant guild hall on a market square, crimson banners hung between the windows, red awnings over the stalls below, terracotta roofs, warm red-gold sky.

### 26 — `t2-ruby-b`
> A quay lined with terracotta warehouses, ships with deep red sails furled, barrels and crates stacked on red brick paving, a burning sunset behind.

### 27 — `t2-ruby-c`
> A merchant caravan on a red-earth road through the European countryside at sunset, passing red-tiled farmhouses and a vineyard, mules under crimson blankets, long shadows, a red-gold sky. Not a desert: no mesas, no canyons, no covered wagons.

*(First attempt drifted to the American West - mesas, a prairie schooner, and a flatter, more
graphic rendering than the rest of the pack. "Red earth" plus "dusty road" reads as desert
unless the scene is anchored to Europe, which is what the extra clauses are for. Worth watching
on any other prompt whose colour word doubles as a landscape.)*

### 28 — `t2-onyx-a`
> A merchant's house of dark basalt and black timber at night, iron lanterns either side of a heavy black door, wet black cobbles, deep shadow.

### 29 — `t2-onyx-b`
> A quay in the rain, black water, dark ships' hulls, slick black stone, oilskinned figures, a heavy near-black sky.

### 30 — `t2-onyx-c`
> A merchant caravan travelling at night, dark silhouetted animals and riders, a single lantern, black hills under a starless sky.

---

## Tier 3 — wealth (15)

Palaces, cathedrals, great harbours. Grand and imposing.

### 31 — `t3-diamond-a`
> A white marble palace facade, long colonnade, broad pale steps, statues on the roofline, formal court below, clear bright daylight.

### 32 — `t3-diamond-b`
> A pale limestone cathedral rising above a snow-covered square, white towers and tracery, snow on every ledge, cold silver light.

### 33 — `t3-diamond-c`
> A great harbour of white marble, a pale lighthouse at the mole's end, ships with white sails at anchor, bright hazy sea light.

### 34 — `t3-sapphire-a`
> A palace with steep blue slate roofs and cobalt-tiled domes, blue-and-gold ironwork gates, deep blue shadows across pale stone, dusk sky.

### 35 — `t3-sapphire-b`
> A cathedral interior-facing facade with an enormous blue stained-glass rose window glowing at dusk, blue light spilling onto the steps below.

### 36 — `t3-sapphire-c`
> A great harbour at the blue hour, deep blue water, dark blue hulls, blue lanterns along the quay, a vast cobalt sky.

### 37 — `t3-emerald-a`
> A palace with verdigris copper domes and roofs gone brilliant green, formal box gardens and clipped hedges below, green marble terrace.

### 38 — `t3-emerald-b`
> A cathedral with tall green copper spires, ivy climbing the lower buttresses, moss in the stonework, green-tinged stained glass.

### 39 — `t3-emerald-c`
> A grand harbour with green glassy water, emerald banners on the harbour towers, copper-roofed warehouses gone green, forested headland beyond.

### 40 — `t3-ruby-a`
> A red sandstone palace at sunset, long crimson banners down the facade, rose-coloured stone glowing, a grand staircase, red-gold sky.

### 41 — `t3-ruby-b`
> A red brick cathedral with a great crimson rose window, terracotta roof tiles, red banners at the doors, warm evening light on the brickwork.

### 42 — `t3-ruby-c`
> A grand harbour at sunset, terracotta warehouses along the quay, tall ships with deep red sails, red light burning across the water.

### 43 — `t3-onyx-a`
> A palace of black basalt and dark marble, iron gates and black statuary, polished dark stone steps, a heavy slate-grey sky.

### 44 — `t3-onyx-b`
> A dark cathedral at night, black stone towers against a starless sky, iron lanterns at the doors, wet black paving reflecting their light.

### 45 — `t3-onyx-c`
> A great harbour at night, black water, iron cranes silhouetted against the sky, dark hulls, soot-stained warehouses, lanterns far off.

---

## Nobles — 10 portraits

**Deliberately not likenesses.** The nobles carry historical names because that's the engine's
data, but the faces are ours — these are invented figures in the right century. Keep them
distinct from one another in age, bearing and costume colour.

Standing instruction for this section, paste once:

> Now ten portraits in the same painterly style. Each is an invented sixteenth-century European
> court figure — not a real historical person — shown half-length against a plain dark ground,
> in the manner of a formal court portrait. **Put the face in the upper third of the image**, as
> the lower part will be cropped. No text, no lettering, vertical composition.

### 46 — `machiavelli`
> A lean, sharp-featured statesman in dark scholarly robes with a narrow white collar, close-cropped hair, a shrewd and watchful expression, a letter held in one hand.

### 47 — `suleiman`
> A commanding sultan in a richly embroidered silk robe and a tall white turban with a jewelled aigrette, a dark trimmed beard, calm and imperious.

### 48 — `mary-stuart`
> A young queen in black velvet with a high white lace ruff and a small pearl-edged cap, auburn hair, a pale composed face, a long rope of pearls.

### 49 — `henry-viii`
> A broad, heavy-set king in a slashed and jewelled doublet with enormous padded shoulders, a flat feathered cap, a short red-gold beard, squarely facing the viewer.

### 50 — `isabella`
> A grave, devout queen in deep crimson and gold brocade with a gold coronet over a white veil, hands clasped, an austere and resolute expression.

### 51 — `anne`
> A slight, serious young duchess in deep blue damask with an ermine-trimmed mantle and a gold-bordered hood, hair drawn back, a quiet steady gaze.

### 52 — `catherine`
> A formidable older noblewoman in heavy black mourning silk with a dark widow's hood and a stiff white ruff, dark watchful eyes, a rosary at her waist.

### 53 — `francis-i`
> A splendid, worldly king in cloth of gold and slashed crimson velvet, a wide feathered cap, a long nose and a dark pointed beard, an amused confident look.

### 54 — `charles-v`
> A pale, long-jawed emperor in black armour with a gold-chained collar of office, a thin fair beard, a sombre and tired expression.

### 55 — `elisabeth`
> A delicate young archduchess in pale ivory and silver brocade with a pearl-set headdress and a fine lace ruff, fair hair, a gentle reserved expression.

---

## Gems and deck backs — 9

Used only where they are large enough to repay the pixels: the token pool and a card's bonus
corner. Every smaller pip keeps the vector polygons, which stay crisp at 10px and are what
carries the colourblind guarantee.

**Flat pure-white background, no transparency.** Every place a gem is drawn already sits on a
light chip or a white disc, so the white simply disappears — and asking a generator for real
alpha is unreliable. Six distinct cuts, so shape identifies the gem even in greyscale.

### 56 — `diamond`
> A single colourless white diamond, round brilliant cut with a pointed pavilion, seen from slightly above, bright facets and cool highlights, centred on a flat pure white background, no shadow, square image, no text.

### 57 — `sapphire`
> A single deep blue sapphire, smooth oval cabochon with a polished dome and no facets, rich royal blue with a soft highlight, centred on a flat pure white background, no shadow, square image, no text.

### 58 — `emerald`
> A single green emerald, rectangular step cut with bevelled corners, standing upright, deep vivid green with clear internal planes, centred on a flat pure white background, no shadow, square image, no text.

### 59 — `ruby`
> A single red ruby, cushion cut, a rounded square with many small facets, deep crimson with bright internal fire, centred on a flat pure white background, no shadow, square image, no text.

### 60 — `onyx`
> A single black onyx stone, flat hexagonal polished slab, glossy jet black with a single sharp highlight along one edge, centred on a flat pure white background, no shadow, square image, no text.

### 61 — `gold`
> A single irregular gold nugget, rough organic lump of pure yellow gold with a bright polished sheen, centred on a flat pure white background, no shadow, square image, no text.

Deck backs — portrait, painterly like the card art. The tier is drawn as dots over the top, so
the back itself carries no numbering.

### 62 — `t1`
> An ornate Renaissance card back in deep green and gold, a symmetrical engraved border framing a plain centre, flat decorative design, painterly oil texture, vertical, no text, no lettering, no numbers.

### 63 — `t2`
> An ornate Renaissance card back in rich gold and amber, a symmetrical engraved border framing a plain centre, flat decorative design, painterly oil texture, vertical, no text, no lettering, no numbers.

### 64 — `t3`
> An ornate Renaissance card back in deep blue and silver, a symmetrical engraved border framing a plain centre, flat decorative design, painterly oil texture, vertical, no text, no lettering, no numbers.
