# Visual style

How the project images are made, so new ones match. Before making any image, look at two or
three existing ones, e.g. `c4d2gs-chair`, `txt2mesh-diagram`, `gendeck-deck`, `harpy-parts`
and `totem-candle-mould` in `media/projects/*/images/`.

## The look

- One quiet subject on a flat, empty background. No floor, no cast shadow on a ground, no
  gradient, no props.
- Almost monochrome: greys, white, chrome, wax. Colour comes only from real content
  (a photo on a screen) or from **one** blue accent that marks the important thing.
- Show the real thing: the project's own models, files and interface. Say in the
  description when a picture is a render.
- Technical, but calm: exploded views, thin wires and frustums, lots of empty space.

## Two versions of every image

The light theme shows the dark image and the dark theme shows the light one, so images always
contrast with the page. Photos and screenshots need only one version.

| | `<name>.webp` | `<name>-light.webp` |
|---|---|---|
| Background | `#1e1e1e` | `#f3f4f1` |
| Lines | `#c9c9c9` | `#6e6e6e` |
| Blue accent | `#79b6f4` | `#2f7de0` |

Same camera and layout in both. List the image under `lightVersions:` in `detail.md`.
Size: 1600 × 1200 (4:3). The Harpy product shots are transparent cutouts instead.

## Kinds of image

1. **Hero render** (first image): the object alone, large, slightly from above, long lens (about 105 mm).
2. **Exploded view**: parts pulled apart along the way they really come apart, each the way
   up it is used (print files often lie upside down). Optional labels
   above, each with a thin vertical line down to its part.
3. **Line diagram**: thin even strokes, simple outline drawings, curved arrows with small open
   heads, one or two words per label. It explains the process from input to result.
4. **Screenshot** of the real interface, with real content and no personal file paths.
5. **AI scene photo**: only when the object should be seen in use. See below.

Text in images is Inter (`media/fonts/inter-latin.woff2`), light or regular weight, sentence case.

## Renders: Blender

[studio.py](studio.py) holds the background, light, materials, lines and camera.
[totem-candle.py](totem-candle.py) is a complete example to copy. Cycles, OptiX, 128 samples,
view transform Standard (so the background colour stays exact).

- Light: soft key from the front left, narrow strip from the right, rim from behind. The light
  version uses weaker lamps and more ambient, otherwise pale objects vanish into the background.
- Materials: chrome, matte grey plastic, wax. The Harpy case is frosted translucent plastic with
  fine diagonal print lines: smoky charcoal with a hint of violet in the dark version, clear in the light one.
- Run Blender with its own settings folder. `studio.py` resets to factory settings, and doing
  that in the normal profile has deleted an add-on's files before:

```bash
BLENDER_USER_RESOURCES="<empty temp folder>" "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" \
  -b -P scripts/visuals/totem-candle.py -- <STL folder> <output folder>
```

Check a quick version first (24 samples), then put the final PNGs in the project's `images/`
folder and run `npm run optimize-images -- <slug>`.

## AI scene photos

Made with Qwen Image in ComfyUI from a render or a real snapshot of the object, so its shape
stays right. Look: candid editorial photograph on expired 35 mm colour negative film, vintage
lens, visible grain, soft contrast, faded blacks, warm highlights, cool green shadows,
off-centre framing. The person wears an oversized faded brick-red waxed cotton coat. No face,
no added text, no logos.

List them under `aiImages:` in `detail.md` and say in the description how they were made.
