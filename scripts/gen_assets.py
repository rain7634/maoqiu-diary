# -*- coding: utf-8 -*-
"""Batch generator for pixel-art pet sprites using the locally deployed MiniMax-H3-Image."""
import os
import subprocess
import sys

H3_ROOT = r"E:/ALL/from/2026-12-22-14-25-58/MiniMax-H3"
H3_PY = os.path.join(H3_ROOT, "venv", "Scripts", "python.exe")
H3_SCRIPT = os.path.join(H3_ROOT, "scripts", "h3_image.py")
OUT_DIR = r"E:/ALL/from/2026-12-28-15-33-55/pet-app/assets/pixel/raw"

CAT_BASE = (
    "16-bit retro game sprite, pixel art of a chubby orange tabby cat with cream belly and white paws, "
    "standing on four legs, three-quarter view facing left, full body centered with margin, crisp square pixels, "
    "hard pixel edges, no anti-aliasing, no smooth shading, limited 16-color warm palette, "
    "flat plain solid white background, classic 64x64 sprite look, no text, no letters, no watermark, no frame, "
    "no ground shadow, "
)
DOG_BASE = (
    "16-bit retro game sprite, pixel art of a Shiba Inu dog with tan and cream fur, "
    "standing on four legs, three-quarter view facing left, full body centered with margin, crisp square pixels, "
    "hard pixel edges, no anti-aliasing, no smooth shading, limited 16-color warm palette, "
    "flat plain solid white background, classic 64x64 sprite look, no text, no letters, no watermark, no frame, "
    "no ground shadow, "
)

CAT_STATES = [
    ("normal", "calm neutral expression"),
    ("happy", "happy expression with closed smiling eyes and a raised curled tail"),
    ("sleepy", "sleepy and dozing, eyes closed, lying down curled up"),
    ("hungry", "hungry, looking up with big expectant eyes and slightly open mouth"),
    ("unwell", "unwell, droopy ears, half-closed eyes, crouched low"),
    ("celebrate", "celebrating, bright sparkly eyes, tail straight up, one front paw raised"),
]

DOG_STATES = [
    ("normal", "calm neutral expression"),
    ("happy", "happy expression with open smiling mouth and wagging tail"),
    ("sleepy", "sleepy and dozing, eyes closed, lying down with head on paws"),
    ("hungry", "hungry, looking up with big expectant eyes and slightly open mouth"),
    ("unwell", "unwell, droopy ears, half-closed eyes, crouched low"),
    ("celebrate", "celebrating, bright sparkly eyes, tail up, front paws hopping"),
]

ITEM_BASE = (
    "16-bit retro game item icon, pixel art of ",
)
ITEM_TAIL = (
    ", single item centered with margin, crisp square pixels, hard edges, no anti-aliasing, "
    "no smooth shading, limited warm palette, flat plain solid white background, "
    "no text, no letters, no watermark, no frame, no ground shadow"
)

PRODUCTS = [
    ("fishoil", "a small amber glass bottle of pet fish-oil supplement with a simple fish symbol on the label"),
    ("catfood", "a kraft paper bag of cat kibble with a simple cat face silhouette"),
    ("dogfood", "a kraft paper bag of dog kibble with a simple paw print silhouette"),
    ("probiotic", "a small white jar of pet probiotic powder with a green lid and a simple leaf symbol"),
    ("treats", "a small pouch of freeze-dried chicken treats with a simple chicken silhouette"),
    ("gel", "a squeeze tube of pet nutrition gel with a simple heart symbol"),
]

JOBS = []
for state, desc in CAT_STATES:
    JOBS.append(("cat_orange_" + state, "cat", CAT_BASE + desc, 768))
for state, desc in DOG_STATES:
    JOBS.append(("dog_shiba_" + state, "dog", DOG_BASE + desc, 768))
for name, desc in PRODUCTS:
    JOBS.append(("item_" + name, "item", ITEM_BASE[0] + desc + ITEM_TAIL, 768))


def main():
    only = set(sys.argv[1:])
    os.makedirs(OUT_DIR, exist_ok=True)
    first = True
    for name, group, prompt, size in JOBS:
        if only and group not in only and name not in only:
            continue
        out = os.path.join(OUT_DIR, name + ".png")
        if os.path.exists(out) and os.path.getsize(out) > 1000:
            print("[gen] skip existing " + name, flush=True)
            continue
        cmd = [
            H3_PY, H3_SCRIPT,
            "--prompt", prompt,
            "--width", str(size), "--height", str(size),
            "--seed", "42",
            "--out", out,
        ]
        if first:
            cmd.append("--keep-server")
            first = False
        print("[gen] start " + name, flush=True)
        rc = subprocess.run(cmd).returncode
        print("[gen] done %s rc=%s" % (name, rc), flush=True)


if __name__ == "__main__":
    main()
