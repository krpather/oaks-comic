#!/usr/bin/env python3
"""
Process the real Gemini art for The Righteous Oaks website.

Takes the PNG/JPG/WebP files saved in art/raw/ (named as in docs/image-prompts.md, e.g. s2_hilux.png),
and writes web-ready WebP files with the same base names into site/assets/scenes/ (e.g. s2_hilux.webp).

  * Backgrounds (*_bg):   centre-cropped to 16:9, resized to 1920x1080, no transparency.
  * Every other layer:    flat white background removed (rembg, or an edge flood-fill fallback),
                          stray specks (e.g. the Gemini sparkle watermark) dropped, trimmed, resized.
  * *_full and char_* reference images are skipped (they are not used by the site).

Usage (from the repo root):
    python3 -m venv .venv && .venv/bin/pip install -r site/tools/requirements.txt
    .venv/bin/python site/tools/process_art.py                      # everything in art/raw
    .venv/bin/python site/tools/process_art.py s2_hilux s2_bg       # just these
    .venv/bin/python site/tools/process_art.py --method flood       # skip rembg, use the white flood-fill
    .venv/bin/python site/tools/process_art.py --dry-run            # show what would happen

Options: --in DIR, --out DIR, --method auto|rembg|flood, --model NAME (rembg model, default isnet-general-use),
         --max 1400 (longest side of a layer, px), --quality 80, --keep-watermark
"""
import argparse
import os
import re
import sys

try:
    from PIL import Image, ImageFilter
except ImportError:
    sys.exit("Pillow is missing: pip install -r site/tools/requirements.txt")
try:
    import numpy as np
except ImportError:
    sys.exit("numpy is missing: pip install -r site/tools/requirements.txt")

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
REPO = os.path.dirname(SITE)
EXTS = (".png", ".jpg", ".jpeg", ".webp")


def expected_names():
    """Every art file name the site asks for, read from js/scenes.js."""
    try:
        src = open(os.path.join(SITE, "js", "scenes.js"), encoding="utf-8").read()
    except OSError:
        return set()
    return set(re.findall(r"(?:src|swap):\s*'(s\d_[a-z0-9_]+)'", src)) | set(re.findall(r"'(s\d_[a-z0-9_]+)'", src))


# ------------------------------------------------------------------ background removal
_session = None


def remove_rembg(im, model):
    global _session
    from rembg import remove, new_session  # noqa: imported lazily so flood mode works without it
    if _session is None:
        _session = new_session(model)
    return remove(im, session=_session).convert("RGBA")


def remove_flood(im, tol=28):
    """Make the near-white region that touches the image border transparent (keeps white inside the art)."""
    rgb = np.asarray(im.convert("RGB")).astype(np.int16)
    h, w = rgb.shape[:2]
    near_white = (255 - rgb).max(axis=2) <= tol
    bg = np.zeros((h, w), bool)
    stack = [(0, x) for x in range(w)] + [(h - 1, x) for x in range(w)] + [(y, 0) for y in range(h)] + [(y, w - 1) for y in range(h)]
    try:
        import cv2  # fast path: flood from every white border pixel
        filled = (~near_white).astype(np.uint8)
        for y, x in stack:
            if filled[y, x] == 0:
                cv2.floodFill(filled, None, (x, y), 2)
        bg = filled == 2
    except ImportError:
        seen = np.zeros((h, w), bool)
        while stack:
            y, x = stack.pop()
            if seen[y, x] or not near_white[y, x]:
                continue
            seen[y, x] = True
            bg[y, x] = True
            if y > 0: stack.append((y - 1, x))
            if y < h - 1: stack.append((y + 1, x))
            if x > 0: stack.append((y, x - 1))
            if x < w - 1: stack.append((y, x + 1))
    alpha = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))  # eat the white fringe, soften
    out = im.convert("RGBA")
    out.putalpha(alpha)
    return out


def drop_specks(im, keep_ratio=0.01):
    """Remove small separate blobs (watermark sparkle, dust) relative to the biggest shape."""
    a = np.asarray(im)[:, :, 3]
    mask = a > 24
    try:
        import cv2
        n, lab, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), 8)
        if n <= 2:
            return im
        big = stats[1:, cv2.CC_STAT_AREA].max()
        kill = np.zeros_like(mask)
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] < big * keep_ratio:
                kill |= lab == i
        arr = np.array(im)
        arr[kill | ~mask, 3] = 0  # also clear the faint halo around removed bits
        return Image.fromarray(arr)
    except ImportError:
        return im  # without OpenCV we skip this step


