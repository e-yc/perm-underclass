"""Regular prints 128 through 191. Dimensions in local, Y-up model units."""

from math import sin, cos, tau
from mesh import Model
from figures import _carve as curve
from finish import stamp

D, S, H, W = 0x171933, 0x535B80, 0xB8CEE2, 0xFFF8DE
B, G, Y = 0x994423, 0xFFAB23, 0xFFE573
O, R, F, V = 0xF67219, 0xB82145, 0xFF6298, 0x9145C6
L, T, A, C = 0x3978E7, 0x11918B, 0x46EBD8, 0xC8FFFF
K, J, N = 0x205638, 0x45B346, 0xA2DE36
WOOD, SOIL = 0x9B5632, 0x552B23
BOTH = (-1, 1)


def put(m, fn, pos, scale=1, rot=(0, 0, 0), *args):
    obj = Model()
    fn(obj, *args)
    obj.points = [p * scale for p in obj.points]
    m.add(obj, pos, rot)


def disc(m, x, y, z, r, depth, color, n=16):
    m.rod((x, y, z - depth / 2), (x, y, z + depth / 2), r, color, n)


def peb(m, x, y, z, w, h, d, color, ang=0):
    m.ball((x, y, z), (w, h, d), color, 8, 5, (0, 0, ang))


def rim(m, x, y, z, r, color):
    disc(m, x, y, z, r, 3, D)
    m.ring((x, y, z + 1), r, 0.76 * r, 2.5, color, 16)
    disc(m, x, y, z + 1.5, r * 0.65, 1, S)
    disc(m, x, y, z + 2, r * 0.32, 2, D, 10)
    disc(m, x - 1, y + 1, z + 3, r * 0.09, 0.4, H, 6)


def base(m, y, w, d, c, trim, h=10):
    for dy, q, k, col in [(-0.85, 1, 0.3, trim), (-0.48, 0.9, 0.54, c), (-0.14, 0.97, 0.29, trim)]:
        m.box((0, y + dy * h, 0), (q * w, k * h, q * d), col, 0.6)
    m.box((0, y - 0.48 * h, 0.46 * d), (0.42 * w, h * 0.39, 1.2), trim, 0.32)
    m.box((0, y - 0.48 * h, 0.46 * d + 0.6), (0.3 * w, h * 0.13, 0.3), c)


def column(m, y, h, r):
    m.rod((0, y, 0), (0, y + h, 0), r, 0x839BAB, 14)
    for j in range(10):
        t = tau * j / 10
        x, z = r * cos(t), r * sin(t)
        m.rod((x, y + 1, z), (x, y + h - 1, z), r * 0.2, 0xD8EFF4, 6)
    for a in (y, y + h):
        for dy, b, col in [(0, 1.5, H), (1.8, 1.28, 0xF5FFFE)]:
            m.rod((0, a + dy - 1.1, 0), (0, a + dy + 1, 0), r * b, col, 12)


def laurels(m, y, r, color=G):
    for s in BOTH:
        stem = []
        for j in range(9):
            a = -1.16 + 0.254 * j
            x, h = r * cos(a) * s, y + r * sin(a)
            stem.append((x, h, 0, 0.91))
            peb(m, x, h + 0.6, 0, 1.4, 4, 1.1, color, -s * (14 * j - 30))
            if j < 8:
                peb(m, x - s * 1.5, h + 1, 1, 1, 3, 1, Y if color == G else N, s * (68 - 12 * j))
        curve(m, stem, color, 5)


def trident(m, x, y, z, c):
    m.rod((x, y - 14, z), (x, y + 9, z), 1.6, c, 7)
    for s in BOTH:
        curve(
            m, [(x, y - 5, z, 1.7), (x + 7 * s, y - 4, z, 1.5), (x + 9 * s, y, z, 1.35), (x + 9 * s, y + 6, z, 1.2)], c
        )
    for k in (-9, 0, 9):
        yy = y + (5 if k else 8)
        m.rod((x + k, yy, z), (x + k, yy + 6, z), 2.8, c, 5, 0)


def shell(m, x, y, z, r, c):
    for j in range(-3, 4):
        a = j * 0.34
        m.rod((x, y, z), (x + r * sin(a), y + r * cos(a), z), 0.9, c, 7, r * 0.24)
        peb(m, x + r * sin(a), y + r * cos(a), z, r * 0.24, r * 0.22, r * 0.24, c if j % 2 else W)
    peb(m, x, y, z, 0.32 * r, 0.2 * r, 0.3 * r, c)


def scales(m, y, width, drop, c=G, pan=0):
    # Open space between the three wires on each side of the beam.
    for s in BOTH:
        x = width * s
        curve(m, [(0, y, 0, 1.4), (0.45 * x, y + 0.8, 0, 1.2), (0.81 * x, y - 1, 0, 1), (x, y, 0, 0.9)], c)
        peb(m, x, y, 0, 1.5, 1.5, 1.5, c)
        r = width * 0.36
        for j in range(3):
            a = tau * j / 3
            m.rod((x, y, 0), (x + r * cos(a), y - drop, r * sin(a)), 0.4, c, 5)
        if pan == 1:
            shell(m, x, y - drop - 4, 0, r, G)
        elif pan == 2:
            peb(m, x, y - drop, 0, r * 1.24, 3, r * 0.7, J, s * 16)
            m.rod((x - r, y - drop - s * 2, 1.5), (x + r, y - drop + s * 2, 1.5), 0.8, N, 5)
        else:
            m.rod((x, y - drop - 3, 0), (x, y - drop, 0), r * 0.51, c, 10, r)
            m.rod((x, y - drop, 0), (x, y - drop + 1, 0), r, Y, 10)


def clef(m, x, y, z, k):
    pts = [
        (-6, -14),
        (-4, -17),
        (1, -17),
        (4, -14),
        (1, 12),
        (2, 17),
        (5, 15),
        (5, 11),
        (-6, 1),
        (-8, -4),
        (-5, -9),
        (1, -10),
        (7, -7),
        (7, -2),
        (3, 1),
        (-1, 0),
        (-3, -4),
        (-1, -6),
    ]
    curve(m, [(x + k * u, y + k * v, z, 1.42 * k) for u, v in pts], G, 7, streak=Y)
    peb(m, x - 6 * k, y - 14 * k, z, 2.6 * k, 2.6 * k, 2.6 * k, Y)


def mic(m, c):
    m.lathe([(-12, 2), (-10, 5), (-2, 5), (-1, 6), (7, 6), (10, 5), (12, 2)], [B, c, B, c, c, Y if c == G else c], 12)
    for i in range(12):
        x, z = 5.86 * cos(tau * i / 12), 5.86 * sin(tau * i / 12)
        m.rod((x, 0, z), (x, 8, z), 0.55, D, 5)
    for y in (-1, 2, 5, 8):
        m.rod((0, y, 0), (0, y + 0.85, 0), 6.4, c, 12)
    m.box((0, -6, 5), (4, 2, 0.6), D)


