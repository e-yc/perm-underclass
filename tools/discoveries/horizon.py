"""The last twelve pairings. Model space is Y up, Z toward the viewer."""

from math import sin, cos, tau
from mesh import Model
from figures import _carve as carve

GOLD, SUN, AMBER = 0xFFB323, 0xFFEB72, 0xA35114
TEAL, SEA, MINT = 0x007F84, 0x11C6BC, 0x7BFFE6
ICE, SNOW, DARK = 0x77DDFF, 0xEDFFFF, 0x111936
BLUE, SKY = 0x1957BC, 0x29A0EC
IVORY, LEAF = 0xFFEFBE, 0x87DB29


def fit(m, creator, center, size, rot=(0, 0, 0)):
    piece = Model()
    creator(piece)
    for j, a in enumerate(zip(*piece.points)):
        c = (min(a) + max(a)) / 2
        scale = size[j] / (max(a) - min(a))
        for p in piece.points:
            p[j] = (p[j] - c) * scale
    m.add(piece, center, rot)


def fork(m, x, y, z, k, angle=0, color=GOLD):
    p = Model()
    p.rod((0, -14 * k, 0), (0, 6 * k, 0), 1.1 * k, color, 8)
    p.path([(a * k, b * k, 0) for a, b in [(-6, 5), (-6, 0), (-4, -2), (4, -2), (6, 0), (6, 5)]], k, color, 6)
    for a in (-6, 0, 6):
        p.rod((a * k, 4 * k, 0), (a * k, (10 if a == 0 else 8) * k, 0), 1.95 * k, SUN, 5, 0)
    m.add(p, (x, y, z), (0, 0, angle))


def sprout(m, x, y, z, k):
    m.rod((x, y, z), (x, y + 8 * k, z), 1.2 * k, 0x4B9520, 7, 0.82 * k)
    for s in (-1, 1):
        carve(
            m,
            [
                (x + s * a * k, y + b * k, z + c * k, d * k)
                for a, b, c, d in [(0, 6, 0, 0.55), (5, 11, 0, 3), (10, 14, 1, 3.2), (16, 18, 2, 0.1)]
            ],
            LEAF,
            5,
            streak=0xD3F659,
        )
        m.rod((x, y + 6 * k, z + k), (x + 13 * s * k, y + 16 * k, z + 4 * k), 0.74 * k, 0x3C9320, 6, 0.1)


def mammoth(m, coat, fur, shadow, tusk, king=False):
    m.ball((-3, 1, -4), (14, 13, 13), coat, 12, 7)
    for s in (-1, 1):
        for t in (-1, 1):
            x, z = s * 8 - 3, t * 7 - 4
            m.rod((x, -16, z), (x, -3, z), 3.7, shadow if t < 0 else coat, 8, 4.8)
            for dx in (-1.7, 0, 1.7):
                m.ball((x + dx, -15, z + 3), (0.85, 1, 1), tusk, 5, 3)
        m.ball((10 * s + 3, 8, 6), (5.6, 8, 3.5), shadow, 9, 5)
        m.ball((10 * s + 3, 8, 8), (4, 6, 2), fur, 8, 4)
    m.ball((3, 8, 8), (10, 10, 9), coat, 12, 7)
    for j in range(6):
        m.rod((-4 + 3 * j, 15, 12), (-5 + 3 * j, 11 + j % 3, 17), 2.5, fur, 6, 0.2)
    for s in (-1, 1):
        m.ball((3 + 5 * s, 8, 15), (1.4, 1.6, 1.3), DARK, 8, 4)
        m.ball((3 + 5 * s, 8.6, 16.1), (0.5,) * 3, SNOW, 5, 3)
        carve(
            m,
            [
                (3 + u * s, v, w, r)
                for u, v, w, r in [(5, 4, 13, 2.4), (9, 0, 18, 2), (14, 1, 21, 1.5), (16, 6, 22, 1.2 if king else 0.15)]
            ],
            tusk,
            8,
        )
        if king:
            fork(m, 3 + s * 17, 9, 22, 0.53, -s * 9)
    carve(
        m,
        [(3, 7, 15, 4), (3, 1, 18, 3.5), (3, -7, 19, 2.6), (6, -10, 21, 2.3), (10, -10, 21, 1.8), (12, -7, 22, 1.5)],
        coat,
        9,
        streak=fur,
    )
    if king:
        m.rod((3, 16, 8), (3, 19, 8), 5.5, 0xF05565, 9, 6.5)
        for j in range(7):
            a = j * tau / 7
            m.rod(
                (3 + 5 * sin(a), 18, 8 + 5 * cos(a)),
                (3 + 8 * sin(a), 24 - j % 2 * 2, 8 + 8 * cos(a)),
                2,
                0xFF8A90,
                5,
                0.1,
            )
        m.ball((3, 19, 14), (1.6,) * 3, MINT, 7, 4)


