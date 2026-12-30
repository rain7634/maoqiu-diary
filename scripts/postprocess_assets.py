# -*- coding: utf-8 -*-
"""Crop white margins of H3-generated sprites, center them on a square white canvas, resize to 256."""
import os
import sys
from PIL import Image, ImageChops

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
RAW = os.path.join(ROOT, "assets", "pixel", "raw")
OUT = os.path.join(ROOT, "assets", "pixel")
SIZE = 256


def process(name):
    src = os.path.join(RAW, name + ".png")
    if not os.path.exists(src):
        return False
    im = Image.open(src).convert("RGB")
    w, h = im.size
    bg = Image.new("RGB", im.size, (255, 255, 255))
    diff = ImageChops.difference(im, bg).convert("L")
    mask = diff.point(lambda p: 255 if p > 22 else 0)
    bbox = mask.getbbox()
    if not bbox:
        bbox = (0, 0, w, h)
    x0, y0, x1, y1 = bbox
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    side = int(max(x1 - x0, y1 - y0) * 1.12)
    side = max(side, 64)
    left, top = cx - side // 2, cy - side // 2
    canvas = Image.new("RGB", (side, side), (255, 255, 255))
    box = (max(0, left), max(0, top), min(w, left + side), min(h, top + side))
    region = im.crop(box)
    canvas.paste(region, (max(0, -left), max(0, -top)))
    out = canvas.resize((SIZE, SIZE), Image.LANCZOS)
    out.save(os.path.join(OUT, name + ".png"), optimize=True)
    print("[post] %s  bbox=%s side=%d" % (name, bbox, side), flush=True)
    return True


def main():
    os.makedirs(OUT, exist_ok=True)
    names = sys.argv[1:]
    if not names:
        names = [os.path.splitext(f)[0] for f in sorted(os.listdir(RAW)) if f.lower().endswith(".png")]
    done = 0
    for n in names:
        if process(n):
            done += 1
    print("[post] processed %d / %d" % (done, len(names)))


if __name__ == "__main__":
    main()