def horn(m, c, inner, lip):
    # A bell with both a hollow throat and a rolled lip, pointing right.
    bell = Model()
    bell.lathe(
        [(-20, 4), (-17, 4), (-15, 3), (4, 7), (17, 14), (19, 14.5), (19, 13), (6, 6), (-12, 2), (-12, 1)],
        [lip, lip, c, c, lip, lip, inner, inner, D],
        16,
    )
    m.add(bell, rot=(0, -22, -90))


def gavel(m, mode):
    m.lathe([(-28, 2), (-26, 3.3), (-23, 3.3), (5, 2), (10, 3), (17, 3)], [B, G, WOOD, SOIL, G], 10)
    m.rod((-12, 14, 0), (10, 14, 0), 6, WOOD, 10)
    m.rod((-6, 14, 0), (6, 14, 0), 6.2, G, 10)
    for s in BOTH:
        m.rod((9 * s, 14, 0), (12 * s, 14, 0), 7.4, B, 10)
        m.rod((8 * s, 14, 0), (9 * s, 14, 0), 6.8, Y, 10)
    if mode == 132:
        peb(m, 13, 14, 0, 5, 6.4, 6.4, H)
        for i in range(4):
            m.rod((11 + i * 1.6, 14, 0), (11.6 + i * 1.6, 14, 0), 6.4 - 0.33 * i * i, S, 12)
        m.path([(0, -28, 0), (2, -32, 2), (12, -30, 3), (10, -20, 2), (18, -18, 3), (23, -28, 2)], 0.65, R, 5)
    if mode == 176:
        put(m, mammoth, (1, 13, 6), 0.88, (0, 0, 20), WOOD)


def mammoth(m, c):
    # Domed forehead, tufted fur, curled trunk, and tusks sweeping forwards.
    peb(m, 0, 2, 0, 12, 13, 10, c)
    for j in range(-2, 3):
        m.rod((j * 4, 12 - abs(j), 2), (j * 5 + 2, 7 - abs(j), 9), 3.8, c, 6, 0.35)
    for s in BOTH:
        peb(m, s * 11, 3, 0, 5.4, 7.7, 4, c, s * 22)
        peb(m, s * 12, 3, 2, 3.5, 5.5, 2, SOIL if c == WOOD else D, s * 22)
        peb(m, s * 5, 3, 8.7, 1.45, 1.8, 1.3, D)
        peb(m, s * 5 - 0.35, 3.4, 9.8, 0.53, 0.6, 0.5, W)
        curve(
            m,
            [
                (5 * s, -2, 6, 2.6),
                (7 * s, -8, 10, 2.5),
                (11 * s, -9, 12, 2),
                (15 * s, -6, 13, 1.25),
                (15 * s, -1, 14, 0.13),
            ],
            W,
            8,
            streak=Y,
        )
    curve(
        m,
        [(0, 2, 6, 4.7), (0, -5, 10, 4), (0, -12, 13, 3.2), (3, -16, 14, 3), (7, -16, 13, 2.4), (9, -13, 15, 2.3)],
        c,
        8,
        streak=SOIL if c == WOOD else D,
    )
    for j in range(3):
        m.rod((-2, -3 - 3 * j, 13 + j), (2, -3 - 3 * j, 13 + j), 0.48, SOIL if c == WOOD else S, 5)


def rex(m, c, tooth):
    # Paired orbital ridges with open jaws and a double row of teeth.
    peb(m, -9, 6, 0, 10, 10, 9, c)
    peb(m, 6, 7, 0, 15, 5, 6, c)
    for s in BOTH:
        disc(m, -8, 8, 8 * s, 4.5, 2, D, 10)
        m.ring((-8, 8, 9 * s), 5.8, 4, 2, c, 10)
        disc(m, 14, 8, 5 * s, 1.3, 1.5, D, 8)
        curve(m, [(-14, 5, s * 5, 4), (-8, -3, s * 6, 3), (8, -10, s * 5, 2), (16, -9, s * 4, 1.55)], c)
        for j in range(7):
            x = -2 + 3 * j
            m.rod((x, 4, s * 3), (x, 0.4 + j * 0.12, s * 3), 1.4, tooth, 5, 0)
            y = -5 - j * 0.83
            m.rod((x - 2, y, s * 5), (x - 1, y + 3, s * 5), 1, tooth, 5, 0)
    m.rod((16, -9, -4), (16, -9, 4), 1.6, c)


def tree(m, y, w, h, c=J, trunk=WOOD):
    # Bent trunk supported by radial roots, tiered foliage in three planes.
    def joint(x, v, z, r):
        return (w * x, y + h * v, z, r * w)

    root = joint(0, 0, 0, 0.15)
    bend = joint(0.1, 0.31, 1, 0.12)
    fork = joint(-0.12, 0.53, -1, 0.1)
    crown = joint(0.04, 0.87, 0, 0.08)
    curve(m, [root, bend, fork, crown], trunk, 7, streak=B)
    for s in BOTH:
        curve(m, [bend, root, joint(s * 0.35, 0, 3 * s, 0.05)], trunk, 6)
    for x, v, z, r in [(-0.59, 0.64, 4, 0.41), (0.58, 0.7, 2, 0.38), (0.1, 0.72, -7, 0.45), (-0.08, 0.92, 0, 0.55)]:
        X, Y0, _, _ = joint(x, v, z, r)
        curve(m, [fork, joint(0.65 * x, v - 0.12, z * 0.8, 0.06), (X, Y0, z, 0.9)], trunk)
        for dx, dh, q in [(0, 0, 1), (-0.35, 0.11, 0.61), (0.26, 0.21, 0.66)]:
            rad = w * r * q
            peb(m, X + dx * w * r, Y0 + dh * w * r, z + q, rad, 0.41 * rad, rad * 0.73, c)
        shade = {J: N, T: A, K: J, N: 0xD0F641, F: 0xFFBBD5}[c]
        peb(m, X - w * r * 0.2, Y0 + w * r * 0.24, z + 2, w * r * 0.44, 0.19 * w * r, 0.45 * w * r, shade)


def vine(m, y=0, z=0):
    m.rod((0, y - 12, z), (0, y + 3, z), 1.23, K, 6)
    for s in BOTH:
        peb(m, s * 7, y + 4, z, 8.7, 3.3, 3.8, J, 32 * s)
        m.rod((0, y, z + 1), (s * 11, y + 7, z + 3), 0.85, N, 6, 0.3)


