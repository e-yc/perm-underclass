"""Physical models for regular print sheets 1–4. +Y up and +Z toward the viewer."""

from math import cos, sin, tau
from mesh import Model
from finish import stamp
from figures import _carve, skull, canopy
from equipment import clapper
from trimmings import baseball, lock, trident, sprout

DARK, STEEL, WHITE, MILK, BONE = 0x191B30, 0x627090, 0xFFFCF5, 0xFFEBCB, 0xEBBF80
GOLD, LEMON, ORANGE, WOOD, TEAK = 0xFFB421, 0xFFDC59, 0xEB6519, 0x743520, 0xAF5C2C
RUBY, RED, ROSE, BLUSH, GRAPE, LILAC = 0x8D1A47, 0xDC1C39, 0xFF619A, 0xFFABD0, 0x893FB5, 0xC991FF
NAVY, BLUE, SKY, ICE = 0x223064, 0x285FD5, 0x53BCEE, 0xAFE6FF
PINE, LEAF, LIME, JADE, MINT = 0x17643C, 0x39A74E, 0x96DD30, 0x10A19F, 0x82EDCD
BOTH = (-1, 1)


def add(m, builder, xyz, scale=1, roll=0, remap=None):
    part = Model()
    builder(part)
    part.points = [p * scale for p in part.points]
    if remap:
        part.inks = [remap.get(c, c) for c in part.inks]
    m.add(part, xyz, (0, 0, roll))


def disk(m, x, y, z, r, c, d=1, n=12):
    m.rod((x, y, z - d / 2), (x, y, z + d / 2), r, c, n)


def wire(m, pts, r, c):
    _carve(m, [(*p, r) for p in pts], c, 7)


def heart(m, x, y, z, w, c, d):
    pts = [
        (0, 0.28),
        (-0.18, 0.42),
        (-0.36, 0.4),
        (-0.5, 0.24),
        (-0.5, 0.06),
        (-0.43, -0.09),
        (0, -0.52),
        (0.43, -0.09),
        (0.5, 0.06),
        (0.5, 0.24),
        (0.36, 0.4),
        (0.18, 0.42),
    ]
    m.poly([(x + a * w, y + b * w) for a, b in pts], z - d / 2, z + d / 2, c)


def drive(m, x, y, z, r, color=WHITE, sign=1):
    """Raised drive teeth inside the dark hub of a cassette."""
    disk(m, x, y, z, r, DARK, r * 0.4)
    m.ring((x, y, z + sign * r * 0.2), 0.84 * r, 0.49 * r, 0.25 * r, color, 12)
    for j in range(6):
        a = tau * j / 6
        m.box(
            (x + 0.47 * r * cos(a), y + 0.47 * r * sin(a), z + sign * 0.19 * r),
            (0.29 * r, 0.22 * r, 0.23 * r),
            color,
            rot=(0, 0, j * 60),
        )


def deck(m, body, label, trim, reels=WHITE):
    """54 × 34 cassette shell, with a dark gasket, take-up spools and head openings."""
    m.box((0, 0, 0), (53, 33, 3), DARK, 0.55)
    for s in BOTH:
        m.box((0, 0, 3 * s), (54, 34, 4), body, 1.2)
        m.box((0, 3, 5 * s), (47, 20, 1.1), label, 0.46)
        m.box((0, 2, 5.6 * s), (32, 10, 1.2), trim, 0.5)
        m.box((0, 2, 6.3 * s), (10, 6, 0.7), DARK)
        m.box((0, 2, 6.7 * s), (5, 5, 0.7), STEEL)
        m.box((0, -12, 5.3 * s), (31, 8, 2.3), body, 0.9)
        for side in BOTH:
            drive(m, side * 10, 2, 6.2 * s, 4.15, reels, s)
            disk(m, side * 23, -13, 5 * s, 1.2, DARK, 1.4, 6)
            disk(m, side * 11, -12, 6.5 * s, 1.3, DARK, 1, 8)
    for x in (-11, 0, 11):
        m.box((x, -16.6, 0), (6, 1.25, 6), DARK)


def book(m, cover, edge, pages=MILK):
    m.box((0, 0, 0), (39, 48, 12), pages, 0.75)
    for z in (-3, 1, 4):
        m.box((19.45, 0, z), (0.25, 45, 0.42), BONE)
    for s in BOTH:
        m.box((0, 0, 6.5 * s), (43, 51, 3), cover, 0.8)
    m.box((-20, 0, 0), (6, 51, 16.8), edge, 1.4)
    for y in (-18, 16):
        m.box((-20.4, y, 0), (6.5, 3, 17.3), cover, 0.8)


def phones(m, w, y, top, z, c):
    wire(
        m,
        [
            (-w, y, z),
            (-w - 1, top - 10, z),
            (-w + 5, top - 3, z),
            (-9, top, z),
            (9, top, z),
            (w - 5, top - 3, z),
            (w + 1, top - 10, z),
            (w, y, z),
        ],
        1.8,
        c,
    )
    for s in BOTH:
        m.ball((s * w, y, z), (4, 8, 7), DARK, 8, 4)
        m.ball((s * (w + 2), y, z), (3, 6.4, 5.6), c, 8, 4)


def stitches(m, center, r, c=RED):
    x, y, z = center
    for s in BOTH:
        pts = []
        for j in range(-4, 5):
            u = j * 0.29
            a = s * (0.39 + 0.32 * u * u)
            p = (x + r * sin(a) * cos(u), y + r * sin(u), z + r * cos(a) * cos(u))
            pts.append(p)
            if -4 < j < 4:
                m.box(p, (r * 0.32, r * 0.064, r * 0.085), c, rot=(0, 0, 22 * s))
        wire(m, pts, 0.62, c)


def crown(m, y, r):
    m.rod((0, y, 0), (0, y + 4, 0), r, GOLD, 12, r + 1)
    for j in range(6):
        a = j * tau / 6
        m.rod((r * cos(a), y + 2, r * sin(a)), ((r + 3) * cos(a), y + 10, (r + 3) * sin(a)), 4, LEMON, 5, 0.3)
    disk(m, 0, y + 2, r + 1, 2, JADE, 2)


