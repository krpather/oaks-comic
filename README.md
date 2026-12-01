# The Righteous Oaks: motion comic

An interactive, mobile-first comic for Erik and Donovan: a cover, seven scrolling chapters and a thank-you page.
You can pull every character and prop around, and each one springs back with a wobble. Each chapter also has one special interaction:

| # | Chapter | Interaction |
|---|---------|-------------|
| 1 | The Brotherhood | Pull Erik and Donovan apart; they snap back together (“BRO!”). |
| 2 | Crossing the Red Sea | Scrolling in parts the sea; push the water walls further apart. The Keanan-fish follows your finger or cursor inside the right-hand wall. |
| 3 | The Walls of Jericho | Tap the vuvuzela: sound rings, a (synthesised) vuvuzela blast, screen shake, then the wall breaks into chunks and turns to rubble. |
| 4 | David and Goliath | Pull the stone back (a dotted line shows the arc) and let go. A hit knocks Goliath out and he topples. You can also just tap the stone to auto-aim. |
| 5 | Donovan and the Lion | Tap the lion: the camera swings to Donovan for “Shhh. Not today, big guy.”, then back to the lion for “…yes sir.” |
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

- `?layout` outlines every layer and shows missing cut-outs as pink boxes.

---

## Folder map

```
site/
  index.html            cover, scene container, end page
  css/style.css         all styles (portrait first, then landscape/desktop)
  js/scenes.js          ALL scene data: text, layers, positions, bubbles, interaction settings
  js/engine.js          layout, lazy loading, drag + spring, panning, bubbles, layout mode
  js/interactions.js    the seven signature interactions
  js/main.js            cover button, chapter dots, end page
  assets/scenes/        finished scene pictures, cut-outs and manifest.json
  assets/props/         stone, acorn, armour icons, sapling
  assets/poster.jpg     the "Download the poster" file
  assets/ui/*.svg       oak sprig, acorn icon, hand icon
  tools/process_art.py  turns art/raw/*.png into assets/scenes/*.webp
```

### Changing the words

All on-screen text is in `js/scenes.js` (plus the thank-you note at the bottom of that file) and is copied from `docs/script.md`. If the script changes, update `scenes.js` to match. The small “Pull Erik and Donovan apart” style hints (`hint:`) and the sound-effect words (BRO!, BONK!, ROOAAARRR!) are UI copy that only lives in the code.

---

## The art: one finished picture per scene plus cut-outs

Each scene is a finished 16:9 picture, `assets/scenes/sN_bg.webp`. The draggable characters are transparent cut-outs, such as `s1_erik.webp` and `s2_hilux.webp`, laid exactly over their spot. The holes behind them in the background are smudge-filled.

- **Positions** come from `assets/scenes/manifest.json`, which looks like `{ "s1_erik": { "x": left, "y": top, "w": width }, ... }` in % of the 16:9 picture. If you replace a cut-out, update its manifest entry and it will line up again. The x/y/w in `js/scenes.js` are only used when the manifest has no entry.
- **A missing cut-out** is hidden quietly, and the browser console names the file. Open `?layout` to see missing layers as pink boxes.
- **Small props** (sling stone, acorns, armour icons, sapling) are in `assets/props/`. Sound rings, flying bricks, sparkles, stars and confetti are drawn in code.
- **Settings tied to the drawings** live in `js/scenes.js`: bubble anchor points, the vuvuzela `hotspot` (s3), `wallArea` where bricks fly from (s3), the `sling` stone position (s4), the armour `slot`s on Donovan (s6), and the `canopy`, `saplings` and `ground` line (s7).
- **Phones held upright** show the full height of each picture at 54% of the screen height (never cropped top or bottom), wider than the screen. You look around with a one-finger sideways swipe (with inertia); vertical swipes always scroll the page. `focus` sets where each scene starts, and the camera glides to the action (the Jericho wall, the flying stone, Donovan and the lion). Cut-outs only wobble sideways when pulled. Captions, Scripture and the takeaway sit below the picture.
- **Speech bubbles on phones** play one at a time, each held for its reading time (at least 2.5 s), starting about half a second after the picture is in view. They replay only after the chapter has scrolled fully away and back. Lines from an interaction cut in ahead of the opening lines.

### Interactions with the real art

1. Pull Erik and Donovan apart; they snap back (“BRO!”).
2. The Keanan-fish follows your finger or cursor. Pull the bakkie and it springs back.
3. Tap Erik (or his vuvuzela) for sound rings, the vuvuzela blast and screen shake. Bricks then burst off the wall, and on phones the camera swings over to watch.
4. Pull the stone back and let go, or tap it to auto-aim. The camera follows the stone. A hit topples Goliath with circling stars. Tap “Again” to stand him up.
5. Tap the lion: the camera swings to Donovan for “Shhh. Not today, big guy.”, then back to the lion for “…yes sir.”
6. Donovan starts grey. Each armour piece dragged on (or tapped) flies in, shows its Ephesians 6 label and brings back some colour. All six: full colour, a burst, confetti and the bubbles.
7. Acorns drop from the oak and each sprouts a sapling. Tap the tree for more acorns.

`tools/process_art.py` is from the earlier layer-by-layer plan. It still works for cutting single images off a white background, but the current art was prepared separately.

## Deploy to GitHub Pages (free)

GitHub Pages serves a static folder over HTTPS. Only the contents of `site/` go online: never upload the reference photos, `art/raw/` or `docs/`.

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

- **Phones:** see the art section above. There is no tilt or motion effect, and no permission prompt.
- **Reduced motion:** with “Reduce motion” switched on, the shakes, wobbles, camera glides and falling debris are skipped. Every interaction still works and lands in its final state.
- **Weight:** a few MB of WebP in total, loaded chapter by chapter as you scroll.
- **Sound:** the only sound is the vuvuzela in chapter 3, synthesised in the browser when you tap it. There are no audio files.