def wave(m, c=L, foam=C):
    # A hollow curl built of offset, tapered streams. The underside sweeps
    # right under the spray, leaving room for a specimen in the centre.
    spine = [
        (21, -8, 2),
        (12, -15, 4),
        (-2, -16, 6),
        (-13, -11, 8),
        (-17, 1, 7),
        (-14, 11, 7),
        (-5, 17, 6),
        (5, 16, 5),
        (11, 10, 1),
    ]
    for j in range(-2, 3):
        curve(
            m,
            [(x + 0.44 * j, y - 0.82 * j * j, j * 4, r * (1 - 0.06 * j * j)) for x, y, r in spine],
            [T, c, c, c, T][j + 2],
            8,
            streak=A,
        )
    # Whitecaps span the whole rolling crest. Fillets of light trace the
    # water around both flanks and into the smaller counter-wave.
    for s in BOTH:
        for j in range(-3, 4):
            peb(m, j * 3, 18 - abs(j) * 1.22, 7 * s, 4.2, 3.45, 5.8, foam)
            if j > 0:
                m.rod((j * 3, 16, 8 * s), (j * 4, 10 - j, 10 * s), 2.4, foam, 6, 0.2)
        for dx, color in [(-2, A), (2, C if c == T else 0x7FC9FF)]:
            curve(
                m,
                [
                    (x + dx, y, 11 * s, r)
                    for x, y, r in [
                        (4, 17, 1.7),
                        (-8, 13, 1.3),
                        (-15, 6, 1.3),
                        (-15, -4, 1.4),
                        (-10, -11, 1),
                        (-3, -16, 0.7),
                        (10, -16, 0.27),
                    ]
                ],
                color,
                5,
            )
        curve(m, [(0, -16, 7 * s, 1), (13, -14, 6 * s, 2), (20, -9, 4 * s, 1), (23, -5, 2 * s, 0.6)], foam)
    curve(m, [(11, -16, 0, 4), (19, -12, 0, 3.7), (22, -6, 0, 2), (18, -4, 0, 1)], foam, 7)
    for x, y in [(16, 8), (19, 12), (-12, 17), (23, -6), (11, 5)]:
        peb(m, x, y, 5, 1.38, 1.5, 1.1, foam)


def bubble(m, c, dots=True):
    m.box((0, 0, 0), (27, 20, 10), c, 4.6)
    m.poly([(2, -8), (11, -15), (9, -7)], -3, 3, c)
    if dots:
        for j in (-6, 0, 6):
            m.box((j, 0.5, 5), (3, 3, 1.5), D, 0.4)


def reel(m, x, y, z, r, c, bore=D):
    disc(m, x, y, z, r * 0.88, r * 0.64, bore)
    for side in BOTH:
        h = z + side * r * 0.34
        disc(m, x, y, h, r, r * 0.16, c)
        for j in range(5):
            a = j * tau / 5 + 0.32
            disc(m, x + 0.6 * r * cos(a), y + 0.6 * r * sin(a), h + side * r * 0.08, 0.24 * r, 0.55, bore, 9)
        disc(m, x, y, h + side * r * 0.09, r * 0.19, 1.1, Y if c == G else S, 8)


def pad(m, x, y, z, k, c):
    for w, h in [(4, 12), (12, 4)]:
        m.box((x, y, z), (w * k, h * k, 2.6), c, 0.48)


def buttons(m, x, y, z, k, cols):
    for (dx, dy), c in zip([(-4, 0), (0, -4), (4, 0), (0, 4)], cols):
        disc(m, x + dx * k, y + dy * k, z, 2 * k, 2.3, c, 8)


def controls(m, c):
    m.box((0, 0, 0), (42, 16, 12), c, 3)
    for s in BOTH:
        peb(m, s * 16, -4, 0, 7, 13, 7, c, 20 * s)
        disc(m, s * 13, 2, 0, 9, 13, c, 12)
        disc(m, s * 6, -7, 5, 4.3, 4, D, 10)
        disc(m, s * 6, -7, 7, 3.3, 2, S, 10)
    pad(m, -13, 2, 7, 1, D)
    buttons(m, 13, 2, 7, 1, [L, J, R, Y] if c == G else [D] * 4)


def wing(m, s):
    for j in range(3):
        curve(
            m,
            [
                (16 * s, -2, 0, 3),
                (27 * s, 1 + j * 2, 0, 2.6),
                (s * (31 + j * 2), 3 + j * 4, -2, 2),
                (s * (34 + j * 3), 5 + j * 5, -3, 0.25),
            ],
            G,
            6,
            streak=Y,
        )


def speaker(m, x, y, z, r):
    disc(m, x, y, z, r, 3, D, 12)
    m.ring((x, y, z + 1.5), r, r * 0.82, 2.5, T, 14)
    for j in range(-3, 4):
        x1 = x + j * 0.23 * r
        height = r * (0.78 - 0.04 * j * j)
        m.rod((x1, y - height, z + 1.6), (x1, y + height, z + 1.6), r * 0.048, A, 5)


def book(m, c):
    m.box((0, 0, 0), (38, 8, 32), W, 1)
    for s in BOTH:
        m.box((0, s * 5, 0), (41, 2.5, 34), c, 0.75)
    m.box((-18, 0, 0), (6, 12, 34), c, 1)
    for z in BOTH:
        m.box((-18, 0, z * 11), (6.7, 12.5, 2), G, 0.33)
    m.box((0, 0, 16), (31, 0.6, 0.35), WOOD)


