"""Paint small flat labels, screens and inscriptions from their actual PixelLab tiles."""


def stamp(m, ink, center, width, height, crop=None):
    """Transfer the given crop (right and bottom exclusive) to a +Z-facing surface."""
    if crop is None:
        xs, ys = zip(*ink)
        crop = min(xs), min(ys), max(xs) + 1, max(ys) + 1
    l, t, r, b = crop
    dx, dy = width / (r - l), height / (b - t)
    cx, cy, z = center
    # Merge runs of the same ink into rectangles. The model supplies all
    # physical depth, occlusion and edges, the stamp only carries pigment.
    seen = set()
    for y in range(t, b):
        for x in range(l, r):
            if (x, y) in seen or (x, y) not in ink:
                continue
            color = ink[x, y]
            x1, y1 = x + 1, y + 1
            while x1 < r and ink.get((x1, y)) == color and (x1, y) not in seen:
                x1 += 1
            while y1 < b and all(ink.get((i, y1)) == color and (i, y1) not in seen for i in range(x, x1)):
                y1 += 1
            seen.update((i, j) for j in range(y, y1) for i in range(x, x1))
            a, c = (cx - width / 2 + (i - l) * dx for i in (x, x1))
            u, v = (cy + height / 2 - (j - t) * dy for j in (y, y1))
            m.face([(a, v, z), (c, v, z), (c, u, z), (a, u, z)], color)