def whitecaps(m):
    m.ball((0, 0, 0), (19, 17, 16), BLUE, 12, 8)
    m.ball((4, 6, 9), (13, 14, 11), SKY, 12, 7)
    m.ball((-6, 8, 13), (6, 10, 4), BLUE, 9, 6)
    m.ball((3, 9, 19), (1.7, 2, 1.3), DARK, 8, 4)
    m.ball((3.5, 9.4, 20.3), (0.6,) * 3, SNOW, 6, 4)
    carve(m, [(-3, 4, 16, 1), (-9, 9, 17, 2), (-9, 15, 15, 2), (-4, 16, 16, 2), (0, 12, 17, 0.8)], SKY, 8, streak=ICE)
    carve(m, [(8, 12, 16, 1), (3, 12, 19, 1.3), (1, 10, 20, 0.3)], ICE)
    for j in range(4):
        m.ball((10 + j * 0.18, 6 - 3 * j, 15), (4.1 - 0.28 * j, 1.8, 4.2 - 0.28 * j), SKY if j % 2 else 0x41B8FA, 8, 4)
    for j in range(5):
        carve(
            m,
            [
                (-6, 16, 4 - j * 2, 2),
                (-14, 11, 6 - j * 2, 3),
                (-18, 2, 8 - j * 2, 3),
                (-18, -5, 8 - j * 2, 2),
                (-11, -13, 6 - j * 2, 0.4),
            ],
            BLUE if j % 2 else SKY,
            7,
            streak=ICE,
        )
    for j in range(8):
        m.ball((j * 3 - 12, 17 - (j - 4) ** 2 * 0.3, 14), (2.9, 3.5, 3.2), SNOW if j % 3 else ICE, 7, 4)
    carve(
        m,
        [(10, 7, 14, 5), (10, -2, 15, 4), (13, -10, 16, 3), (20, -12, 17, 2), (24, -8, 16, 1.3), (23, -4, 15, 0.1)],
        SKY,
        9,
        streak=ICE,
    )
    carve(m, [(4, 2, 17, 2.6), (4, -5, 20, 2.2), (9, -8, 22, 1.7), (15, 2, 23, 0.1)], SNOW, 8)
    for i in range(5):
        x, y, z = -16 + i * 7, -9 + abs(i - 2) ** 2 * 1.6, 16 - abs(i - 2) * 3
        carve(
            m,
            [
                (x + cos(t) * r, y + sin(t) * r, z + t * 0.3, r * 0.4 + 0.5)
                for j in range(11)
                for t, r in [(j * 0.63 - 1.3, 7 - 0.61 * j)]
            ],
            BLUE if i % 2 else SKY,
            7,
            streak=ICE,
        )
    for j in range(12):
        m.ball(
            (-11 + j * 2, 19 - (j - 7) ** 2 * 0.14, 9 + j % 3 * 3),
            (3.8, 3 + j % 3, 4.5),
            ICE if j % 3 == 0 else SNOW,
            7,
            4,
        )