def laptop(m, i, ink):
    # The hinge, socket strip, key caps and trackpad remain visible in profile.
    colors = {138: 0x6666BF, 148: WOOD, 157: H, 164: S, 178: 0x365490, 184: S, 190: V}
    c = colors[i]
    m.box((0, -13, 1), (53, 5, 32), c, 1.15)
    m.box((0, -11, 1), (52, 1.8, 31), c, 0.6)
    m.rod((-24, -10, -13), (24, -10, -13), 1.7, D, 8)
    for s in BOTH:
        for z in (-6, 0, 6):
            m.box((26.45 * s, -13, z), (0.4, 1.5, 3.6), D)
    lid = Model()
    lid.box((0, 6, 0), (52, 34, 4), c, 1.4)
    lid.box((0, 6, 2), (48, 29, 1), D, 0.4)
    lid.box((0, 6, -2), (8, 8, 0.48), Y if i == 148 else H, 0.2, (0, 0, 45))
    if i in (138, 164, 184, 190):
        crop = {138: (14, 16, 51, 35), 164: (12, 9, 52, 34), 184: (13, 24, 51, 37), 190: (23, 31, 42, 41)}[i]
        stamp(lid, ink, (0, 6, 2.62), 26 if i == 190 else 47, 26, crop)
    if i == 148:
        for s in BOTH:
            for j in (-2, -1, 0, 1, 2):
                lid.path([(8 * s, 6 + 2 * j, 2.7), (14 * s, 6 + 4 * j, 2.7), (20 * s, 6 + 4 * j, 2.7)], 0.57, T, 4)
                disc(lid, 20 * s, 6 + 4 * j, 2.8, 0.94, 0.48, A, 6)
        for s in BOTH:
            curve(
                lid,
                [(-13, 6, 3, 1), (-6, 6 + s * 6, 3, 1), (0, 6 + s * 7, 3, 1), (6, 6 + s * 6, 3, 1), (13, 6, 3, 1)],
                A,
            )
        disc(lid, 0, 6, 3, 6, 1, T)
        disc(lid, 0, 6, 3.5, 3.8, 1, A)
        disc(lid, 0, 6, 4, 2, 0.8, D)
        disc(lid, -1, 7, 4.7, 0.7, 0.2, W)
    if i == 157:
        lid.box((0, 6, 2.6), (47, 27, 0.64), 0x154754)
        for j in range(10):
            lid.box((j % 4 * 2 - 6, 17 - 2.4 * j, 3), (17 + j * 0.9, 0.95, 0.52), A)
        tree(m, -8, 20, 40, J, K)
    if i == 178:
        put(lid, scales, (0, 23, 4), 1, (0, 0, 0), 0, 17, 10, A)
        lid.rod((0, 2, 3), (0, 29, 3), 1.7, A)
        lid.box((0, 3, 3), (20, 2, 2), A, 0.75)
        for y in (-5, -2, 1):
            lid.box((0, y, 2.7), (40 - 2 * y, 0.97, 0.4), T)
    if i == 184:
        from equipment import clapper

        put(lid, clapper, (0, 20, 0), 0.91)
    if i == 190:
        for s in BOTH:
            lid.box((19 * s, 6, 3), (12, 29, 8), V, 1)
            for y in (-0.5, 12):
                rim(lid, 19 * s, y, 7, 5.3, G)
        lid.path([(-21, 22, 0), (-21, 29, 0), (21, 29, 0), (21, 22, 0)], 1.15, V, 5)
    m.add(lid, (0, 0, -13), (-10, 0, 0))
    for j in range(4):
        if i == 138 and j < 3:
            continue
        for k in range(-5, 6):
            x = k * 4.15
            if i == 157 and abs(x) < 8:
                continue
            m.box(
                (x, -9.5, -8 + 4 * j),
                (3.62, 1.58, 3.2),
                W if i in (164, 148) else Y if i in (178, 184) else T if i == 157 else S,
            )
            if i == 164:
                m.rod((x, -9, -8 + 4 * j), (x, -7, -8 + 4 * j), 1.73, W, 5, 0.25)
    m.box((0, -10, 11), (17, 0.8, 7), D)
    m.box((0, -9.6, 11), (15, 0.5, 5), H)
    if i == 138:
        for s in BOTH:
            put(m, rim, (16 * s, -10, -2), 1, (-90, 0, 0), 0, 0, 0, 7, H)


def camera(m, c, trim, side=1):
    m.box((0, -5, 0), (34, 24, 19), c, 2.4)
    m.box((0, -5, 9), (31, 22, 3), c, 0.9)
    m.box((0, -5, -9), (25, 15, 1.8), D, 0.7)
    for x in (-12, -5, 2):
        m.box((x, -4, 10.7), (4, 2, 1), trim)
    m.rod((15 * side, -3, 0), (26 * side, -3, 0), 5, D, 12, 8)
    m.rod((24 * side, -3, 0), (28 * side, -3, 0), 9, trim, 12)
    m.rod((27 * side, -3, 0), (29 * side, -3, 0), 7, T, 12)
    m.rod((-17 * side, -4, 0), (-22 * side, -4, 0), 3, trim)
    m.box((-22 * side, -4, 0), (3, 10, 9), c, 0.6)
    for s in BOTH:
        m.box((s * 10, -17, 0), (6, 4, 9), D, 0.64)