def sports(m, i, ink):
    b, s, r, k = m.box, m.ball, m.rod, m.ring
    if i == 0:  # Private League
        book(m, 0x811E22, WOOD)
        stamp(m, ink, (0, 2, 8.1), 37, 44, (12, 6, 51, 49))
        b((18, -1, 9), (11, 7, 3), TEAK, 0.7)
        disk(m, 17, -1, 11, 2, GOLD)
        add(m, lock, (0, -4, 10), 0.38)
    elif i == 1:
        t = Model()
        deck(t, 0xBE194F, MILK, STEEL)
        stitches_ink = (12, 26, 48, 34)
        stamp(t, ink, (0, 9, 5.8), 35, 6, stitches_ink)
        m.add(t, (-2, -6, 0))
        phones(m, 28, -7, 26, 1, STEEL)
    elif i == 2:
        m.lathe(
            [(-19, 16), (-16, 22), (-9, 25), (0, 26), (10, 22), (18, 16), (22, 6), (22, 0)],
            [TEAK, 0xC87022, 0xEFA030, 0xF4B84E, 0xFFD27B, 0xFFE0AA, MILK],
        )
        stitches(m, (0, -2, 0), 26, 0xAC2927)
        for side in BOTH:
            b((0, 0, 25 * side), (17, 2.6, 2), TEAK, 0.6, (0, 0, 42 * side))
            b((0, 0, 25.4 * side), (17, 2.4, 2), BONE, 0.5, (0, 0, -42 * side))
    elif i == 3:
        pen = Model()
        pen.lathe(
            [(-36, 0), (-27, 3.6), (-24, 3.7), (-23, 2.9), (-14, 3), (-13, 4), (1, 5), (3, 5.4), (32, 5.6), (34, 4)],
            [GOLD, LEMON, WOOD, TEAK, GOLD, WOOD, GOLD, 0x872D24, TEAK],
            12,
        )
        pen.box((0, -30, 2.5), (0.7, 6, 0.6), WOOD)
        m.add(pen, rot=(0, 0, -44))
    elif i == 4:
        m.lathe(
            [
                (-25, 12),
                (-22, 14),
                (-18, 16),
                (-9, 18),
                (3, 16),
                (12, 13),
                (20, 15),
                (23, 17),
                (23, 14),
                (19, 12),
                (13, 11),
                (8, 11),
            ],
            [NAVY, BLUE, BONE, MILK, MILK, WHITE, BONE, MILK, BONE, BONE, TEAK],
        )
        wire(m, [(14, 16, 0), (21, 20, 0), (27, 15, 0), (28, 3, 0), (23, -8, 0), (14, -15, 0)], 2.6, NAVY)
        m.poly([(-12, 13), (-25, 21), (-13, 23)], -4, 4, MILK)
        for side in BOTH:
            for j in range(-4, 5):
                b((side * (8 + 0.23 * j * j), 4 * j, 15 - 0.23 * j * j), (4.8, 1.35, 2), RED, rot=(0, 0, 24 * side))
    elif i == 5:
        horn = Model()
        horn.lathe(
            [(-25, 5), (-22, 5), (-21, 6), (1, 10), (20, 17), (23, 18), (24, 16), (20, 14), (-7, 4)],
            [MILK, GOLD, LEAF, LEAF, MILK, WHITE, BONE, WOOD],
        )
        horn.lathe([(-12, 8.1), (-10, 8.5)], RUBY, 12)
        m.add(horn, rot=(10, -20, -85))
        wire(m, [(-11, -5, 0), (-11, -13, 0), (0, -14, 0), (3, -7, 0)], 2, GOLD)
        star = Model()
        star.poly(
            [(0, 7), (2, 2), (7, 2), (3, -1), (4, -6), (0, -3), (-4, -6), (-3, -1), (-7, 2), (-2, 2)], -2, 1, GOLD
        )
        m.add(star, (6, 1, 12), rot=(3, -20, 0))
    elif i == 6:
        s((0, -20, 0), (17, 10, 14), RED)
        s((-8, -26, 10), (18, 2, 10), RUBY)
        r((0, -17, 0), (1, 8, 0), 3.8, TEAK, 7, 2)
        for x, y, z in [(-11, 8, 0), (10, 7, 0), (0, 14, -6), (-5, 17, 4), (8, 17, 4), (0, 5, 4)]:
            s((x, y, z), (11, 10, 11), PINE if y < 10 else LEAF, 8, 5)
        s((0, 12, 13), (10, 9, 4), TEAK)
        for x in range(-2, 3):
            r((x * 3, 12, 14), (x * 4, 25 - abs(x) * 2, 15), 2.6, 0xCE782A, 7)
        s((-8, 15, 17), (4, 8, 3), 0xCE782A, rot=(0, 0, 38))
    elif i == 7:
        add(m, skull, (39, -31, -4), 1.92)
        s((12, 13, 0), (16, 14, 14), RED, 12)
        s((-4, 15, 7), (18, 2, 13), RED)
        for side in BOTH:
            disk(m, 18, 5, side * 11, 9, RED, 6)
            disk(m, 18, 5, side * 14, 4, RUBY, 1.4)
    elif i == 8:
        t = Model()
        t.box((0, 0, 0), (39, 52, 9), RED, 3)
        t.box((0, 3, 4), (34, 41, 3), PINE, 1)
        stamp(t, ink, (0, 4, 5.7), 31, 36, (15, 11, 44, 45))
        t.box((0, -4, 6), (16, 16, 1), LEMON, 0.3, (0, 0, 45))
        t.box((0, -4, 6.5), (12, 12, 1), LEAF, rot=(0, 0, 45))
        t.ball((0, -16, 7), (3, 3, 3), WHITE)
        for x in BOTH:
            t.box((x * 10, -15, 6), (14, 3, 2), GOLD, 0.6, (0, 0, 25 * x))
        m.add(t, rot=(-15, 8, -13))
    elif i == 9:
        s((0, 1, 0), (21, 26, 16), DARK)
        for dx in (-1, 1):
            k((0, 1, dx * 10), 22, 18, 4, GOLD, 16)
            b((0, 4, dx * 14), (51, 14, 8), STEEL, 2)
            b((0, 4, dx * 18), (43, 11, 3), DARK, 1.4)
            for j in (-2, -1, 0, 1, 2):
                r((j * 6, 15, dx * 11), (j * 5, -19, dx * 13), 0.9, GOLD, 6)
            for y in (-14, -5, 12, 18):
                b((0, y, dx * 13), (32, 2, 3), GOLD, 0.6)
        b((0, -20, 0), (14, 10, 31), RED, 2)
    elif i == 10:
        m.lathe([(-24, 12), (-22, 14), (9, 19), (12, 19)], [GOLD, WHITE, RED], 12)
        for j in range(6):
            a = tau * j / 6
            r((13 * cos(a), -23, 13 * sin(a)), (18 * cos(a), 10, 18 * sin(a)), 3.7, RED, 6, 4.6)
        for j in range(30):
            a = j * 2.4
            d = 3.04 * j**0.5
            s((d * cos(a), 20 - j * 0.31, d * sin(a)), (4.1, 4.4, 4), MILK if j % 3 else LEMON, 6, 4)

    elif i == 11:
        add(m, baseball, (5, -5, 0), 0.72)
        k((5, -5, 0), 19, 16, 4, GOLD)
        t = Model()
        t.lathe(
            [(-34, 1.7), (-31, 3), (-29, 1.5), (8, 2), (20, 6), (27, 13), (28, 13), (27, 12), (13, 3)],
            [RUBY, GOLD, GOLD, GOLD, GOLD, LEMON, GOLD, RUBY],
            14,
        )
        m.add(t, (-7, 5, 9), rot=(12, 0, -43))
        for x in (-19, -14, -9):
            r((x, x + 10, 10), (x - 4, x + 15, 10), 1.35, WOOD, 6)
    elif i == 12:
        add(m, baseball, (0, 4, 0), 1, remap={0xFFF5D8: 0x4295F2, 0xE52B40: NAVY})
        arc = [(23 * cos(j * 0.33), 4 + 23 * sin(j * 0.33), 0) for j in range(-5, 6)]
        wire(m, arc, 1.4, GOLD)
        m.lathe([(-29, 12), (-26, 10), (-24, 3), (-18, 2)], GOLD)
    elif i == 13:
        b((0, 0, 0), (35, 45, 15), GOLD, 6)
        for y in (-23, 23):
            b((0, y, 0), (40, 5, 4), PINE, 0.7)
            b((0, y, 2), (39, 1, 0.7), LIME)
        stamp(m, ink, (0, 0, 7.7), 31, 38, (17, 11, 47, 51))
        flower(m, 0, -3, 8, 10)
    elif i == 14:
        s((0, 1, 0), (17, 19, 16), TEAK)
        for a in BOTH:
            s((a * 15, 1, 0), (7, 8, 5), WOOD)
            s((a * 6, 5, 14), (1.7, 2, 1.5), DARK)
            _carve(
                m,
                [
                    (a * 11, -6, 8, 3),
                    (a * 17, -12, 16, 2.8),
                    (a * 23, -11, 18, 2),
                    (a * 27, -6, 20, 1.5),
                    (a * 25, 1, 22, 0.1),
                ],
                MILK,
            )
        _carve(m, [(0, 0, 12, 6), (0, -12, 16, 5), (-4, -19, 21, 4), (-10, -18, 25, 3)], TEAK)
        s((0, -3, 16), (18, 2, 11), NAVY)
        for x in (-7, 0, 7):
            s((x, 15, 9), (6, 5, 5), 0xAB6029, 8, 4)
    else:
        s((0, 0, 0), (20, 20, 20), JADE, 14, 8)
        for a in BOTH:
            m.poly([(17 * a, 0), (26 * a, 10), (29 * a, -9)], -3, 3, ROSE)
            add(m, trident, (8 * a, 0, 18), 0.31)
        crown(m, 17, 9)
        for y in (-12, -6, 0, 6, 12):
            for x in (-12, 0, 12):
                b((x, y, (400 - x * x - y * y) ** 0.5), (4, 4, 1.2), 0x3CB9B9, rot=(-y * 3, x * 3, 45))