def breaker(m):
    # Parallel curved tubes form a crest that rolls forward over the keys.
    for j in range(10):
        z = j * 2.55
        c = (BLUE, 0x1F61C4, 0x136BC4, 0x1378D3, 0x2075D4)[j % 5]
        dy = -abs(j - 5) * 1.3
        carve(
            m,
            [
                (-12, -9, z, 3.2),
                (5, -8, z, 4),
                (13 + 2 * sin(j), 1, z, 5),
                (10 + 1.5 * sin(j), 14 + dy, z, 4.6),
                (3, 22 + dy, z, 4),
                (-5, 25 + dy, z, 3.5),
                (-12, 23 + dy, z, 2.3),
                (-16, 18 + dy, z, 0.5),
            ],
            c,
            7,
            streak=ICE,
        )
        m.ball((-11 + j % 2 * 4, 24 + dy, z), (4.7, 3.1 + j % 3, 3.4), ICE if j % 3 == 0 else SNOW, 7, 4)
        if j % 2:
            m.ball((-16, 19 + dy, z), (2.8, 4, 2.2), SNOW, 7, 4)
    # The lip spills down the face. Secondary streaks cross the main flow.
    for j in range(8):
        z = 2 + j * 3
        x = -6 + j % 3 * 3
        y = 25 - 1.35 * abs(j - 4)
        carve(
            m,
            [
                (11, y - 10, z, 1.4),
                (6, y - 1, z, 2.65),
                (x, y + 2, z, 3.25),
                (-12, y - 1, z, 2.5),
                (-15, y - 5 - j % 3, z, 1.2),
            ],
            SNOW if j % 3 else ICE,
            7,
            streak=ICE,
        )
        m.ball((6, y, z), (2.3, 2.7, 2.4), ICE if j % 2 else SNOW, 6, 4)
        m.ball((-12 - j % 3, -8, 3 + j * 3), (3, 1.9, 2.2), ICE, 7, 4)
    carve(
        m,
        [(14, 2, 26, 1), (6, -7, 27, 2), (-4, -8, 27, 2.3), (-12, -6, 25, 1.6), (-16, -3, 24, 0.14)],
        ICE,
        7,
        streak=SNOW,
    )
    for j in range(6):
        m.ball((-11 + 4 * j, -7 + j % 3, 26), (3.1, 2, 2.9), SNOW if j % 2 else ICE, 7, 4)
    for j in range(3):
        z = 27.8 - j * 0.4
        carve(
            m,
            [
                (-8, -9, z, 1),
                (1 + j * 4, -7, z, 1.1),
                (7 + j * 4, 1, z, 1.15),
                (6 + j * 3, 9, z, 0.95),
                (1 + j * 3, 15, z, 0.84),
                (-6 + j, 19, z, 0.15),
            ],
            ICE if j == 0 else SKY,
            5,
        )
    for x in range(-15, 12, 4):
        m.ball((x, -8, 25 - abs(x) * 0.3), (3.2, 2 + x % 3, 3.5), ICE if x % 3 else SNOW, 7, 4)


def bubble(m, pos, s, color, accent):
    p = Model()
    p.box((0, 0, 0), (23, 14, 4), color, 1.9)
    p.poly([(s * 3, -6), (s * 8, -11), (s * 8, -5)], -1.5, 1.6, color)
    for i in range(3):
        p.box((0, 3 - i * 3, 2.1), (16 - i * 2, 1.3, 0.6), accent, 0.16)
    m.add(p, pos)