def build(m, i, ink):
    if i in (138, 148, 157, 164, 178, 184, 190):
        put(m, laptop, (0, 0, 0), 1, (18, -18 if i in (148, 157) else 0, 0), i, ink)
    elif i == 128:  # Public Address
        base(m, -8, 40, 27, D, G)
        laurels(m, 8, 21)
        m.path([(-11, 12, 0), (-11, -2, 0), (0, -5, 0), (11, -2, 0), (11, 12, 0)], 1.45, B)
        m.rod((0, -10, 0), (0, -4, 0), 2.7, G)
        put(m, mic, (0, 10, 0), 1.29, (0, 0, 0), 0xDD8536)
        m.rod((-11, 9, 0), (11, 9, 0), 2, B)
    elif i == 129:  # Three microphone buds on a branching lead
        m.box((0, -18, 0), (29, 17, 17), R, 2)
        m.box((0, -20, 8.5), (24, 10, 1.4), D)
        for x in range(-10, 11, 3):
            m.box((x, -20, 9.5), (0.63, 9, 0.4), S)
        for x in range(-9, 10, 6):
            disc(m, x, -13, 9.4, 1.56, 1.8, G, 8)
        for s in (-1, 0, 1):
            y = 13 if s else 21
            curve(m, [(0, -10, 0, 2.5), (s * 5, -3, 0, 2), (12 * s, 3, 1, 1.5), (16 * s, y, 0, 1.4)], B)
            put(m, mic, (16 * s, y, 0), 0.78, (0, 0, -16 * s), A)
    elif i == 130:
        put(m, rex, (0, 1, 0), 1.32, (0, -14, 12), N, W)
        put(m, horn, (5, 1, 1), 0.62, (0, -26, 0), V, 0x55248D, F)
        m.rod((-12, 2, 0), (-10, -22, 1), 6, K, 10, 3)
    elif i == 131:
        m.box((0, 0, 0), (52, 31, 14), O, 3)
        m.rod((-19, 14, 0), (-19, 34, 0), 1.2, S, 6)
        m.box((-19, 16, 0), (4, 4, 5), J)
        pad(m, -17, -2, 7.6, 1, A)
        buttons(m, 17, 1, 7.7, 1.36, [N, A, N, A])
        speaker(m, 0, 3, 7, 9)
        for s in BOTH:
            m.box((4 * s, -10, 7), (6, 2, 2), A)
    elif i in (132, 176):
        put(m, gavel, (0, 0, 0), 1, (0, -10, -38), i)
    elif i == 133:
        horn(m, R, 0x74182F, G)
        m.box((-1, -10, 0), (6, 13, 6), G, 1, (0, 0, 17))
        m.rod((-17, 1, 0), (-17, 8, 0), 1.5, B)
        disc(m, -17, 7, 0, 2.35, 6, G, 8)
        m.box((-3, 14, 0), (34, 4, 5), D, 0.32, (0, 0, 27))
        for k in range(-2, 3):
            m.box((-3 + 6 * k, 14 + 3 * k, 0), (3.25, 4.8, 5.25), W, rot=(0, 0, -4))
    elif i == 134:
        base(m, -23, 23, 20, G, Y, 4)
        m.rod((0, -24, 0), (0, 1, 0), 1.4, G)
        wave(m)
        put(m, mic, (4, -1, 6), 0.85, (0, 0, 0), W)
    elif i == 135:
        m.rod((0, -29, 0), (0, 9, 0), 1.8, K)
        for s in BOTH:
            peb(m, 8 * s, -17, 0, 10, 4, 4, J, s * 30)
        for j in range(16):
            a = tau * j / 16
            peb(m, 16 * sin(a), 8 + 16 * cos(a), 0, 3.8, 9, 3.5, Y if j % 2 else G, -j * 22.5)
        disc(m, 0, 8, 0, 12, 12, D)
        rim(m, 0, 8, 6, 12.5, S)
    elif i == 136:
        m.box((0, 0, 0), (54, 29, 17), SOIL, 3.2)
        m.path([(-17, 13, 0), (-17, 20, 0), (17, 20, 0), (17, 13, 0)], 1.4, T)
        put(m, mammoth, (0, 0, 9), 0.93, (0, 0, 0), WOOD)
        for s in BOTH:
            m.box((19 * s, 0, 9), (14, 24, 4), T, 1)
            rim(m, 19 * s, 7, 11, 4, A)
            speaker(m, 19 * s, -5, 11, 6)
            for j in range(-2, 3):
                m.rod((19 * s + 2 * j, -13, 7), (19 * s + 2 * j, -17, 7), 2, B, 5, 0)
    elif i == 137:
        curve(
            m,
            [
                (0, -4, 2, 1),
                (-5, -3, 3, 2.4),
                (-7, -10, 4, 3),
                (0, -13, 3, 4),
                (5, -7, 2, 4),
                (2, 0, 0, 4.5),
                (-6, 2, -1, 5),
                (-12, -6, 0, 5),
                (-10, -16, 0, 6),
                (-2, -19, 0, 6),
                (6, -14, 0, 7),
                (7, -4, 0, 7),
                (1, 7, 0, 6),
            ],
            A,
            10,
            streak=T,
        )
        put(m, horn, (10, 8, 0), 0.87, (0, 0, 13), A, F, 0xFFAFD4)
        for x in (-10, -5, 0):
            m.rod((x, 4, 0), (x - 3, 17 - (x + 5) ** 2 * 0.13, 0), 3, G, 5, 0.3)
    elif i == 139:
        column(m, -18, 14, 8)
        tree(m, 0, 23, 26, T)
    elif i == 140:
        base(m, -14, 43, 24, D, S)
        m.lathe([(-14, 8), (-12, 8), (-8, 3), (-3, 3)], G, 10)
        controls(m, G)
        for s in BOTH:
            wing(m, s)
    elif i == 141:
        base(m, -15, 37, 31, S, D, 8)
        column(m, -14, 26, 7)
        m.rod((0, 12, 0), (0, 22, 0), 1.5, G)
        scales(m, 18, 21, 12)
        for s in BOTH:
            for j in range(4):
                peb(m, (10 + 3 * j) * s, -15 + j * 2, 7, 2.1, 5, 1, J, s * (48 - 20 * j))
    elif i == 142:
        m.lathe([(-23, 17), (-20, 17), (-19, 15), (-14, 15)], [R, F, R], 14)
        curve(m, [(-2, -14, 0, 3), (10, -8, 0, 3), (10, -3, 0, 3), (-9, -1, 0, 3), (-10, 7, 0, 3)], S, 6, streak=H)
        reel(m, 0, 14, 0, 14, G, WOOD)
        for j in range(12):
            a = tau * j / 12
            m.rod((12 * sin(a), 14 + 12 * cos(a), 0), (18 * sin(a), 14 + 18 * cos(a), 0), 2.7, G, 5, 0)
    elif i == 143:
        base(m, -18, 24, 24, D, S, 12)
        laurels(m, 0, 19)
        clef(m, 0, 2, 1, 1.23)
    elif i == 144:
        base(m, -18, 42, 35, S, H, 11)
        wave(m, T, W)
    elif i == 145:
        base(m, -13, 36, 29, D, S, 10)
        curve(m, [(0, -14, -2, 2.1), (2, 0, -4, 1.7), (-5, 5, -4, 1.3), (7, 17, -5, 1)], 0x94613A)
        for x, y, z, c in [(-10, 6, -3, 0x5B967F), (7, 20, -5, 0x74A28E), (5, -4, 4, 0x73A786)]:
            put(m, bubble, (x, y, z), 0.91, (0, x, 12 if x < 0 else -11), c)
    elif i == 146:
        base(m, -16, 33, 26, R, WOOD)
        peb(m, 0, -3, 0, 12, 15, 12, G, -25)
        m.rod((2, 4, 0), (7, 11, 0), 13, B, 10, 8)
        for j in range(10):
            a = tau * j / 10
            peb(m, 5 + 9 * sin(a), 7 - 5 * sin(a), 10 * cos(a), 3.3, 4, 3, G)
        put(m, vine, (6, 18, 0), 0.8)
    elif i == 147:
        base(m, -17, 45, 32, WOOD, G, 9)
        peb(m, 4, 2, -4, 17, 16, 14, S)
        for x in BOTH:
            for z in BOTH:
                m.rod((4 + x * 10, 0, -4 + z * 8), (4 + x * 10, -17, -4 + z * 8), 5, D, 8, 4)
        put(m, mammoth, (0, 9, 9), 1, (0, -23, 0), S)
    elif i == 149:
        put(m, rex, (0, -10, 0), 1.25, (0, 180, 8), 0xF4D9A6, W)
        tree(m, 6, 21, 16, N)
    elif i == 150:
        m.box((0, -14, 0), (36, 22, 12), V, 2)
        m.box((0, -11, 6), (30, 14, 1), 0x693689)
        m.box((0, -10, 6.6), (28, 9, 1), F)
        m.box((0, -10, 7.2), (13, 8, 0.8), W)
        for x in BOTH:
            disc(m, x * 11, -10, 7.2, 2.9, 1.4, D, 8)
            disc(m, x * 11, -10, 8, 1.32, 0.4, H, 8)
        for x in range(-12, 13, 3):
            m.box((x, -25, 0), (2, 4, 7), G)
        tree(m, -3, 21, 25)
        for s in BOTH:
            curve(m, [(1, 5, 0, 3), (7 * s, -4, 6, 2.3), (5 * s, -13, 8, 1.7), (12 * s, -20, 8, 0.7)], WOOD)
    elif i == 151:
        put(m, book, (0, -14, 0), 1, (16, -23, 0), R)
        tree(m, -8, 21, 32)
        scales(m, 7, 24, 12)
    elif i == 152:
        put(m, reel, (0, -15, 0), 1, (-68, 0, 0), 0, 0, 0, 19, R)
        tree(m, -7, 24, 31, K, D)
        curve(m, [(0, -7, 2, 1.4), (8, 1, 4, 1.4), (-6, 7, 3, 1.4), (-8, 14, 2, 1)], H)
        m.path([(14, -15, -2), (25, -17, 4), (31, -20, 10), (28, -28, 15)], 1.6, D, 5)
    elif i == 153:
        m.box((0, -18, 0), (23, 22, 18), V, 1.5)
        rim(m, 0, -20, 9, 6, S)
        rim(m, 0, -11, 9, 2.8, D)
        tree(m, -7, 22, 28, K, K)
        clef(m, 0, 8, 9, 0.91)
    elif i in (154, 155):
        c = 0xFF8069 if i == 154 else L
        m.lathe(
            [(-23, 9), (-21, 11), (-14, 16), (-6, 16), (-4, 17), (-4, 14), (-6, 14)],
            [c, c, c, c, W if i == 154 else V, SOIL],
            16,
        )
        if i == 154:
            put(m, wave, (1, 11, 0), 0.8)
        else:
            tree(m, -5, 23, 26, J, 0x732545)
            for x, c in [(-11, N), (11, T)]:
                peb(m, x, 12, 7, 9, 5, 7, c)
                m.poly([(x - 3, 10), (x + 4, 10), (x + 3, 4)], 5, 9, c)
    elif i == 156:
        shell(m, 0, -25, 0, 20, A)
        tree(m, -6, 24, 26, F, 0x8C275E)
        trident(m, 0, 4, 6, G)
    elif i == 158:
        put(m, book, (0, 0, 0), 1, (-90, 0, 0), R)
        m.box((1, 0, 6.5), (31, 30, 1), G, 0.4)
        for x in range(-10, 15, 6):
            for y in (-10, 0, 10):
                m.box((x, y, 7), (4, 4, 1.3), B, 0.4, (0, 0, 45))
        put(m, rex, (1, 1, 9), 0.56, (0, -4, 0), W, Y)
    elif i == 159:
        camera(m, O, WOOD, -1)
        for s in BOTH:
            reel(m, 9 * s, 14, 0, 9, O, SOIL)
        put(m, rex, (0, -6, 12), 0.7, (0, 180, 0), T, W)
    elif i == 160:
        disc(m, 0, 0, 0, 25, 4, D, 32)
        for s in BOTH:
            for r in (15, 18, 21, 24):
                m.ring((0, 0, s * 2), r, r - 0.67, 0.7, S, 24)
            disc(m, 0, 0, s * 2, 12, 0.8, WOOD)
        put(m, rex, (0, -1, 3), 0.61, (0, 0, -6), 0xFFDEA3, W)
    elif i == 161:
        wave(m, T)
        put(m, rex, (9, 14, 3), 0.86, (0, 0, -12), A, C)
    elif i == 162:
        # Walkie-talkie with hinged jaws, an eye dial and speech key.
        m.box((-5, 0, 0), (21, 37, 15), J, 3)
        m.box((1, 9, 0), (27, 18, 14), N, 3)
        m.rod((-11, 16, 0), (-11, 32, 0), 1.2, K, 7)
        disc(m, 3, 11, 7.4, 6, 2, K)
        disc(m, 4, 12, 8.6, 3, 1, N)
        speaker(m, -6, -9, 8, 7)
        for y in (-1, 8, 14):
            m.box((-16, y, 0), (3, 4, 7), N, 0.45)
        curve(m, [(1, -6, 3, 3), (9, -14, 3, 2.6), (24, -14, 2, 1.6)], N)
        for x in (14, 19, 23):
            m.rod((x, -13, 3), (x, -9, 3), 1.5, W, 5, 0)
        put(m, bubble, (19, 6, 3), 0.73, (0, 0, 0), O)
    elif i == 163:
        m.lathe(
            [(-21, 4), (-18, 10), (-12, 14), (-2, 15), (8, 12), (12, 9), (12, 7), (9, 7)],
            [0xD9C69A, W, W, W, W, Y, SOIL],
            12,
        )
        for j in range(11):
            a = tau * j / 11
            m.rod((9 * sin(a), 11, 9 * cos(a)), (7 * sin(a), 14 + j % 3 * 2, 7 * cos(a)), 2.65, W, 5, 0)
            r, y = (14, -7) if j % 2 else (13, 4)
            peb(m, r * sin(a), y, r * cos(a), 2.45, 3.1, 2.45, N)
        vine(m, 23)
        curve(m, [(5, -10, -5, 5), (16, -13, -5, 4), (22, -10, -2, 3), (24, -3, 2, 0.23)], O, 7, streak=G)
    elif i == 165:
        controls(m, R)
        m.rod((0, -4, 7), (0, 9, 7), 0.93, Y)
        m.box((0, -4, 7), (9, 1.5, 1.5), Y)
        put(m, scales, (0, 8, 7), 0.54, (0, 0, 0), 0, 14, 9, G)
    elif i == 166:
        # Neck of the game guitar extends into the body. Four frets and
        # parallel strings separate the coloured strumming keys.
        guitar = Model()
        peb(guitar, 0, -13, 0, 13, 12, 5, V)
        peb(guitar, -7, -5, 0, 8, 10, 5, V)
        peb(guitar, 7, -7, 0, 7, 8, 5, V)
        for s in BOTH:
            guitar.rod((10 * s, -9, 0), (14 * s, 6 + s * 2, 0), 4, V, 7, 0.45)
        guitar.box((0, 12, 0), (7, 36, 5), D, 0.65)
        guitar.box((0, 30, 0), (10, 11, 6), V, 1.2)
        for y, c in zip(range(7, 25, 4), [J, O, L, R, V]):
            guitar.box((0, y, 2.8), (7, 3, 1.5), c)
        for x in (-5, 5):
            for y in (27, 31, 35):
                guitar.box((x, y, 0), (3, 1.8, 2), H)
        guitar.box((0, -6, 5), (8, 3, 2), D)
        pad(guitar, -6, -13, 5, 0.62, D)
        buttons(guitar, 4, -15, 5, 0.71, [J, R, L, Y])
        for x in (-1.5, 0, 1.5):
            guitar.rod((x, -6, 5.8), (x, 34, 4.3), 0.24, H, 4)
        m.add(guitar, rot=(0, -8, -40))
    elif i == 167:
        # Arcade cabinet, recessed screen with hood, joystick and coin tray.
        m.box((0, 0, -4), (33, 46, 19), T, 2)
        m.box((0, -15, 6), (33, 19, 18), T, 1)
        m.box((0, 23, 6), (34, 9, 16), T, 0.8)
        m.box((0, 23, 14), (28, 6, 1), O)
        m.box((0, 8, 6), (28, 22, 4), D, 1)
        m.box((0, 8, 8), (25, 18, 1), A)
        m.box((0, -3, 13), (34, 5, 13), T, 0.76)
        m.box((3, -15, 15), (12, 8, 2), D, 0.33)
        m.box((4, -15, 16), (2, 5, 1), O)
        m.rod((-7, -1, 14), (-7, 4, 14), 0.91, D)
        peb(m, -7, 4, 14, 2.3, 2.3, 2.3, O)
        for j in range(3):
            m.rod((2 + j * 4, -1, 14), (2 + j * 4, 0.5, 14), 1.5, O, 8)
        put(m, wave, (-16, -14, 11), 0.63, (0, 0, 24), L, C)
    elif i == 168:
        for s, c in [(-1, R), (1, 0x12CCE0)]:
            # Opposing speech tails, one half of the controls on each.
            m.box((s * 12, -s * 3, -s * 2), (32, 23, 11), c, 4.6)
            m.poly([(12 * s, -s * 3 - 7), (23 * s, -s * 3 - 15), (21 * s, -s * 3 - 7)], -2 - 2 * s, 2 - 2 * s, c)
        pad(m, -18, 3, 8, 1, G)
        for x in (-10, -5):
            disc(m, x, x + 11, 8, 2.6, 2, Y, 8)
        buttons(m, 15, -3, 4, 1.55, [G, J, R, Y])
    elif i == 169:
        m.box((0, 0, 0), (31, 40, 13), J, 3)
        m.box((0, 8, 6), (25, 20, 3), K, 1)
        m.box((0, 8, 8), (21, 16, 1), 0x9DBD73)
        m.box((-1, 13, 8.6), (14, 1.1, 0.4), 0xCADB8B)
        for x in (-3, 3):
            m.box((x, -16, 6.6), (4, 1.22, 1.1), K, 0.24)
        pad(m, -7, -8, 7, 0.84, K)
        buttons(m, 7, -7, 7, 0.85, [K, Y, R, K])
        put(m, vine, (0, 21, 0), 0.45)
        for s in BOTH:
            curve(
                m,
                [
                    (0, -27, 0, 2),
                    (13 * s, -17, 1, 6),
                    (20 * s, -6, 1, 4.2),
                    (21 * s, 13, -1, 1.7),
                    (24 * s, 19, -1, 0.28),
                ],
                G,
                8,
                streak=Y,
            )
    elif i == 170:
        joystick = Model()
        joystick.box((0, -11, 0), (40, 12, 32), O, 2)
        for s in BOTH:
            joystick.box((s * 19, -11, 0), (7, 13, 33), W, 1.5)
            joystick.rod((s * 10, -6, s * 9), (s * 10, -2, s * 9), 3.4, R, 10)
        joystick.rod((0, -6, 0), (0, -3, 0), 6, D)
        joystick.rod((0, -3, 0), (0, 13, 0), 2, H)
        put(joystick, mammoth, (0, 17, 0), 0.67, (-17, 23, 0), WOOD)
        m.add(joystick, rot=(20, -22, 0))
    elif i == 171:
        m.box((0, -5, 0), (45, 28, 12), L, 2)
        m.box((0, -5, 6), (36, 20, 2), R, 0.8)
        m.box((0, -5, 7), (34, 18, 1.4), G)
        stamp(m, ink, (0, -5, 7.78), 33, 17, (16, 29, 47, 45))
        trident(m, 0, 17, 0, G)
        m.box((0, -21, 0), (39, 7, 8), D)
        for j in range(-8, 9):
            m.box((j * 2, -21, 0), (1.5, 6, 9), G)
    elif i == 172:
        from equipment import clapper

        m.box((0, -12, 0), (55, 30, 8), S, 1)
        put(m, clapper, (0, 2, 0))
        m.rod((0, -22, 5), (0, 0, 5), 1.35, H)
        m.box((0, -20, 5), (20, 3, 2), H)
        put(m, scales, (0, -4, 5), 0.8, (0, 0, 0), 0, 17, 11, H)
        put(m, gavel, (12, 12, 4), 0.53, (0, 0, -58), i)
    elif i == 173:
        # A portable courtroom turntable in a velvet-lined travelling case.
        deck = Model()
        deck.box((0, -10, 0), (48, 12, 35), R, 1.45)
        deck.box((0, 9, -15), (47, 33, 4), R, 1)
        deck.box((0, 9, -13), (41, 26, 1), 0x641839)
        deck.rod((0, 0, -11), (0, 20, -11), 0.85, G)
        put(deck, scales, (0, 17, -11), 0.54, (0, 0, 0), 0, 19, 17, G)
        deck.rod((-5, -4, 1), (-5, 0, 1), 13, D, 18)
        deck.rod((-5, 0, 1), (-5, 0.75, 1), 5, R)
        deck.path([(15, -4, -7), (15, 3, -7), (7, 2, 8)], 1, G)
        put(deck, gavel, (-5, 9, 1), 0.48, (0, 0, 0), i)
        deck.path([(-6, -10, 17), (-6, -10, 21), (6, -10, 21), (6, -10, 17)], 1.2, G)
        for s in BOTH:
            deck.box((s * 17, -9, 18), (3, 5, 1), G)
        m.add(deck, rot=(22, 0, 0))
    elif i == 174:
        for s in BOTH:
            page = Model()
            page.box((s * 12, -3, 0), (25, 3, 34), R, 0.5)
            page.box((s * 12, 0, 0), (23, 5, 32), W, 1)
            for k in range(-11, 14, 4):
                page.box((s * 12, 2.6, k), (16, 0.75, 1.35), WOOD)
            m.add(page, (0, -9, 0), (27, 0, 9 * s))
        m.rod((0, -9, 0), (0, 23, 0), 1.5, G)
        scales(m, 20, 18, 11)
        put(m, wave, (15, -5, 3), 0.61, (0, 180, 4), A, C)
    elif i == 175:
        peb(m, 0, -16, 0, 13, 9, 11, WOOD)
        curve(m, [(0, -24, 5, 1.3), (-1, -17, 11, 1), (2, -12, 10, 0.8), (-2, -9, 7, 0.55)], SOIL)
        m.rod((0, -10, 0), (0, 23, 0), 1.6, J)
        put(m, vine, (0, 4, 1), 0.56)
        scales(m, 17, 21, 15, G, 2)
        m.rod((0, 22, 0), (0, 28, 0), 2, J, 6, 0.1)
    elif i == 177:
        trident(m, 0, 17, 0, A)
        m.rod((0, -25, 0), (0, 13, 0), 1.7, T)
        scales(m, 8, 20, 19, A, 1)
    elif i == 179:
        put(m, wave, (0, 0, 0), 1, (0, 180, 0), T, C)
        reel(m, -19, -12, 8, 12, H, D)
        # Curved, perforated film track around the crest.
        for j in range(15):
            a = 0.17 * j - 1.15
            x, y = 23 * cos(a), 23 * sin(a)
            m.box((x, y, 4), (5, 3.7, 9), D, 0.22, (0, 0, a * 360 / tau))
            m.box((x, y, 8.56), (3, 3.1, 0.4), L, rot=(0, 0, a * 360 / tau))
    elif i == 180:
        camera(m, 0x8C4065, G)
        disc(m, 8, -5, 11, 4, 2, G)
        for s, c in [(-1, F), (1, A)]:
            put(m, bubble, (13 * s, 17 + s * 3, 0), 0.83, (0, s * 9, s * 5), c)
            m.rod((7 * s, 4, 0), (11 * s, 13, 0), 1.8, 0x72335A)
    elif i == 181:
        # Tapered striped tub. Alternate colours on the actual facets.
        m.lathe([(-23, 10), (3, 15), (5, 16), (6, 16)], W, 18)
        for j in range(0, 18, 2):
            a = tau * j / 18
            m.face(
                [
                    (r * cos(t), y, -r * sin(t))
                    for y, r, t in [(-23, 10.1, a), (-23, 10.1, a + tau / 18), (3, 15.1, a + tau / 18), (3, 15.1, a)]
                ],
                R,
            )
        for j in range(16):
            a = 2.4 * j
            r = 13 - 0.63 * j
            peb(m, r * cos(a), 5 + 0.55 * j, r * sin(a), 4.7, 4.6, 4.3, Y if j % 3 else W)
        for x in (-7, 6):
            put(m, vine, (x, 18, x * 0.5), 0.61)
        for x in (-15, 14):
            peb(m, x, -20, 5, 4, 4, 4, Y)
    elif i == 182:
        put(m, mammoth, (0, 0, 3), 1.42, (0, 0, 0), WOOD)
        for s in BOTH:
            reel(m, 18 * s, 4, 0, 11, H)
            m.rod((11 * s, 5, 0), (21 * s, 5, 0), 3, S)
    elif i == 183:
        # A conch camera on a three-legged pan head.
        for j in range(3):
            a = tau * j / 3
            m.rod((0, -6, 0), (18 * sin(a), -26, 16 * cos(a)), 1.8, T, 6, 0.85)
        m.path([(0, -7, 0), (-16, -8, 3)], 1, T)
        for j in range(5):
            m.rod((-23 + j * 7, 6, 0), (-16 + j * 7, 6, 0), 3 + j * 2.5, 0xFFCEF0, 10, 5 + j * 2.5)
        m.rod((0, -8, 0), (0, 0, 0), 3, T)
        m.rod((12, 6, 0), (22, 6, 0), 8, W, 10, 4)
        m.rod((21, 6, 0), (28, 6, 0), 4, T, 10, 8)
        for s in BOTH:
            reel(m, 8 * s, 20, 0, 8, Y, B)
        put(m, trident, (3, 5, 12), 0.64, (0, 0, 0), 0, 0, 0, T)
    elif i == 185:
        wave(m, L, C)
        # Individually pitched piano keys, two black keys then three.
        for j in range(12):
            a = 0.22 + j * 0.195
            x, y = 24 * cos(a), 24 * sin(a)
            m.box((x, y, 4), (12, 4.3, 9), W, 0.3, (0, 0, a * 360 / tau))
            if j % 7 not in (2, 6):
                m.box((x * 1.1, y * 1.1, 8), (7, 1.9, 4), D, 0.35, (0, 0, a * 360 / tau))
    elif i == 186:
        m.ball((0, 0, 0), (18, 18, 18), L, 14, 9)
        for j in range(3):
            # Continents wrap around the back as well as the front.
            land = Model()
            for x, y, z, w, h in [
                (-8, 7, 14.4, 6, 6),
                (-4, -2, 17, 4, 7),
                (-2, -9, 15, 3, 5),
                (10, 4, 14.4, 5, 7),
                (9, -10, 12, 4, 3),
            ]:
                peb(land, x, y, z, w, h, 2.2, J, -23)
            m.add(land, rot=(0, 120 * j, 0))
        m.path([(-21, 0, 0), (-20, 12, 0), (-11, 21, 0), (0, 23, 0), (10, 21, 0), (20, 12, 0), (21, 0, 0)], 1.8, G)
        for s in BOTH:
            m.rod((17 * s, 0, 0), (22 * s, 0, 0), 8, D)
            m.rod((22 * s, 0, 0), (25 * s, 0, 0), 6, G)
        put(m, bubble, (10, -14, 13), 0.56, (0, 0, 0), R)
        m.path([(22, 0, 0), (23, -9, 3), (18, -14, 11)], 0.75, D)
    elif i == 187:
        vine(m, -7)
        for s in BOTH:
            peb(m, s * 6, -18, 0, 3, 10, 5, G, -38 * s)
        disc(m, 0, 10, 0, 15, 4, 0x59318B, 24)
        for s in BOTH:
            disc(m, 0, 10, s * 2, 6, 1, V)
            disc(m, 0, 10, s * 2.5, 1, 1, D)
            for r in (8, 11, 14):
                m.ring((0, 10, s * 2), r, r - 0.58, 0.8, V, 20)
    elif i == 188:
        curve(
            m,
            [
                (3, -11, -3, 2.4),
                (-6, -18, -4, 3),
                (-16, -16, -4, 3),
                (-21, -6, -4, 3),
                (-19, 8, -4, 4),
                (-9, 14, -4, 5),
                (0, 15, -4, 6),
            ],
            G,
            9,
            streak=Y,
        )
        put(m, horn, (0, 16, -4), 0.86, (0, -8, 9), G, WOOD, Y)
        put(m, mammoth, (-3, -3, 3), 0.9, (0, 29, 0), WOOD)
    elif i == 189:
        base(m, -21, 28, 17, G, Y, 5)
        for s in BOTH:
            curve(
                m,
                [
                    (0, -22, 0, 3),
                    (14 * s, -16, 0, 3),
                    (19 * s, -6, 0, 2.7),
                    (13 * s, 11, 0, 2.1),
                    (13 * s, 19, 0, 2),
                    (16 * s, 20, 0, 1.6),
                    (18 * s, 16, 0, 1.2),
                    (15 * s, 16, 0, 0.8),
                ],
                G,
                8,
                streak=Y,
            )
        m.rod((-15, 12, 0), (15, 12, 0), 1.4, G)
        for x in range(-8, 9, 4):
            m.rod((x, -20, 0), (x, 12, 0), 0.62, A, 6)
        shell(m, 0, -21, 2, 12, F)
        put(m, trident, (0, 19, 0), 0.56, (0, 0, 0), 0, 0, 0, A)
    elif i == 191:
        peb(m, 0, 0, 0, 24, 18, 10, 0x14C0BD)
        m.poly([(-14, -11), (-19, -24), (-4, -14)], -4, 4, T)
        put(m, wave, (11, -4, 8), 0.65, (0, 180, 10), T, C)
        m.rod((-11, -13, 6), (11, -13, 6), 1.5, A)
        curve(m, [(-20, 3, 4, 0.78), (-16, 10, 5, 0.95), (-9, 14, 5, 0.83), (-4, 15, 5, 0.2)], C)
    else:
        raise ValueError(i)