def flower(m, x, y, z, size):
    for j in range(10):
        a = tau * j / 10
        m.ball(
            (x + 0.7 * size * cos(a), y + 0.7 * size * sin(a), z),
            (0.4 * size, 0.23 * size, 0.18 * size),
            LEMON if j % 2 else GOLD,
            6,
            4,
            rot=(0, 0, j * 36),
        )
    disk(m, x, y, z, 0.5 * size, TEAK, 0.52 * size)
    disk(m, x, y, z + 0.27 * size, 0.34 * size, WOOD, 0.09 * size)


def monitor(m, ink, i):
    c = NAVY if i == 16 else MINT
    m.box((0, 4, 0), (42, 32, 21), c, 3)
    m.box((0, 4, 10), (37, 25, 4), DARK, 1.6)
    for x in range(-12, 13, 4):
        m.box((x, 8, -10.5), (2, 12, 1), STEEL)
    if i == 16:
        stamp(m, ink, (0, 4, 12.2), 34, 23, (15, 17, 49, 42))
        for a in BOTH:
            m.rod((0, 18, 0), (a * 11, 29, 0), 1.1, STEEL, 6)
            m.ball((11 * a, 29, 0), (2, 2, 2), ICE, 7, 4)
            wire(m, [(18 * a, 3, 0), (25 * a, -3, 1), (26 * a, -12, 3)], 1.7, STEEL)
            m.ball((26 * a, -12, 3), (3, 4, 3), WHITE, 7, 4)
            m.box((9 * a, -17, 0), (4, 12, 4), STEEL)
            m.box((10 * a, -22, 2), (10, 8, 13), RED, 2)
            m.box((10 * a, -25, 3), (11, 3, 16), WHITE, 0.8)
    else:
        m.box((0, 4, 12), (36, 24, 1), 0x6098A1)
        for a in BOTH:
            m.ring((a * 9, 5, 14), 8, 6.6, 2, RED, 14)
            m.box((a * 9, 6, 13), (2, 5, 1), DARK)
            m.rod((a * 16, 7, 14), (a * 21, 8, -1), 1, RUBY)
        m.box((0, 6, 14), (5, 2, 2), RUBY)
        wire(m, [(-4, 0, 13), (0, -2, 13), (4, 0, 13)], 0.9, DARK)
        m.box((0, -15, 11), (48, 5, 27), MINT, 1)
        for y in range(3):
            for j in range(-4, 5):
                m.box((4.7 * j, -12, 9 + 5 * y), (4, 1.5, 4), PINE if j == 4 else MILK, 0.4)
        m.rod((-14, 21, 0), (13, 21, 0), 2.7, GOLD, 6)
        m.rod((13, 21, 0), (18, 21, 0), 2.7, BONE, 6, 0)