def laptop(m, i):
    body, key, screen = {
        194: (0xABBDCE, 0x455B77, 0x3986C6),
        198: (0x383F77, 0x141942, 0x131735),
        200: (0x576176, 0x232B3B, 0x345064),
        202: (ICE, 0x3573A0, 0x0C3E74),
    }[i]
    m.box((0, -13, 4), (48, 4.5, 32), body, 1.4)
    m.box((0, -10.7, 1), (44, 0.6, 17), key, 0.22)
    for r in range(4):
        for j in range(11):
            m.box(((j - 5) * 3.84, -10.04, -5 + r * 4), (3.42, 1, 3.33), body, 0.25)
    m.box((0, -10.6, 14), (14, 0.5, 7), key, 0.21)
    m.box((0, -10.3, 14), (13, 0.23, 6), body)
    for s in (-1, 1):
        m.rod((s * 13, -10, -10), (s * 21, -10, -10), 2.2, key)
        for z in (-5, 1, 7):
            m.box((23.95 * s, -13, z), (0.4, 1.4, 4), DARK)
    lid = Model()
    lid.box((0, 14, 0), (47, 30, 3.6), body, 1.55)
    lid.box((0, 14, 1.85), (43, 26, 0.5), screen, 0.2)
    lid.ball((0, 14, -1.8), (3, 3, 0.5), key)
    if i == 202:
        for r, c in [(10, ICE), (6, 0xF39341), (3, ICE)]:
            lid.ring((0, 14, 2.4), r, r - 1.5, 0.67, c, 14)
        for s in (-1, 1):
            for y in (5, 11, 17, 23):
                lid.path([(s * 20, y, 2.3), (s * 15, y, 2.3), (s * 12, y + 1, 2.3), (s * 8, y + 1, 2.3)], 0.56, ICE, 5)
            for y in range(1, 31, 3):
                lid.rod((s * 23, y, 0), (s * (27 + y % 2), y - 3, 2), 2.7, 0xB54920 if y % 2 else 0xEF883B, 5, 0.2)
            carve(
                m,
                [
                    (s * 21, -11, 10, 3),
                    (s * 25, -9, 13, 2.8),
                    (s * 27, -5, 14, 2.3),
                    (s * 25, 1, 15, 1.6),
                    (s * 22, 5, 16, 0.1),
                ],
                IVORY,
                8,
            )
        for x in range(-21, 23, 3):
            lid.rod((x, 28, 0), (x - 3, 33 + x % 4, 1), 2.6, 0xC85A29 if x % 2 else 0xF8943E, 6, 0.15)
    m.add(lid, (0, -10, -10), (-14, 0, 0))
    if i == 194:
        fit(m, breaker, (0, 8, 5), (40, 39, 25))
    if i == 198:
        bubble(m, (-10, 14, -3), -1, 0xC715E8, 0x62CBFF)
        bubble(m, (9, 6, 2), 1, 0x08E9FF, 0xBA2CEF)
    if i == 200:
        m.ball((0, 0, 6), (8.7, 11.8, 7.6), GOLD, 10, 6)
        carve(m, [(-5, -8, 10, 1), (-1, -5, 13, 1), (2, 0, 13.5, 0.84), (3, 8, 11, 0.6), (0, 11, 6, 0.12)], AMBER)
        m.ball((-3, 4, 13), (2.4, 3, 0.75), SUN)
        sprout(m, 0, 10, 6, 1.1)


