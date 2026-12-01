# The Righteous Oaks: motion comic

An interactive, mobile-first comic for Erik and Donovan: a cover, seven scrolling chapters and a thank-you page.
You can pull every character and prop around, and each one springs back with a wobble. Each chapter also has one special interaction:

| # | Chapter | Interaction |
|---|---------|-------------|
| 1 | The Brotherhood | Pull Erik and Donovan apart; they snap back together (“BRO!”). |
| 2 | Crossing the Red Sea | Scrolling in parts the sea; push the water walls further apart. The Keanan-fish follows your finger or cursor inside the right-hand wall. |
| 3 | The Walls of Jericho | Tap the vuvuzela: sound rings, a (synthesised) vuvuzela blast, screen shake, then the wall breaks into chunks and turns to rubble. |
| 4 | David and Goliath | Pull the stone back (a dotted line shows the arc) and let go. A hit knocks Goliath out and he topples. You can also just tap the stone to auto-aim. |
| 5 | Donovan and the Lion | Drag the lion’s jaw open (it roars); let go and it snaps shut on “Shhh. Not today, big guy.” and “…yes sir.” |
| 6 | The Armour of God | Drag the six pieces from the tray onto Donovan (or tap them). Each snaps on and shows its Ephesians 6 label. All six: celebration. |
| 7 | The Righteous Oaks | The oak grows as you scroll in, acorns fall and each one sprouts a sapling. Tap the oak for more acorns. |