def study(m, i, ink):
    b, s, r = m.box, m.ball, m.rod
    if i == 16:
        monitor(m, ink, i)
    elif i == 17:
        deck(m, GOLD, WHITE, ORANGE)
        for y, c in [(9, SKY), (7, RED), (-5, BLUE)]:
            b((0, y, 5.6), (45, 1.6, 0.6), c)
    elif i == 18:
        b((0, 0, 0), (37, 43, 25), BLUE, 7)
        s((0, 11, 0), (18, 15, 12), BLUE)
        b((0, 4, 7), (35, 37, 17), SKY, 5)
        b((0, -10, 17), (32, 15, 9), BLUE, 2)
        b((0, -9, 19), (30, 12, 7), SKY, 1.5)
        stamp(m, ink, (0, 7, 15.7), 16, 12, (16, 21, 34, 35))
        for x in (-11, 11):
            wire(m, [(x, 18, -6), (x, 23, -20), (x, 9, -25), (x, -16, -20), (x, -19, -7)], 3.2, RUBY)
        for x, y, z in [(15, 0, 15), (9, -9, 23)]:
            b((x, y, z), (3, 6, 1.5), GOLD)
    elif i == 19:
        m.poly(
            [
                (-26, -3),
                (-21, 11),
                (-7, 20),
                (12, 22),
                (24, 16),
                (23, 7),
                (11, -1),
                (21, -9),
                (19, -16),
                (6, -22),
                (-12, -20),
                (-24, -13),
            ],
            -3,
            3,
            0xF2AA54,
        )
        for j, c in enumerate((RED, ROSE, GRAPE, SKY, LIME, JADE)):
            a = 1.32 + 0.7 * j
            disk(m, 18 * cos(a) - 3, 15 * sin(a), 4, 4, c, 2)
        r((1, -12, 6), (20, 16, 6), 2.8, GOLD, 6)
        r((1, -12, 6), (-2, -16, 6), 2.8, WOOD, 6, 0)
        r((20, 16, 6), (23, 20, 6), 3, ROSE, 8)
    elif i == 20:
        c = 0xF5735B
        s((0, -5, 0), (18, 19, 15), c)
        m.lathe([(8, 13), (13, 15), (13, 11), (10, 10)], [c, MILK, WOOD])
        for a in BOTH:
            s((a * 7, 3, 13), (7, 8, 3), MILK)
            disk(m, a * 7, 3, 16, 2.5, WOOD)
            s((a * 15, -5, 1), (5, 11, 8), 0xC83F39)
            r((a * 10, 4, 1), (a * 16, 16, 2), 4, c, 7, 0)
            s((a * 7, -22, 4), (4, 3, 4), GOLD, 7, 4)
        r((0, -1, 16), (0, -6, 16), 3, GOLD, 4, 0)
        for j, color in enumerate([GRAPE, LIME, GOLD, RED, BLUE, ORANGE]):
            x = j * 5 - 12
            p = (x, 24 + j % 3 * 2, j % 2 * 6 - 4)
            r((0.4 * x, 9, 0), p, 1.8, color, 6)
            r(p, (x * 1.12, p[1] + 4, p[2]), 1.8, BONE, 6, 0)
    elif i == 21:
        b((0, -21, 0), (23, 6, 21), WOOD, 1.2)
        b((0, -21, 0), (23.2, 3, 21.2), MILK)
        r((0, -20, 0), (0, 5, 0), 2.5, JADE)
        pen = Model()
        pen.lathe(
            [(-31, 0), (-27, 2), (-21, 7), (-1, 7), (0, 8), (19, 8), (20, 8.6), (23, 8.6), (24, 8), (30, 8), (31, 6)],
            [DARK, BONE, GOLD, ORANGE, JADE, ICE, JADE, MINT, ROSE, BLUSH],
            10,
        )
        m.add(pen, (0, 6, 6), rot=(0, 0, -36))
    elif i == 22:
        for y, w, c in [(-24, 36, STEEL), (-20, 32, ICE), (-16, 26, WHITE)]:
            b((0, y, 0), (w, 5, w), c, 0.8)
        r((0, -16, 0), (0, 26, 0), 12, WHITE, 14)
        for rad in (10, 7, 4):
            height = 26.3 - 0.023 * rad
            r((0, height - 0.3, 0), (0, height, 0), rad, STEEL, 12)
            r((0, height - 0.1, 0), (0, height + 0.04, 0), rad - 1, MILK, 12)
        r((0, 0, 0), (0, 6, 0), 12.5, RED, 14)
        for x in BOTH:
            s((6 * x, 4, 12), (6, 4, 3), RED, 8, 4)
            b((3 * x, -3, 13), (4, 12, 1), RED, rot=(0, 0, x * 20))
    elif i == 23:
        b((0, -17, 0), (20, 16, 20), ROSE, 1)
        b((0, -9, 0), (16, 1, 16), WOOD)
        for j in range(7):
            x = (j % 2 * 2 - 1) * (11 + j % 3 * 3) if j < 6 else 0
            p = (x, 7 + j * 3, (j % 3 - 1) * 7)
            r((0, -3 + j * 3, 0), p, 2, [LEAF, LIME, BLUE, RED][j % 4], 6)
            r(p, (x * 1.18, p[1] + 4, p[2]), 2, BONE, 6, 0)
        r((0, -12, 0), (0, 22, 0), 3, LIME, 6)
    elif i == 24:
        b((0, -15, 0), (48, 10, 30), ORANGE, 1.4)
        b((0, -10, 0), (43, 1, 26), WOOD)
        b((0, 3, -13), (48, 29, 5), TEAK, 1)
        stamp(m, ink, (0, 3, -10.3), 43, 24, (11, 11, 51, 33))
        m.ring((10, -7, 3), 6, 4.7, 3, STEEL)
        disk(m, 10, -7, 3, 4.7, ICE)
        r((6, -8, 3), (-9, -8, 3), 1.8, TEAK)
        for z in (-7, 9):
            r((-17, -8, z), (0, -8, z), 1.7, MILK, 7)
            for x in (-17, 0):
                s((x, -8, z), (3, 2.5, 3), BONE, 6, 4)
    elif i == 25:
        b((0, 6, -8), (36, 31, 16), LEAF, 3)
        b((0, 8, 0), (33, 24, 5), LIME, 2)
        stamp(m, ink, (0, 8, 2.65), 29, 20, (17, 13, 47, 33))
        b((0, -14, 3), (40, 10, 36), LIME, 2)
        for x in (-11, -4, 3):
            for z in (1, 8, 15):
                b((x, -8, z), (6, 4, 6), ORANGE, 0.7)
        r((13, -10, 11), (13, 1, 11), 1.7, DARK)
        s((13, 1, 11), (4, 4, 4), GRAPE)
    elif i == 26:
        b((0, -12, 0), (54, 31, 7), NAVY, 0.9)
        stamp(m, ink, (0, -12, 3.7), 51, 29, (11, 30, 52, 55))
        add(m, clapper, (0, 2, 0))
    elif i == 27:
        for a in BOTH:
            b((a * 20, 0, 0), (12, 36, 16), RED if a < 0 else BONE, 1)
            crop = (5, 20, 18, 49) if a < 0 else (43, 20, 56, 49)
            stamp(m, ink, (a * 20, 0, 8.1), 11, 34, crop)
        for j in range(-4, 5):
            b((3 * j, 0, 0), (3.5, 41 - 2 * abs(j), 22 - j % 2 * 6), ICE if j % 2 else WHITE, 0.7, (0, 0, -j * 3))
    elif i == 28:
        m.poly([(-28, -6), (28, -6), (15, -21), (-15, -21)], -9, 9, ICE)
        for a in BOTH:
            m.poly([(a * 26, -7), (a * 15, -21), (0, -11)], -10, 10, WHITE)
            m.poly([(a * 1, 15), (a * 13, -9), (a, -9)], -2, 2, WHITE)
            for y in (-6, 0, 6):
                b((a * (15 - y) / 4, y, 2), ((15 - y) * 0.42, 0.8, 0.5), SKY)
        r((0, -12, 0), (0, 24, 0), 0.9, WOOD)
        m.poly([(1, 23), (1, 16), (12, 18)], -1, 1, RED)
        wire(m, [(7, -20, 9), (17, -23, 10), (25, -21, 10), (27, -16, 10), (23, -16, 10)], 2, SKY)
    elif i == 29:
        b((0, -15, 0), (21, 19, 20), WHITE, 1)
        m.poly([(-11, -6), (0, 2), (11, -6)], -10, 10, ORANGE)
        stamp(m, ink, (0, -15, 10.2), 20, 17, (13, 40, 34, 56))
        add(m, sprout, (0, 6, 0), 0.52)
        r((0, -3, 0), (0, 17, 0), 1.5, PINE)
        flower(m, 0, 16, 1, 12)
    elif i == 30:
        s((2, 0, 0), (21, 16, 13), BLUE)
        s((0, 1, 0), (9, 16, 14), RED)
        s((-15, 1, 0), (13, 14, 12), SKY)
        _carve(m, [(-21, 2, 1, 7), (-24, -8, 1, 5), (-27, -12, 1, 3), (-32, -9, 1, 2)], SKY)
        for a in BOTH:
            s((-9, 3, 10 * a), (7, 10, 4), BLUE)
            s((-20, 4, 10 * a), (1.4, 2, 1.3), DARK)
            _carve(m, [(-19, -4, a * 6, 2), (-23, -10, a * 10, 2), (-27, -10, a * 11, 1), (-28, -6, a * 10, 0.1)], MILK)
            for x in (-8, 14):
                r((x, 0, 7 * a), (x, -21, 7 * a), 5, BLUE, 8, 4)
    else:
        add(m, trident, (5, 5, 0), 0.97, -42)
        r((-26, -28, 0), (6, 6, 0), 2.8, JADE, 6)
        for a in BOTH:
            r((-10, -11, 0), (-9 + 9 * a, -10 - 9 * a, 0), 1.7, MINT, 7, 0.3)