def build(m, i, ink):
    if i in (194, 198, 200, 202):
        laptop(m, i)
    elif i == 192:  # Sea Beans
        for x, y, angle in [(7, -17, 6), (-16, 5, -112)]:
            cap = Model()
            cap.lathe(
                [(-7, 5), (-4, 12), (3, 17), (5, 17), (5, 15), (-1, 11), (-4, 5)],
                [AMBER, 0xDF8719, GOLD, SUN, 0xFFE692, GOLD],
                14,
            )
            m.add(cap, (x, y, 0), (8, 0, angle))
        carve(
            m,
            [
                (-9, 0, 0, 2),
                (-5, -6, 0, 4),
                (2, -12, 0, 5),
                (13, -12, 0, 6),
                (21, -6, 0, 6),
                (22, 2, 0, 4),
                (17, 5, 0, 3),
                (13, 2, 0, 0.1),
            ],
            SEA,
            9,
            streak=MINT,
        )
        m.ball((4, -8, 3), (4, 5, 4), GOLD)
        sprout(m, 4, -5, 3, 0.75)
    elif i == 193:
        head = Model()
        whitecaps(head)
        m.add(head, rot=(0, 29, 0))
    elif i == 195:  # Word Bank
        m.box((0, -7, 0), (36, 32, 26), GOLD, 3)
        m.box((0, -7, 13), (31, 27, 3), SUN, 1.3)
        m.rod((0, -7, 14), (0, -7, 17), 10, 0x6B775C, 14)
        m.ring((0, -7, 18), 10, 8, 3, 0xBCC8AB, 16)
        m.ring((0, -7, 20), 6, 5, 1.5, 0x333D33, 12)
        for a in range(6):
            m.rod((0, -7, 20), (5 * cos(a * tau / 6), -7 + 5 * sin(a * tau / 6), 20), 0.62, IVORY)
        m.rod((0, -7, 16), (0, -7, 21), 2.2, 0xC6BE89)
        for y in (-14, 0):
            m.rod((-15, y - 2, 14), (-15, y + 2, 14), 1.9, AMBER)
        for x, y, z, c in [
            (-13, 23, -2, 0xEB0FC1),
            (1, 28, -5, LEAF),
            (11, 24, 2, 0xFF9227),
            (16, 15, 5, SEA),
            (-9, 15, 5, SUN),
        ]:
            m.path([(0, 8, 0), (x * 0.4, 15, z), (x, y, z)], 1, 0x48862A)
            m.box((x, y, z), (10, 8, 5), c, 2.2)
            m.poly([(x - 2, y - 3), (x + 2, y - 3), (x - 2, y - 6)], z - 1, z + 1, c)
    elif i == 196:
        m.box((0, 3, -7), (47, 35, 10), ICE, 4.6)
        m.poly([(-6, -12), (-11, -23), (5, -12)], -10, -2, ICE)
        for s in (-1, 1):
            m.box((s * 21, 3, -1), (5, 31, 10), 0xAAF0FF, 2)
            m.box((0, 3 + s * 15, 0), (43, 5, 11), SNOW if s == 1 else ICE, 2)
            for x in (15, 21):
                m.rod((s * x, -12, 2), (s * x - 1, -18 - x % 5, 2), 2, ICE, 5, 0.15)
        fit(m, lambda p: mammoth(p, 0xAB3D34, 0xEB613E, 0x692128, IVORY), (0, 2, 4), (31, 24, 25), (0, -42, 0))
    elif i == 197:  # Shell Phone
        for j in range(5):
            r = 16 - j * 2.6
            m.ball((-6 + j * 7, -3 + 3 * j, -3 * j), (r, r, r), 0xFA8099 if j % 2 == 0 else 0xE45E7D)
        m.rod((-8, -3, 10), (-8, -3, 16), 13, 0xFFB9C7)
        m.ring((-8, -3, 16), 12, 10, 2, MINT, 16)
        m.poly([(-16, -7), (-20, -19), (-9, -11)], 14, 17, SEA)
        m.rod((-8, -3, 15), (-8, -3, 16.5), 10, SEA, 16)
        for a in range(-8, 9, 2):
            for b in range(-8, 9, 2):
                if a * a + b * b < 85 and (a + b) % 4 == 0:
                    m.box((-8 + a, -3 + b, 16.7), (1.5, 1.5, 0.6), TEAL, rot=(0, 0, 45))
        fork(m, 15, 19, 0, 0.97, -39)
    elif i == 199:
        for s in (-1, 1):
            carve(
                m,
                [(0, -20, 0, 1), (8 * s, -11, 0, 9), (15 * s, 0, 0, 8), (18 * s, 12, 0, 4), (21 * s, 17, 0, 0.1)],
                SEA,
                8,
                streak=MINT,
            )
            m.path([(0, -15, 2), (6 * s, 3, -2), (10 * s, 7, -3), (10 * s, 14, -2)], 1.25, 0xEF644D)
            m.rod((6 * s, 3, -2), (6 * s, 10, -2), 1, 0xFF8857)
        m.ball((0, -6, 0), (5, 8, 5), GOLD)
        fork(m, 0, 19, 0, 1.2)
    elif i == 201:
        king = Model()
        mammoth(king, SEA, 0x45EAD7, TEAL, IVORY, True)
        m.add(king, rot=(0, 38, 0))
    elif i == 203:
        for j in range(-3, 4):
            a = j * 0.39
            for base in (True, False):
                m.ball(
                    (12 * sin(a), -12 if base else -9 + 12 * cos(a), -7 + 12 * cos(a) if base else -7),
                    (6, 2.6, 15) if base else (6, 15, 3),
                    SEA if base else 0x189A99,
                    10,
                    6,
                    rot=(0, a * 360 / tau, 0) if base else (0, 0, -a * 360 / tau),
                )
                if not base:
                    m.rod((0, -9, -5), (25 * sin(a), -9 + 25 * cos(a), -5), 0.85, MINT)
        fork(m, 0, 6, -2, 1)
        m.box((0, -9, 7), (15, 2, 14), 0x677494, 1)
        m.ball((0, -3, 7), (6.7,) * 3, 0xD6DBEF, 12, 8)
        m.ball((-2, 0, 12), (2,) * 3, SNOW)
        for s in (-1, 1):
            for j in range(3):
                m.box((s * 12, -9, 2 + 4 * j), (5, 1.5, 3), GOLD, 0.5)
    else:
        raise IndexError(i)
