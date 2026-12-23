# CLAUDE.md

Portfolio site for Joel Tenenberg — a canvas-based, no-build vanilla JS site.
See [README.md](README.md) for the module architecture.

## Adding a new project

This is the fast path — follow it exactly and a new project goes live with no
guesswork. `media/projects/_template/` has copy-paste starter files if you
want them, but everything you need to know is here.

1. **Create the folder.** `media/projects/<slug>/`, where `<slug>` is
   lowercase-hyphenated (`vision-of-the-hybrid`, not `Vision Of The Hybrid`).
   This exact string is the project's id everywhere else below.

2. **Write the two text files** (all plain files, no frontmatter except
   `detail.md`):
   - `description.md` — prose shown in the list view. Plain paragraphs; markdown formatting is stripped before display.
     Don't start it with a heading that repeats the project title.
   - `detail.md` — YAML-ish frontmatter, see field reference below.

3. **Add images.** Drop raw `.png`/`.jpg`/`.jpeg` files straight into
   `media/projects/<slug>/images/` — any filenames, including messy
   camera/screenshot exports. Then run:
   ```
   npm run optimize-images -- <slug>
   ```
   (omit `-- <slug>` to process every project at once). This:
   - Cleans up filenames — lowercases, strips spaces/odd characters, and
     renumbers generic capture names (`Screenshot 2026-...`, `IMG_1234`,
     `photo_...`) as `<slug>-01`, `<slug>-02`, etc.
   - Produces `<name>.webp` (full, max 1600px — used in the gallery/lightbox)
     and `<name>-small.webp` (max 400px — used for canvas node thumbnails).
   - Updates `detail.md`'s `images:` list to match, and appends any images
     not yet listed there.
   Requires `sharp` (`npm install` pulls it in as a devDependency).

4. **Optional media that lives outside the repo:** videos are large, so the
   existing projects host them externally (R2) and only store the URL in
   `detail.md`. Do the same unless the file is small.

5. **Register the project** in [projects.js](projects.js): add
   `{ id: '<slug>', title: '...', x: 0, y: 0 }` (`x`/`y` of `0,0` means
   auto-placed on the ring; only set real coordinates to pin a fixed spot).

6. Commit.

### `detail.md` field reference

All fields are optional except that `images:` (if present) must resolve to
files that actually exist.

| Field | Type | Notes |
|---|---|---|
| `year` | string | |
| `tools` | list | plain strings |
| `themes` | list | plain strings, lowercase-hyphenated (e.g. `generative-ai`); hovering a project node on the canvas draws a line to every other project sharing a theme — see `js/theme-lines.js` for the label map |
| `links` | list of `{label, url}` | rendered as buttons; a `.zip` url adds a download badge to the node |
| `images` | list | paths relative to the project folder, e.g. `images/foo.webp` |
| `lightVersions` | list | entries of `images` that also have a light picture, `<name>-light.webp` + `<name>-light-small.webp` (background `#f3f4f1`). Images contrast with the page: the light theme shows the normal file, the dark theme the light one. Omit for photos and screenshots |
| `aiImages` | list | entries of `images` that are AI-generated; they get a small "AI" in the lower right corner (list grid and lightbox). Don't bake a mark into the file |
| `hero` | path | overrides the auto-picked hero/thumbnail (normally `images[0]`) shown on the canvas node and list row, without reordering `images` itself |
| `preview` | URL or path | short muted looping clip (`.webm`/`.mp4`) that plays over the node's image on canvas hover; fetched on first hover only, so keep it small. Omit for no preview |
| `texts` | list of `{file, label}` | extra texts beyond `description.md`, folded behind "Read more"; omit to use `description.md` alone |
| `videos` | list of URLs | usually external-hosted |
| `poster` | path | poster image for the first video |
| `silentVideos` | bool | mute autoplay videos |
| `exhibitions` | list of strings | shown/printed history, e.g. `"UdK Rundgang, 2025"` |

### Making images

Before creating any render, diagram or other visual for a project, read
[scripts/visuals/STYLE.md](scripts/visuals/STYLE.md) and follow it. It holds the look,
the colours for the dark and light versions, and the reusable Blender studio.

### Naming convention

Lowercase, hyphenated, no spaces, no capitals — for the project slug and for
every image filename. `scripts/optimize-images.js` enforces this for images
automatically; keep it in mind if you ever add files by hand.