def keyhole(m, x, y, z, c=DARK):
    disk(m, x, y, z, 3, c, 1.3)
    m.poly([(x - 1, y), (x + 1, y), (x + 2.6, y - 6), (x - 2.6, y - 6)], z - 0.5, z + 0.6, c)


def secrets(m, i, ink):
    b, s, r, k = m.box, m.ball, m.rod, m.ring
    if i == 32:
        monitor(m, ink, i)
    elif i == 33:
        book(m, 0xEB9939, TEAK)
        b((0, 0, 8), (36, 45, 2), 0xFFC56C, 1)
        heart(m, 0, 2, 10, 19, ROSE, 4)
        b((19, 2, 9), (11, 8, 5), RUBY, 1.5)
        heart(m, 17, 2, 12, 6, BLUSH, 1.2)
        b((-9, -26, 0), (6, 11, 1), RED)
    elif i == 34:
        s((0, 5, 0), (16, 20, 4), GRAPE, 16, 8)
        s((0, 5, 2), (15, 18, 4), LILAC, 16, 8)
        s((0, 5, 4), (12, 15, 4), ICE, 16, 8)
        r((0, -12, 0), (0, -29, 0), 2.7, LILAC, 8)
        for a in BOTH:
            wire(m, [(a * 9, 6, 7), (a * 6, 8, 8), (a * 4, 6, 8)], 0.72, NAVY)
        wire(m, [(-4, 2, 8), (0, 0, 8), (4, 2, 8)], 0.75, NAVY)
        s((0, -14, 3), (4, 4, 3), RED, 8, 4)
        s((0, -26, 0), (4, 5, 4), LILAC, 7, 4)
        k((0, 24, 0), 4, 2, 3, LILAC, 10)
    elif i == 35:
        # Heart-shaped decanter with two swept handles.
        heart(m, 0, -5, 0, 35, GRAPE, 15)
        for a in BOTH:
            heart(m, 0, -5, 8 * a, 30, LILAC, 3)
            wire(m, [(a * 12, 5, 0), (a * 21, 10, 0), (a * 25, 5, 0), (a * 23, -4, 0), (a * 8, -15, 0)], 2, LILAC)
        m.lathe([(-23, 10), (-21, 10), (-17, 3)], GRAPE)
        m.lathe(
            [(1, 4), (10, 5), (13, 8), (16, 8), (16, 5), (20, 5), (22, 7)], [LILAC, GRAPE, LILAC, GRAPE, TEAK, BONE]
        )
        heart(m, 0, 21, 0, 12, BONE, 8)
        keyhole(m, 0, -3, 10, GOLD)
    elif i == 36:
        b((0, -7, 0), (39, 27, 26), ROSE, 5)
        heart(m, 0, -6, 13, 34, BLUSH, 3)
        disk(m, 0, -7, 15, 10, GOLD, 2)
        for j in range(10):
            disk(m, 7.4 * cos(tau * j / 10), -7 + 7.4 * sin(tau * j / 10), 16.2, 1.45, WOOD)
        keyhole(m, 0, -5, 16.2)
        wire(m, [(-20, 9, 0), (-15, 14, 0), (-8, 16, 0), (8, 16, 0), (15, 14, 0), (20, 9, 0)], 3.6, ROSE)
        for a in BOTH:
            b((a * 12, 9, 0), (6, 10, 8), RUBY, 2)
            s((a * 17, 9, 0), (7, 6, 7), ROSE)
        wire(
            m,
            [(-20, 9, 0)] + [(-24 + 2 * cos(j * 2), 6 - j * 1.7, 2 * sin(j * 2)) for j in range(13)] + [(-15, -14, 0)],
            1.2,
            RUBY,
        )
    elif i == 37:
        book(m, 0x81929C, 0x51606A, STEEL)
        stamp(m, ink, (0, 0, 8.3), 36, 44, (15, 10, 50, 53))
        for a in BOTH:
            b((-21, a * 14, 0), (6, 7, 17.6), GOLD, 1)
        b((20, 0, 1), (8, 8, 21), GOLD, 1.3)
        disk(m, 19, 0, 12, 2.2, WOOD)
    elif i == 38:
        m.lathe(
            [(-25, 13), (-18, 16), (-17, 18), (-13, 18), (-13, 15), (-14, 15)], [GRAPE, DARK, LILAC, GRAPE, PINE], 12
        )
        for a in BOTH:
            _carve(m, [(0, -12, 0, 4), (a, 0, 0, 3), (a * 11, 2, 0, 2), (a * 16, 10, a * 3, 1)], WOOD, 7)
            heart(m, 17 * a, 10, 3 * a, 13, ROSE, 7)
            r((0, -7, 0), (a * 10, -14, 5), 2.7, WOOD, 7, 0.8)
        r((0, -14, 0), (0, 16, 0), 4, TEAK, 8, 2)
        heart(m, 0, 18, 0, 23, ROSE, 10)
        heart(m, 0, 18, 5, 19, BLUSH, 2)
        keyhole(m, 0, -4, 4.2)
    elif i == 39:
        for a in BOTH:
            half = Model()
            half.box((14 * a, 0, -2), (29, 38, 8), WOOD, 1.3)
            half.box((14 * a, 0, 1), (27, 36, 6), BONE, 1)
            crop = (6, 16, 32, 50) if a < 0 else (32, 16, 57, 50)
            stamp(half, ink, (14 * a, 0, 4.2), 27, 35, crop)
            m.add(half, rot=(0, -5 * a, 0))
        b((0, 0, -1), (4, 36, 8), TEAK, 1)
        b((26, 0, 5), (11, 6, 8), WOOD, 1.4)
        disk(m, 24, 0, 9.4, 1.8, GOLD)
    elif i == 40:
        b((0, -10, 0), (34, 28, 10), RUBY, 2)
        for j in range(8):
            b((-12 + 3.45 * j, -20, 5), (2.8, 6, 1), GOLD)
        heart(m, 0, 6, 1, 46, ROSE, 15)
        heart(m, 0, 6, 8, 41, BLUSH, 3)
        b((0, 5, 10), (19, 6, 4), RUBY, 1)
        b((0, 5, 10.2), (6, 19, 4), RUBY, 1)
        disk(m, 0, 5, 12, 2, DARK)
    elif i == 41:
        b((-2, -5, 0), (34, 24, 21), RUBY, 2)
        b((-2, -5, 10.5), (30, 20, 2), WOOD, 0.8)
        for a in BOTH:
            disk(m, -2 + a * 11, 15, 0, 11, GOLD, 10)
            for z in BOTH:
                heart(m, -2 + a * 11, 15, 5 * z, 14, RUBY, 2)
        r((14, -5, 0), (27, -5, 0), 3, RUBY, 12, 11)
        r((27, -5, 0), (28, -5, 0), 10, DARK)
        r((-18, -5, 0), (-25, -5, 0), 2, WOOD, 10, 6)
        b((9, -5, 12), (10, 10, 3), GOLD, 1)
        keyhole(m, 9, -4, 14)
    elif i == 42:
        b((0, -14, 0), (34, 14, 28), LILAC, 2)
        b((0, -7, 0), (30, 1, 23), GRAPE)
        b((0, 8, -16), (34, 33, 7), LILAC, 1.6, (-10, 0, 0))
        b((0, 8, -12), (29, 27, 2), GRAPE, 1, (-10, 0, 0))
        r((0, -8, 0), (0, -4, 0), 7, GOLD)
        r((0, -4, 0), (0, 14, 0), 1.2, GOLD)
        k((1, 2, 0), 5, 3.5, 2, GOLD, 14)
        k((0, 10, 0), 4, 2.3, 1.8, GOLD, 10)
        r((16, -13, 0), (25, -13, 0), 1.3, GOLD)
        for a in BOTH:
            k((24, -13 + 3 * a, 0), 3.7, 2, 2, GOLD, 10)
    elif i == 43:
        m.lathe(
            [(-24, 11), (-21, 15), (5, 15), (12, 7), (16, 6), (17, 8), (20, 8), (20, 5), (25, 5), (26, 4)],
            [JADE, MINT, MINT, JADE, JADE, MINT, JADE, TEAK, BONE],
            14,
        )
        t = Model()
        t.lathe([(-12, 4), (-1, 4), (2, 4.6), (3, 4), (12, 4)], [MILK, ROSE, RED, MILK], 10)
        m.add(t, (0, -5, 14), rot=(0, 0, -23))
        for x in (-9, -4, 3, 8):
            s((x, -17, 12), (4, 3, 4), WHITE, 7, 4)
    elif i == 44:
        t = Model()
        t.box((0, 0, 0), (22, 45, 4), GOLD, 1.5)
        t.box((0, 0, 2), (19, 41, 1), SKY)
        t.rod((-3, -19, 3), (0, 10, 3), 1.4, PINE)
        for a in BOTH:
            t.ball((4 * a, -8, 3), (3, 8, 1), LEAF, 8, 4, (0, 0, -30 * a))
        for j in range(5):
            t.ball((5 * cos(j * tau / 5), 10 + 5 * sin(j * tau / 5), 3), (4, 4, 2), GRAPE, 7, 4)
        disk(t, 0, 10, 5, 2, GOLD)
        m.add(t, rot=(0, 0, -18))
        wire(m, [(4, 20, 0), (10, 25, 0), (19, 22, 0), (23, 12, 0), (23, 3, 0)], 0.9, RUBY)
        r((23, 4, 0), (23, -9, 0), 2, RED, 6, 5)
    elif i == 45:
        b((0, -7, 0), (37, 30, 21), JADE, 6)
        heart(m, 0, -4, 10, 34, ICE, 3)
        keyhole(m, 0, -5, 12, DARK)
        k((0, 10, 0), 15, 11, 6, MINT)
        for j in range(-4, 5):
            s((4 * j, 5, 0), (5, 5 - j % 2, 12), TEAK if j % 2 else WOOD, 7, 4)
        for a in BOTH:
            _carve(m, [(11 * a, -14, 10, 3), (10 * a, -21, 14, 2.4), (7 * a, -26, 15, 0.3)], MILK)
    elif i == 46:
        s((0, -11, 0), (23, 7, 18), GRAPE)
        s((0, -8, 0), (21, 5, 16), BLUSH)
        for j in range(-3, 4):
            s((j * 4, 6, -12), (6, 16, 4), LILAC if j % 2 else GRAPE, 8, 6, (-14, 0, -j * 12))
            r((0, -15, 12), (j * 6, -8, 11), 1.1, LILAC, 6)
        heart(m, 0, 1, 6, 20, ICE, 9)
        add(m, lock, (0, 17, -7), 0.24)
    else:
        b((0, -6, 0), (36, 29, 31), ORANGE, 3)
        b((0, -6, 15), (33, 25, 6), MILK, 1)
        stamp(m, ink, (0, -6, 18.2), 22, 16, (11, 35, 35, 50))
        disk(m, 2, 8, -3, 20, MILK, 4, 20)
        for j in range(12):
            a = j * tau / 12
            b((2 + 15 * cos(a), 8 + 15 * sin(a), -3), (5, 5, 5), [SKY, ROSE, GOLD][j % 3], 0.4, (0, 0, 30 * j))


