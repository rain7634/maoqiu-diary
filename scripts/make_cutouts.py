# -*- coding: utf-8 -*-
"""Turn white-background pixel sprites into transparent PNGs (flood fill from border + soft edge)."""
import os
from collections import deque
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
SRC = os.path.join(ROOT, "assets", "pixel")
DST = os.path.join(SRC, "sprites")
THR = 244


def cutout(name):
    src = os.path.join(SRC, name + ".png")
    im = Image.open(src).convert("RGB")
    w, h = im.size
    px = im.load()
    bg = [[False] * w for _ in range(h)]
    q = deque()

    def is_bg(x, y):
        r, g, b = px[x, y]
        return r >= THR and g >= THR and b >= THR

    for x in range(w):
        for y in (0, h - 1):
            if not bg[y][x] and is_bg(x, y):
                bg[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not bg[y][x] and is_bg(x, y):
                bg[y][x] = True
                q.append((x, y))
    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx] and is_bg(nx, ny):
                bg[ny][nx] = True
                q.append((nx, ny))

    out = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    op = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            if bg[y][x]:
                continue
            alpha = 255
            if 0 < x < w - 1 and 0 < y < h - 1:
                near_bg = bg[y - 1][x] or bg[y + 1][x] or bg[y][x - 1] or bg[y][x + 1]
                if near_bg:
                    v = min(r, g, b)
                    if v > 200:
                        alpha = max(0, min(255, int((255 - v) / 55.0 * 255)))
            op[x, y] = (r, g, b, alpha)
    os.makedirs(DST, exist_ok=True)
    out.save(os.path.join(DST, name + ".png"), optimize=True)
    return True


def main():
    names = sorted(f[:-4] for f in os.listdir(SRC) if f.endswith(".png") and os.path.isfile(os.path.join(SRC, f)))
    n = 0
    for name in names:
        if cutout(name):
            n += 1
    print("cutouts:", n)


if __name__ == "__main__":
    main()