def trim(im, pad=8):
    bbox = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if not bbox:
        return im
    im = im.crop(bbox)
    out = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2))
    out.paste(im, (pad, pad))
    return out


def fit(im, longest):
    s = longest / max(im.size)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return im


def clean_watermark_corner(im):
    """Gemini puts a small sparkle in the bottom-right corner of backgrounds. Paint it out."""
    w, h = im.size
    box = (int(w * 0.92), int(h * 0.88), w, h)
    try:
        import cv2
        arr = np.asarray(im.convert("RGB"))[:, :, ::-1].copy()
        mask = np.zeros(arr.shape[:2], np.uint8)
        mask[box[1]:box[3], box[0]:box[2]] = 255
        arr = cv2.inpaint(arr, mask, 9, cv2.INPAINT_TELEA)
        return Image.fromarray(arr[:, :, ::-1])
    except ImportError:
        patch = im.crop((box[0] - (box[2] - box[0]), box[1], box[0], box[3])).filter(ImageFilter.GaussianBlur(6))
        im = im.copy()
        im.paste(patch, box[:2])
        return im


def process_bg(im, args):
    im = im.convert("RGB")
    w, h = im.size
    target = 16 / 9
    if w / h > target:
        nw = round(h * target); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else:
        nh = round(w / target); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    if not args.keep_watermark:
        im = clean_watermark_corner(im)
    return im.resize((1920, 1080), Image.LANCZOS)


def process_layer(im, args):
    method = args.method
    if method == "auto":
        try:
            import rembg  # noqa: F401
            method = "rembg"
        except ImportError:
            method = "flood"
    im = im.convert("RGB")
    cut = remove_rembg(im, args.model) if method == "rembg" else remove_flood(im)
    cut = drop_specks(cut)
    return fit(trim(cut), args.max), method


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("names", nargs="*", help="only these base names (e.g. s2_hilux)")
    ap.add_argument("--in", dest="src", default=os.path.join(REPO, "art", "raw"))
    ap.add_argument("--out", default=os.path.join(SITE, "assets", "scenes"))
    ap.add_argument("--method", choices=["auto", "rembg", "flood"], default="auto")
    ap.add_argument("--model", default="isnet-general-use", help="rembg model (u2net, isnet-general-use, isnet-anime, ...)")
    ap.add_argument("--max", type=int, default=1400, help="longest side of a layer in px")
    ap.add_argument("--quality", type=int, default=80)
    ap.add_argument("--keep-watermark", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    if not os.path.isdir(args.src):
        sys.exit(f"No input folder: {args.src}")
    os.makedirs(args.out, exist_ok=True)
    want = set(args.names)
    expected = expected_names()
    done = []
    for fn in sorted(os.listdir(args.src)):
        base, ext = os.path.splitext(fn)
        if ext.lower() not in EXTS or not re.match(r"^s\d_", base) or base.endswith("_full"):
            continue
        if want and base not in want:
            continue
        if expected and base not in expected:
            print(f"  note: {fn} isn't used by js/scenes.js (typo in the name?)")
        dst = os.path.join(args.out, base + ".webp")
        if args.dry_run:
            print(f"would write {dst}")
            continue
        im = Image.open(os.path.join(args.src, fn))
        if base.endswith("_bg"):
            out, how = process_bg(im, args), "background"
            out.save(dst, "WEBP", quality=args.quality - 4, method=6)
        else:
            out, how = process_layer(im, args)
            out.save(dst, "WEBP", quality=args.quality, method=6)
        kb = os.path.getsize(dst) / 1024
        print(f"  {base:28s} {how:10s} {out.width}x{out.height}  {kb:6.0f} KB")
        done.append(base)

    if expected and not want:
        present = {os.path.splitext(f)[0] for f in os.listdir(args.src)}
        missing = sorted(n for n in expected if n not in present)
        if missing:
            print("\nStill using placeholder art for:", ", ".join(missing))
    print(f"\n{len(done)} file(s) written to {args.out}")
    if done:
        print("Next: open the site with ?layout to nudge positions/sizes in js/scenes.js if a new layer sits differently.")


if __name__ == "__main__":
    main()