def garden(m):
    # Lo-Fi Garden. A split tape housing becomes a planter. Copper roots
    # reach from the moss into the hubs, with smaller roots on the back.
    m.box((0, -13, 0), (53, 32, 3), DARK, 0.5)
    for a in BOTH:
        m.box((0, -13, 4.5 * a), (54, 33, 7), 0x0FB0A1, 1.3)
        m.box((0, -25, 8 * a), (32, 8, 1), 0x19BCAE, 0.4)
        m.box((0, -11, 9.8 * a), (9, 5, 0.5), 0x41584D)
        m.box((0, -11, 10.2 * a), (4, 4, 0.4), 0x97C8BB)
        for x in (-24, 24):
            disk(m, x, -26, 8 * a, 1.4, 0x0D534A, 1, 6)
            m.box((x, 3.6, 0), (5, 2, 15), JADE, 0.45)
    for x in (-10, 0, 10):
        m.box((x, -29.4, 0), (5, 1, 6), DARK)
    for x in range(-18, 19, 6):
        m.ball((x, 4.2, (x % 12) - 3), (4, 1.8, 3), 0x326A21, 7, 4)
    # Keep the faceplates outside the thick inner vessel.
    for a in BOTH:
        m.box((0, -11, 8 * a), (44, 16, 1.6), 0x11635B, 0.8)
        m.box((0, -11, 9 * a), (33, 9, 1.6), DARK, 0.7)
        for x in (-11, 11):
            drive(m, x, -11, 9.5 * a, 4, MINT, a)
        for x in (-9, 0, 9):
            m.box((x, -25, 8.7 * a), (4, 2, 1), DARK)
        m.box((0, 3, 8 * a), (54, 3, 2), MINT, 0.5)
    m.box((0, 3, 0), (52, 2, 15), 0x513B28)
    add(
        m,
        canopy,
        (1, 15, 0),
        0.79,
        remap={
            0x39B761: 0x467919,
            0x43C363: 0x76AC27,
            0x36AB59: 0x60951F,
            0x3CC56A: 0x4E932C,
            0x165B58: 0x1C401B,
            0x177065: 0x285417,
            0x86D958: 0x9BDE32,
            0x40BB59: 0x407A18,
            0x6C4047: 0x794329,
        },
    )
    # Low spreading pads on the left, a higher crown and a smaller right branch.
    for x, y, z, r in [
        (-14, 21, 3, 9),
        (-7, 24, 0, 10),
        (4, 26, 2, 11),
        (13, 27, 0, 10),
        (6, 31, 2, 11),
        (20, 19, 4, 6),
    ]:
        m.ball((x, y, z), (r, 3.5, 0.72 * r), 0x32601A, 8, 4)
        for j in range(3):
            m.ball(
                (x + 0.5 * r * (j - 1), y + 1.4 + (j % 2), z + 0.21 * r),
                (0.53 * r, 2.6, 0.43 * r),
                0x649F22 if j != 1 else 0x88BD28,
                7,
                4,
            )
    for x in (-23, 23):
        m.box((x, -11, 8.2), (1, 15, 1), MINT, 0.35)
        m.box((x, 0, 8.2), (3, 1, 1), DARK)
    for x in (-12, 12):
        m.box((x, -20, 9), (17, 1, 1), MINT, 0.3)
    for direction in (-1, 1):
        _carve(
            m,
            [
                (1, 5, 5, 1.6),
                (direction * 10, 2, 9, 1.5),
                (direction * 15, -1, 10, 1.2),
                (direction * 19, -6, 10, 1.1),
                (direction * 19, -10, 10, 0.9),
                (direction * 16, -13, 11, 0.18),
            ],
            0x7E4C2B,
            6,
            streak=0xDCA266,
        )
        _carve(
            m,
            [
                (direction * 13, 0, 10, 1),
                (direction * 9, -4, 11, 0.89),
                (direction * 8, -9, 11, 0.65),
                (direction * 10, -14, 11, 0.15),
            ],
            0xAF7142,
            6,
        )
    for x, z, y in [(-16, 1, -9), (-5, 1, -24), (12, 1, -12), (16, -1, -7), (-11, -1, -15)]:
        _carve(
            m,
            [
                (3, 7, 0, 2),
                (x * 0.35, 4, 6 * z, 1.8),
                (x * 0.75, 1, 9 * z, 1.3),
                (x, -4, 10 * z, 1.05),
                (x + 2, y * 0.8, 11 * z, 0.78),
                (x - 1, y, 11 * z, 0.32),
            ],
            0x834B31,
            6,
            streak=0xDB9958,
        )