Plain HTML, CSS and JavaScript, with no build step. Animation uses [GSAP 3.13.0](https://gsap.com) (Draggable, InertiaPlugin, ScrollTrigger) from cdnjs, pinned with integrity hashes. Fonts are Bangers and Comic Neue from Google Fonts.

The page has `<meta name="robots" content="noindex,nofollow">`, so search engines are asked not to list it. Anyone who has the link can still open it.

---

## Run it locally

From the repo root:

```bash
python3 -m http.server 8765 --directory site
```

Then open <http://localhost:8765>. (In Claude Code the `.claude/launch.json` entry `righteous-oaks` does the same.)

Useful URL switches:

- `?layout` turns on **layout mode**: every layer can be dragged without springing back, and a panel prints the new `x / b / w` numbers to paste into `js/scenes.js`. Alt/Option plus the scroll wheel over a layer resizes it. Use a phone-shaped window to edit the portrait (`m`) positions.

---

## Folder map

```
site/
  index.html            cover, scene container, end page
  css/style.css         all styles (portrait first, then landscape/desktop)
  js/scenes.js          ALL scene data: text, layers, positions, bubbles, interaction settings
  js/engine.js          layout, lazy loading, drag + spring, parallax, bubbles, layout mode
  js/interactions.js    the seven signature interactions
  js/main.js            cover button, chapter dots, end page
  assets/scenes/*.webp  the art layers (placeholders for now)
  assets/poster.jpg     the "Download the poster" file
  assets/ui/*.svg       oak sprig, acorn icon, hand icon
  tools/process_art.py  turns art/raw/*.png into assets/scenes/*.webp
```

### Changing the words

All on-screen text is in `js/scenes.js` (plus the thank-you note at the bottom of that file) and is copied from `docs/script.md`. If the script changes, update `scenes.js` to match. The small “Pull Erik and Donovan apart” style hints (`hint:`) and the sound-effect words (BRO!, BONK!, ROOAAARRR!) are UI copy that only lives in the code.

---

## Swapping in the real art

Every layer is loaded from `assets/scenes/<name>.webp`, using the names from `docs/image-prompts.md` (`s2_hilux`, `s4_goliath_ko`, `s6_helmet`…). Replacing the art means replacing the files:

1. Save the Gemini images to `art/raw/` with the exact names, e.g. `art/raw/s2_hilux.png`.
2. Convert them (removes the white background, trims, resizes, writes WebP):

   ```bash
   python3 -m venv .venv
   .venv/bin/pip install -r site/tools/requirements.txt
   .venv/bin/python site/tools/process_art.py            # everything in art/raw
   .venv/bin/python site/tools/process_art.py s2_hilux   # or just one
   ```

   - Backgrounds (`*_bg`) are centre-cropped to 16:9, resized to 1920×1080, and the Gemini sparkle in the bottom-right corner is painted out (`--keep-watermark` to skip that).
   - Other layers go through `rembg` when it’s installed, otherwise a flood-fill that removes the white touching the edges. If rembg nibbles a layer (white robes and teeth are the usual victims), rerun that one with `--method flood`, or try `--model isnet-anime`.
   - `*_full.png` and `char_*.png` are skipped; the site doesn’t use them.
   - At the end it lists which layers are still placeholders.
3. Reload the site. Each layer keeps its place and width from `js/scenes.js`, and its height follows the new image. Characters are anchored by their feet (`b`), so a different crop won’t make anyone float.
4. If something sits wrong, open `?layout`, drag it into place, and copy the numbers into `scenes.js`. Do this once in a wide window and once in a phone-shaped one (the `m:` values).

### Real-art checklist (interaction settings that depend on the drawing)

These are in `js/scenes.js` and are measured in % of a layer’s box. After swapping art, check each one:

- **Scene 3 `hotspot`**: the tap circle over the vuvuzela bell, on `s3_erik`.
- **Scene 3 `s3_wall_intact` / `s3_wall_rubble`**: the intact wall is sliced into chunks when it falls, so it can be any shape. The rubble should sit where the wall stood.
- **Scene 4 `sling`**: where the stone sits in Erik’s sling hand.
- **Scene 4 `s4_goliath_ko`**: should be the same size and framing as `s4_goliath`. The site swaps one for the other, then rotates him over backwards.
- **Scene 5 `jaw`**: the drag handle over the lion’s mouth. `s5_lion_shut` and `s5_lion_roar` need the same size and framing.
- **Scene 6 `armour[].slot`**: where each piece lands on `s6_donovan_base` (centre x, centre y, width, optional rotation `r`). When all six are on, the site cross-fades to `s6_donovan_armoured`, which ideally matches the base pose.
- **Scene 7 `s7_saplings`**: the image is cut into `sproutCount` (6) equal vertical slices that pop up one at a time. Ask for evenly spaced saplings in a single row.
- **Scene 2 `s2_fish_keanan`**: the art should face left. The site mirrors it when it swims right.

A missing file shows as a dashed pink box with its filename as a tooltip, so gaps are easy to spot.

---

## Deploy to GitHub Pages (free)

GitHub Pages serves a static folder over HTTPS, which the phone tilt effect needs. Only the contents of `site/` go online: never upload the reference photos, `art/raw/` or `docs/`.

### Option A: a small repo that holds just the site (simplest)

1. On GitHub, create a new repository, e.g. `righteous-oaks`. Pages on a free account needs the repository to be **public**. The page itself is unlisted (noindex) but anyone with the link can see it.
2. Push the contents of `site/` as the repository root:

   ```bash
   cd site
   git init -b main
   git add .
   git commit -m "The Righteous Oaks"
   git remote add origin https://github.com/<you>/righteous-oaks.git
   git push -u origin main
   ```

3. On GitHub, go to **Settings → Pages**. Under **Build and deployment**, set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**, then **Save**.
4. After a minute or two the site is live at `https://<you>.github.io/righteous-oaks/`.

`site/.nojekyll` is already included so GitHub serves the files as they are.

### Option B: keep everything in one repo and publish only `site/`

Add `.github/workflows/pages.yml` at the repo root:

```yaml
name: Deploy site
on:
  push:
    branches: [main]
    paths: ["site/**"]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency: { group: pages, cancel-in-progress: true }
jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: "${{ steps.deployment.outputs.page_url }}" }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with: { path: site }
      - id: deployment
        uses: actions/deploy-pages@v4
```

Then set **Settings → Pages → Source** to **GitHub Actions**. Make sure the raw photos are not committed (add them to `.gitignore`), because a public repo exposes every file in it, even ones the website doesn’t show.

### Updating later

Swap the art, commit and push. Pages redeploys on its own. If phones keep showing old images, add a version to the file names or hard-refresh.

---

## Notes

- **Phones:** the 16:9 picture is cropped around its centre on portrait screens. Characters have separate portrait positions (`m:`) so nobody gets cut off. Tapping “Tap to begin” asks iOS for motion permission, which drives the tilt parallax. On desktop the mouse drives it.
- **Reduced motion:** with “Reduce motion” switched on, the parallax, shakes, wobbles and falling debris are skipped. Every interaction still works and lands in its final state.
- **Weight:** about 2.5 MB of images in total (placeholders), loaded chapter by chapter as you scroll. The real art will probably be 3–5 MB, which is fine.
- **Sound:** the only sound is the vuvuzela in chapter 3, synthesised in the browser when you tap it. There are no audio files.
- **Placeholders:** the current art is cut from the existing poster and the Red Sea image. Water walls, armour, the stone, the acorn, the oak, saplings, the life group, Jericho’s wall and all backgrounds are simple drawn stand-ins.