def tapes(m, i, ink):
    b, s, r, k = m.box, m.ball, m.rod, m.ring
    if i == 48:
        b((0, 0, 0), (44, 34, 33), TEAK, 6)
        s((0, 11, 0), (23, 12, 17), 0xEFA648)
        for x in range(-10, 12, 7):
            b((x, 21, 0), (3, 2, 17), BONE, 1, (0, -25, 0))
        for a in BOTH:
            b((0, -2, 16 * a), (42, 30, 4), 0xFFCC73, 2)
            for x in (-9, 9):
                drive(m, x, 0, 18 * a, 6, 0xDA8838, a)
            b((0, -13, 18 * a), (26, 4, 1), 0xDB913C)
    elif i == 49:
        deck(m, GRAPE, LIME, WOOD)
        stamp(m, ink, (0, 0, 7.2), 52, 32, (8, 9, 57, 43))
        s((-20, 2, 8), (10, 12, 2), BONE, 10, 5)
        for j, c in enumerate((RED, ORANGE, LIME, SKY, GRAPE)):
            disk(m, -18 - 8 * sin(0.8 * j), 2 + 9 * cos(0.8 * j), 10, 2, c)
        pts = [(-10, -15, 0), (-18, -23, 2), (-12, -28, 3), (2, -24, 2), (13, -27, 1), (23, -19, 2)]
        for j, c in enumerate((WOOD, RED, GOLD, LEAF, BLUE)):
            r(pts[j], pts[j + 1], 1, c, 6)
    elif i == 50:
        book(m, RED, RUBY)
        b((0, 1, 8), (19, 37, 4), DARK, 1)
        b((0, 1, 10), (14, 34, 2), STEEL, 1)
        for y in (-9, 11):
            drive(m, 0, y, 11, 5, MILK)
        wire(m, [(-9, -25, 0), (-3, -31, 1), (9, -26, 2), (18, -30, 1), (24, -27, 1)], 0.7, STEEL)
    elif i == 51:
        m.lathe(
            [
                (-25, 11),
                (-22, 12),
                (-19, 10),
                (-6, 16),
                (5, 18),
                (12, 11),
                (18, 8),
                (22, 9),
                (23, 12),
                (25, 12),
                (25, 8),
                (18, 7),
            ],
            [BLUE, WHITE, NAVY, WHITE, ICE, WHITE, BLUE, NAVY, WHITE, SKY, NAVY],
        )
        for a in BOTH:
            k((16 * a, 17, 0), 7, 4, 6, NAVY, 14)
            wire(m, [(16 * a, 17, 0), (22 * a, 16, 0), (24 * a, 5, 0), (20 * a, -8, 0), (22 * a, -18, 0)], 0.9, NAVY)
            drive(m, 6 * a, 1, 16, 4.4, BLUE)
        wire(m, [(-8, -7, 15), (3, -4, 18), (10, 5, 14)], 1, BLUE)
    elif i == 52:
        b((0, -22, 0), (29, 8, 19), STEEL, 1)
        b((0, -25, 0), (32, 2, 22), DARK)
        b((0, -21, 10), (13, 4, 1), GOLD)
        s((0, -10, 0), (16, 9, 10), TEAK)
        r((0, -8, 0), (0, 7, 0), 6, WOOD)
        t = Model()
        deck(t, 0xBD7447, MILK, TEAK, BONE)
        m.add(t, (0, 12, 0))
        phones(m, 27, 12, 36, 0, STEEL)
    elif i == 53:
        garden(m)
    elif i == 54:
        t = Model()
        t.box((0, 0, 0), (53, 44, 22), 0xE28614, 7)
        for x, y in [(-20, -9), (-18, 14), (17, 17), (18, -13)]:
            t.ball((x, y, 1), (10, 9, 11), 0xF59513, 7, 4)
        t.box((0, 0, 10), (44, 28, 5), TEAK, 2)
        stamp(t, ink, (0, 0, 12.6), 42, 25, (13, 17, 52, 43))
        for x in (-10, 10):
            drive(t, x, 1, 13, 4.3, BONE)
            t.rod((x, -8, 14), (x, -21, 14), 3, MILK, 6, 0.25)
        m.add(t, rot=(0, 0, 10))
    elif i == 55:
        b((0, 0, 0), (56, 28, 12), GRAPE, 3)
        for a in BOTH:
            b((a * 21, -7, 0), (15, 19, 13), GRAPE, 3)
        b((0, 2, 6), (15, 7, 2), DARK)
        for x in (-4, 4):
            drive(m, x, 2, 7, 2.4, LIME)
            b((x, -10, 6), (6, 3, 2), LIME)
        b((-17, 2, 7), (12, 5, 4), ORANGE)
        b((-17, 2, 7), (5, 12, 4.3), ORANGE)
        drive(m, 16, 3, 7, 7, STEEL)
        for x in (13, 21):
            disk(m, x, -8, 7, 2.7, LIME, 3)
    elif i == 56:
        deck(m, STEEL, MILK, TEAK)
        b((0, 2, -7), (58, 43, 4), TEAK, 0.7)
        for a in BOTH:
            b((a * 27, 3, 1), (4, 45, 17), BONE, 0.8)
            b((0, 23 * a, 1), (58, 4, 17), BONE, 0.8)
        b((0, 17, 9), (55, 15, 4), 0xE5963D, 1)
        disk(m, 0, 11, 12, 8, RUBY, 3)
        disk(m, 0, 11, 14, 6, RED, 2)
        k((0, 11, 15), 5, 4, 1, RUBY)
    elif i == 57:
        b((0, -12, 0), (56, 28, 12), DARK, 1)
        add(m, clapper, (0, 0, 0))
        for x in (-14, 14):
            drive(m, x, -11, 6, 7, STEEL)
        b((0, -11, 7), (21, 15, 1), WHITE)
        b((0, -6, 8), (20, 3, 1), RED)
        for y in (-11, -15):
            b((0, y, 8), (15, 1, 0.5), STEEL)
    elif i == 58:
        t = Model()
        deck(t, BLUE, ICE, NAVY, SKY)
        add(m, lambda p: p.add(t), (-9, 4, 0), 0.73)
        for a, c in enumerate((BLUE, SKY, ICE)):
            z = a * 4 - 3
            _carve(
                m, [(6, -13, z, 3), (19, -8, z, 6), (23, 4, z, 7), (17, 15, z, 6), (7, 17, z, 4), (1, 12, z, 0.8)], c, 8
            )
        heart(m, 14, -18, 3, 17, ICE, 6)
        wire(m, [(-15, -7, 0), (-27, -17, 0), (-23, -24, 2), (-8, -21, 3), (1, -25, 3), (13, -19, 3)], 0.9, JADE)
    elif i == 59:
        deck(m, RED, MILK, RED, GOLD)
        for a in BOTH:
            r((a * 15, 15, 0), (a * 15, 30, 0), 1, WOOD)
            b((a * 15 + 5, 27, 0), (11, 6, 1), WHITE)
            for j, c in enumerate((RED, BLUE)):
                b((a * 15 + 5, 29 - j * 4, 0), (11, 2, 1.2), c)
        b((0, 19, 0), (17, 4, 6), DARK, 1)
        r((27, 0, 0), (32, 10, 0), 1, STEEL)
        s((32, 10, 0), (3, 3, 3), STEEL, 8, 4)
    elif i == 60:
        deck(m, GOLD, LEMON, TEAK, BONE)
        flower(m, 10, 2, 9, 9)
        disk(m, -10, 2, 8, 7, WOOD, 2)
        k((-10, 2, 9), 4, 3, 2, GOLD, 10)
        add(m, sprout, (0, 21, 0), 0.63)
    elif i == 61:
        b((0, 0, 0), (55, 42, 29), SKY, 5)
        b((0, 1, 14), (49, 33, 4), ICE, 1)
        stamp(m, ink, (0, 1, 16.2), 45, 29, (10, 18, 55, 47))
        for a in BOTH:
            drive(m, 10 * a, 1, 16.3, 4.6, BONE)
        for x in (-22, -7, 16, 22):
            r((x, 18, 15), (x + 1, -8 + x % 7, 18), 3, MINT, 5, 0)
            r((x, -17, 10), (x, -23 - x % 9, 11), 3, ICE, 5, 0)
    elif i == 62:
        shell = Model()
        shell.lathe(
            [(-19, 11), (-12, 16), (0, 17), (7, 15), (8, 14), (14, 13), (15, 11), (21, 9), (21, 7), (28, 4), (32, 0)],
            [0xEE7C56, 0xFFA674, MILK, ORANGE, BONE, TEAK, MILK, ORANGE, BONE, WHITE],
            12,
        )
        t = Model()
        deck(t, NAVY, BLUSH, DARK)
        add(shell, lambda p: p.add(t), (0, -4, 16), 0.51)
        m.add(shell, (-5, -2, 0), rot=(0, 0, 41))
        add(m, trident, (24, 0, 0), 0.8)
    else:
        deck(m, NAVY, ICE, ORANGE)
        b((0, -14, -3), (36, 20, 18), STEEL, 2)
        for a in BOTH:
            wire(m, [(24 * a, 4, 0), (32 * a, -3, 1), (34 * a, -16, 3)], 2.5, JADE)
            k((34 * a, -19, 3), 4.4, 2.4, 4, ORANGE, 9)
            r((11 * a, -19, 0), (11 * a, -29, 2), 3, MINT, 8)
            b((11 * a, -30, 4), (11, 6, 14), ORANGE, 1.5)
            for y in (-22, -26):
                b((11 * a, y, 2), (9, 3, 9), NAVY, 0.7)


def build(m, i, ink):
    if not 0 <= i < 64:
        raise IndexError(i)
    (sports, study, secrets, tapes)[i // 16](m, i, ink)
