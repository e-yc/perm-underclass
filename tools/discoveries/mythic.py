"""The legendary bestiary. Miniatures use +Y up, +Z toward the viewer."""

from math import sin, cos, tau
from mesh import Model
from figures import _carve as curve
from wildlife import eye, petal, reflect

BOTH = (-1, 1)
INK, NIGHT, SKY, ICE, WHITE = 0x161328, 0x222850, 0x42C8FE, 0xC8F9FF, 0xFFFDF6
IVORY, SUN, GOLD, HONEY, RUST = 0xFFEDBC, 0xFFEC65, 0xFFC327, 0xDC831D, 0x983A16
TAN, BROWN, WOOD = 0xDA9054, 0x92462A, 0x55272A
RED, FLAME, WINE, ROSE, PINK = 0xEC2537, 0xFF7619, 0x8D1839, 0xFF629A, 0xFFB8CE
BLUE, TEAL, AQUA = 0x2862CE, 0x087675, 0x10D3C0
LILAC, VIOLET = 0xE1AFFF, 0xA066FA
PINE, GREEN, LIME = 0x125D42, 0x44BF42, 0xA4EB37


def ball(m, at, size, color, rot=(0, 0, 0), n=10, rings=6):
    m.ball(at, (size,) * 3 if isinstance(size, (float, int)) else size, color, n, rings, rot)


def bead(m, at, size, color):
    ball(m, at, size, color, n=6, rings=4)


def pair(m, part):
    m.add(part)
    reflect(m, part)


def pointed_ear(m, base, r, h, coat, lining, tilt=0):
    ear = Model()
    curve(ear, [(0, 0, 0, r * .91), (0, h * .36, 0, r), (0, h * .83, -.6, .42 * r),
                (0, h, -.4, .09 * r)], coat, 8)
    for pt in ear.points:
        pt[2] *= .65
    petal(ear, (0, .1 * h, .6 * r), .78 * h, r * .69, (lining, lining, lining), (0, 0, 0), -.53 * r)
    m.add(ear, base, (0, 0, tilt))


def antler(m, base, scale, color, highlight, tilt):
    rack = Model()
    for path in [
        [(0, 0, 0, 1.6), (3, 4, -1, 1.42), (7.4, 6.1, -.4, 1.13), (11, 9, 1, .78), (12, 14, 2, .19)],
        [(3.1, 4, -1, 1.17), (2, 7.77, 0, .94), (2.3, 11.9, 1.8, .14)],
        [(7, 6.2, -.4, 1.09), (6.84, 10.72, -2.34, .83), (8.12, 15.83, -.91, .14)],
        [(10.38, 8.54, .78, .84), (13.96, 9.77, .29, .64), (16, 13.16, -.34, .16)],
    ]:
        curve(rack, [(x * scale, y * scale, z * scale, r * scale) for x, y, z, r in path],
              color, 7, streak=highlight)
    m.add(rack, base, (0, 0, tilt))


def crown(m, at, r, h, jewel=RED):
    tiara = Model()
    tiara.lathe([(0, .93 * r), (.13 * h, r), (.24 * h, r), (.32 * h, .96 * r)],
                [HONEY, GOLD, SUN], 12)
    for j in range(5):
        a = tau * j / 5
        x, z = r * sin(a), r * cos(a)
        tip = (1.2 * x, h if not j else h * .81, 1.2 * z)
        tiara.rod((.74 * x, .3 * h, .74 * z), tip, .42 * r, GOLD, 5, .09 * r)
        bead(tiara, tip, .153 * r, SUN)
    bead(tiara, (0, .42 * h, 1.04 * r), (.25 * r, .26 * h, .17 * r), jewel)
    m.add(tiara, at)


def claw_paw(m, at, size, coat, nails, count=3):
    paw = Model()
    ball(paw, (0, 0, 0), (size, size * .66, size * 1.2), coat, n=9, rings=5)
    for j in range(count):
        x = size * ((j + .5) / count * 1.54 - .77)
        paw.rod((x, -.18 * size, .76 * size), (x * 1.21, -.52 * size, 1.53 * size),
                size * .27, nails, 6, .065 * size)
    m.add(paw, at)


def jackalope(m, ink):
    fur, cream, bark = 0xCE9D6E, 0xFFFBDD, 0x664031
    hare = Model()
    ball(hare, (0, -8, -1), (9.23, 10.87, 9.88), fur, n=13, rings=8)
    ball(hare, (0, -7.3, 5), (7.63, 10.61, 6.37), cream, n=12, rings=7)
    ball(hare, (0, -8, -11), (4.7, 5.43, 4.22), cream)
    ball(hare, (0, 5.51, 3.83), (8.25, 8.04, 8.61), fur, n=14, rings=8)
    for s in BOTH:
        ball(hare, (s * 7.25, -12.81, -2.67), (4.68, 6.01, 7.67), 0xBD875B, (-24, 0, 0))
        ball(hare, (s * 6.8, -18, 2.51), (3.14, 2.59, 6.38), cream, (0, s * 11, 0))
        ball(hare, (s * 3.91, -9.43, 9.25), (2.46, 6.93, 2.82), fur, (-12, 0, s * 8))
        ball(hare, (s * 3.41, -15.74, 10.52), (2.43, 2.78, 2.44), cream)
        ball(hare, (s * 2.22, 3.89, 10.56), (3.9, 3.4, 3.24), cream)
        eye(hare, (s * 5.61, 6.77, 9.96), 1.65)
        ear = Model()
        ball(ear, (0, 6, 0), (2.95, 8.93, 2.32), fur)
        ball(ear, (0, 6.42, 1.02), (1.97, 7.04, 1.51), 0xDF919A)
        hare.add(ear, (s * 4.1, 10.65, .87), (-44, 0, -s * 37))
    bead(hare, (0, 4.8, 13.78), (1.38, 1, .83), WOOD)
    rack = Model()
    antler(rack, (3.02, 11.32, 3.22), 1.11, bark, 0x995A42, 10)
    pair(hare, rack)
    m.add(hare, rot=(5, 42, -2))


def flight(m, at, size, colors, angle=0, sweep=0):
    """A swept shoulder, long flight feathers and shorter overlapping coverts."""
    wing = Model()
    curve(wing, [(0, 0, 0, 3.11), (4.9, 7, 0, 3.86), (12.62, 10.17, -.92, 3.81),
                 (18.74, 12.81, -.43, 1.88)], colors[0], 7)
    for j in range(7):
        x, y = 6.4 + .74 * j, 1.6 + 1.46 * j
        h = 11.9 + .61 * j
        feather = Model()
        curve(feather, [(0, 0, 0, 2.76), (.44 * h, -.5, .17, 2.36), (.76 * h, 1.13, 0, 1.61),
                        (h, 4.12, -.1, .12)], colors[1] if j % 2 else colors[2], 7, streak=colors[2])
        for p in feather.points:
            p[2] *= .53
        wing.add(feather, (x, y, .38 * j - 1.75), (0, 0, j * 10 - 54 + sweep))
    for j in range(6):
        petal(wing, (2.73 + j * 1.43, 3.77 + j * 1.59, 2.01), 10.66 - .36 * j, 2.84,
              colors, (9, 0, j * 9 - 117), -.42)
    for p in wing.points:
        p *= size
    m.add(wing, at, rot=(0, 0, angle))


def beak(m, at, scale):
    bill = Model()
    curve(bill, [(0, 0, 0, 3.48), (0, .21, 3.37, 3.82), (0, -.89, 6.06, 2.7),
                 (0, -4.75, 6.4, .36)], GOLD, 8, ref=(1, 0, 0), streak=SUN)
    ball(bill, (0, -3.12, 1.61), (3.25, 1.54, 4.66), HONEY, n=9, rings=5)
    for p in bill.points:
        p *= scale
    m.add(bill, at)


def feline_tail(m, curl, tuft, coat, tip, gleam):
    curve(m, curl, coat, 8, ref=(0, 1, 0))
    curve(m, tuft, tip, 7, streak=gleam)


def griffin(m, ink):
    gold, ochre = 0xFFCB4F, 0xC88720
    bird = Model()
    ball(bird, (0, -4, -2), (8.81, 10.5, 13.73), gold, (-18, 0, 0), 13, 8)
    ball(bird, (0, 0, 5), (9.81, 10.6, 9.82), IVORY)
    half = Model()
    flight(half, (5.64, 2, -2.41), .91, (ochre, gold, 0xFFE17A), 11)
    ball(half, (6.05, -8.48, -8.51), (4.71, 6.14, 6.32), ochre)
    curve(half, [(6, -7, -9, 3.32), (7, -14, -12, 2.68), (6.63, -19.02, -9, 2.11)], gold)
    claw_paw(half, (6.76, -20.1, -7.7), 3.25, gold, BROWN)
    curve(half, [(5.65, -3, 5, 3.56), (6.67, -12.41, 5.24, 2.7),
                 (6.12, -18.8, 11.78, 1.86)], ochre, 8, streak=gold)
    claw_paw(half, (6.03, -19.66, 13.11), 3.73, gold, WOOD)
    pair(bird, half)
    feline_tail(bird, [(0, -6, -12, 1.68), (4, -9, -18, 1.31), (10, -15, -20, 1.16),
                       (15, -15, -21, 1.23), (16, -11, -20, 1.23)],
                [(16, -11, -20, 1.41), (16, -8, -20, 2.51), (15, -4.31, -20, .22)], ochre, IVORY, WHITE)
    ball(bird, (0, 8, 9.45), (9.36, 9.19, 9.31), WHITE, n=14, rings=8)
    for j in range(9):
        a = tau * j / 9
        bird.rod((6.51 * sin(a), 3, 6.51 * cos(a) + 7.86),
                 (10.46 * sin(a), -5.51 - 2 * cos(a), 10.86 * cos(a) + 7.13), 3.15, WHITE, 6, .19)
    for s in BOTH:
        pointed_ear(bird, (s * 5.27, 13, 6.41), 3.17, 8.36, WHITE, 0xECE4FF, -22 * s)
        eye(bird, (5.61 * s, 8.26, 16.27), 2.51, WOOD, GOLD)
        ball(bird, (5.04 * s, 10.72, 16.44), (4.81, 1.45, 2.05), WHITE, (0, 0, 24 * s))
    beak(bird, (0, 5.62, 16.41), 1.15)
    m.add(bird, rot=(7, -26, 0))


def axolotl(m, ink):
    rose, blush = 0xFC5790, 0xFFB1CA
    newt = Model()
    body = [(-8, 1, 0, 6.3), (2, 2.3, 0, 7.1), (11, 5.32, -.73, 6.3),
            (13, 12, -1, 4.41), (11, 18.4, 0, 3.05), (15, 23.1, 3, 2.5),
            (21, 25, 5, 1.42), (25, 23.63, 4, .23)]
    curve(newt, body, blush, 10, streak=IVORY)
    fin = Model()
    curve(fin, [(x + (2.41 if y > 6 else 0), y + (3.17 if y < 6 else 1.29), z, r * 1.16)
                for x, y, z, r in body], rose, 9, streak=PINK)
    for pt in fin.points:
        pt[2] *= .41
    newt.add(fin)
    ball(newt, (-11, .33, 0), (10.49, 7.51, 11.94), blush, n=14, rings=8)
    for s in BOTH:
        pupil = Model()
        eye(pupil, (0, 0, 0), 1.79)
        newt.add(pupil, (-19.21, .78, s * 6.34), (0, -45 if s > 0 else -135, 0))
        bead(newt, (-18.59, -.86, 7.76 * s), (1.1, .86, 1.36), rose)
        for j in range(3):
            y = 1.6 + j * 3.41
            z = s * (18.53 - j * 3.52)
            tip = (-5 + 1.78 * j, y + 1.54 * j, z)
            curve(newt, [(-10, 1.1, 7.53 * s, 1.54), (-7, y, .84 * z, 1.47), (*tip, .67)],
                  rose, 7, ref=(0, 1, 0), streak=0xC42B75)
            for k in range(3):
                x = tip[0] - 1.41 * k
                newt.rod((x, y, z * .84), (x - 1.19, y + 2.35, z + s), .96, rose, 6, .24)
        for x, h in [(-3, -6.17), (8, -2.66)]:
            curve(newt, [(x, h + 7, s * 3, 2.21), (x + 2, h + 3, s * 8, 1.78),
                         (x - 1, h, s * 11.34, 1.31)], blush, 7)
            for j in (-1, 0, 1):
                newt.rod((x - 1, h, s * 11.34), (x - 4.2 + abs(j), h - .64, s * (12 + j * 2)),
                         .73, blush, 6, .47)
    curve(newt, [(-20.82, -.61, -2.35, .35), (-21.23, -1.23, 0, .33),
                 (-20.82, -.61, 2.35, .35)], INK, 5, ref=(0, 1, 0))
    m.add(newt, rot=(-16, 128, 0))


def yeti(m, ink):
    frost, blue, shadow = 0xDFE0F8, 0x7495E5, 0x8176AF
    beast = Model()
    ball(beast, (0, -1, 0), (15.41, 19.68, 12.15), WHITE, n=14, rings=8)
    ball(beast, (0, -5, 5.32), (12.37, 13.7, 9.36), 0xB8B0D7, n=13, rings=7)
    ball(beast, (0, 13, 2), (11.31, 11.62, 11.09), WHITE, n=14, rings=8)
    ball(beast, (0, 14.19, 10.41), (8.84, 6.6, 4.02), NIGHT)
    ball(beast, (0, 14, 11.16), (8.23, 5.72, 4), blue)
    for s in BOTH:
        eye(beast, (3.78 * s, 15.26, 14.25), 1.87)
        ball(beast, (s * 4, 17.41, 14.36), (4.77, 1.68, 2.04), WHITE, (0, 0, 17 * s))
        beast.rod((4.66 * s, 10.93, 13.16), (4.37 * s, 13.86, 15), 1.19, IVORY, 7, .16)
        ball(beast, (s * 14, 7.06, -.16), (9.34, 9.63, 9.92), WHITE)
        ball(beast, (s * 19, -3, 1.38), (8.19, 11.09, 9.11), frost, (-28, 0, -s * 13))
        ball(beast, (s * 18.92, -8.32, 9.7), (7.66, 7.08, 6.42), WHITE)
        for k in range(4):
            x = s * (14.71 + k * 2.94)
            ball(beast, (x, -9.77, 14.46 - abs(k - 1.5)), (2.08, 3.81, 2.01), frost, n=8, rings=5)
            beast.rod((x, 7.53, 4), (x + 2.17 * s, .64 + sin(k) * 2, 6.71), 2.73, WHITE, 6, .07)
        ball(beast, (s * 13.83, -6.31, 13.76), (3.37, 3.71, 2.7), WHITE)
        ball(beast, (s * 8.33, -17.6, 0), (6.47, 9.03, 7.01), shadow)
        claw_paw(beast, (s * 9, -23.54, 3.47), 6.23, frost, WHITE)
    for j in range(-3, 4):
        x = j * 2.59
        beast.rod((x, 9.56, 10.78), (x + j * .6, 2.84 + abs(j), 15.21 - j * j * .3), 2.64, WHITE, 6, .23)
        beast.rod((x, 21 - j * j * .29, 2), (x + 2.43, 26 + cos(j * 3), 2.13),
                  2.28, WHITE, 6, .06)
    bead(beast, (0, 13.17, 15.1), (2.26, 1.37, 1.15), NIGHT)
    m.add(beast, rot=(6, -17, 0))


def steed(m, flying):
    hooves = 0x634883
    mane = (VIOLET, 0x947BE6, LILAC) if flying else (0xEF347E, 0xFF8251, SUN, 0x58D9A4, BLUE, VIOLET)
    ball(m, (0, -1, 0), (15.74, 8.39, 7.61), WHITE, (0, 0, 0 if flying else -29), 14, 8)
    curve(m, [(-8, 1.81, 0, 7.54), (-8.31, 8, 0, 6.54), (-12.3, 16.53, 0, 4.95)],
          WHITE, 11, streak=0xDEDCF4)
    ball(m, (-13.46, 16.65, 0), (6.66, 5.71, 5.28), WHITE, (0, 0, 13), 12, 7)
    curve(m, [(-15, 16, 0, 4.68), (-20, 13.68, 0, 3.58), (-23.51, 13.57, 0, 3.17)], WHITE, 11)
    ball(m, (-23.61, 13.67, 0), (2.77, 2.79, 3.18), 0xE2C5DF)
    for s in BOTH:
        pointed_ear(m, (-10.53, 19.12, s * 2.49), 1.88, 6.59, WHITE, PINK, -19)
        face = Model()
        eye(face, (0, 0, 0), 1.34)
        m.add(face, (-15.71, 17.19, 4.6 * s), (0, 0 if s > 0 else 180, 0))
        bead(m, (-24.49, 14.5, s * 2.7), .53, hooves)
        for front in BOTH:
            z = s * 4.44
            if front < 0:
                leg = [(-10, 2, z, 3.35), (-14, -2.46, z, 2.63), (-19, -1 - 3 * s, z, 2),
                       (-21.38, -7 - s * 3, z, 1.41)]
            elif flying:
                leg = [(10, 0, z, 4.22), (12, -6, z, 3.14), (18, -9, z, 2.15),
                       (23, -14 + 2 * s, z, 1.39)]
            else:
                leg = [(10, -5, z, 4.47), (7 + 2 * s, -12, z, 3.25), (12, -17.53, z, 1.93),
                       (10 + 3 * s, -24 + s, z, 1.61)]
            curve(m, leg, 0xEEE6FF if s > 0 else 0xD9C6E7, 8)
            x, y, z = leg[-1][:3]
            m.rod((x, y + .58, z), (x - .64, y - 2.63, z), 1.68, hooves, 8, 2.28)
    for j in range(6):
        c = mane[j % len(mane)]
        k = j - 2.5
        curve(m, [(-11, 19.71 - j * 1.74, 0, 1.56), (-7 + .92 * j, 21.31 - j * 1.91, 0, 2.34),
                  (-2 + 1.43 * j, 17.72 - j * 1.58, 0, 1.86), (1.18 * j, 13.63 - j * 1.83, -1, .17)], c, 7)
        curve(m, [(11, -2 if not flying else 2, 0, 1.73), (19, k * 1.16, 0, 1.59),
                  (25, 1 + k * 1.41 if flying else -6 + k * 1.31, 1, 1.72),
                  (31, -1 + k * 1.43 if flying else -11 + k * 1.63, 3, .14)], c, 7)


def unicorn(m, ink):
    pony = Model()
    steed(pony, False)
    horn = Model()
    horn.lathe([(0, 1.95), (4, 1.55), (8, .88), (13, 0)], GOLD, 10)
    spiral = []
    for j in range(20):
        r = 1.77 - j * .074
        spiral.append((r * cos(j), .55 * j, r * sin(j), .44 - .014 * j))
    curve(horn, spiral, HONEY, 5)
    pony.add(horn, (-16.16, 20, 0), (0, 0, 42))
    m.add(pony, rot=(4, 13, 0))


def kraken(m, ink):
    mauve, deep, pink = 0x924F92, 0x421149, 0xE7A7D5
    squid = Model()
    ball(squid, (0, 11, -1), (15.83, 15.88, 15.46), mauve, n=16, rings=10)
    ball(squid, (0, 3, 1), (13.7, 11.4, 14), 0x713774, n=14, rings=8)
    for j in range(8):
        arm = Model()
        end = -7.36 if j % 3 == 0 else -13.49
        nodes = [(5, -.9, 0, 5.46), (10.55, -7, -.53, 4.64), (14.71, -14.41, -1.82, 3.61),
                 (19, -17.7, -1.9, 3.21), (24.24, -16.57, -.37, 2.74),
                 (27.45, -13.76, 1, 1.99), (28.02, end, 3, 1.47), (24.8, end + 1.7, 5.31, .41)]
        curve(arm, nodes, mauve, 9, streak=pink)
        for x, y, z, r in nodes[1:-1]:
            bead(arm, (x - r * .46, y - r * .73, z + r * .33), (.49 * r, .36 * r, .49 * r), pink)
        squid.add(arm, rot=(0, j * 45 + 16, 18 if j in (1, 3, 4, 7) else -6))
    for s in BOTH:
        ball(squid, (s * 8, 5, 11.07), (5.04, 5.38, 3.56), deep)
        ball(squid, (s * 8.07, 4.68, 12.73), (3.98, 3.75, 3.13), 0xFA7949)
        eye(squid, (s * 8, 4.98, 15.07), 1.99)
        ball(squid, (s * 8.06, 8.61, 13.6), (5.87, 1.38, 1.61), deep, (0, 0, s * 22))
        for h in range(3):
            bead(squid, (s * 14, 8 + h * 4, -6), (1.32, 1.53, 1.71), pink)
    ball(squid, (-7.2, 18.92, 9.45), (3.74, 4.83, 1.62), pink, (-22, -33, -19))
    m.add(squid, rot=(12, 8, 0))


def serpent_head(m, at, size, scales, jaw, iris, tilt, horns=True):
    head = Model()
    ball(head, (0, 0, 0), (7.41, 5.09, 7.52), scales, n=11)
    ball(head, (0, .55, 5.46), (6.22, 2.94, 6.07), scales)
    ball(head, (0, -3, 4.76), (5.93, 2.12, 5.67), jaw, (9, 0, 0))
    ball(head, (0, -2.12, 5.96), (5.55, .96, 5.31), WINE, (8, 0, 0))
    for s in BOTH:
        ball(head, (s * 5.36, 1.14, 3.69), (2.13, 2.54, 2.41), iris, n=8, rings=5)
        bead(head, (s * 6.41, 1.42, 5.12), (.79, 1.8, .93), INK)
        bead(head, (s * 6.52, 2.31, 5.48), .41, WHITE)
        bead(head, (s * 2.81, 2.03, 9.91), (.66, .74, .67), INK)
        head.rod((s * 3.75, -.91, 9.51), (s * 3.69, -4.66, 10.41), .86, WHITE, 6, 0)
        if horns:
            head.rod((s * 4.16, 3, -1), (s * 6, 9.01, -6.01), 1.97, GOLD, 7, .11)
    for p in head.points:
        p *= size
    m.add(head, at, tilt)


def plates(m, path, colors, turn=0):
    """Overlapping belly scutes follow the neck's section radii."""
    for a, b in zip(path, path[1:]):
        length = sum((a[i] - b[i]) ** 2 for i in range(3)) ** .5
        n = max(1, round(length / 2.72))
        for j in range(n):
            t = (j + .5) / n
            x, y, z, r = (u + t * (v - u) for u, v in zip(a, b))
            center = (x + .79 * r * sin(turn), y, z + .79 * r * cos(turn))
            ball(m, center, (r * .68, length / n * .84, r * .36), colors[j % len(colors)],
                 (0, turn * 360 / tau, 0), 8, 4)


def basilisk(m, ink):
    serpent = Model()
    jade, grass = 0x036332, 0x10A243
    coil = [(-24.8, -8.31, 3.38, .19), (-21, -8, -5, 1.47), (-17, -10.57, -10.71, 2.31)]
    for i in range(30):
        a = i * .33 + 4.15
        r = 19 - i * .34
        coil.append((r * cos(a), -15.9 + .16 * i, r * sin(a), min(5.13, 2.7 + i * .43)))
    coil.extend([(-1.53, -7.65, 6.24, 5.07), (-.83, -2.4, 2, 5.4), (4.26, 5.93, .91, 4.9),
                 (.43, 13.93, 2.52, 4.33), (-2, 19.38, 3.56, 5)])
    curve(serpent, coil, grass, 11, ref=(0, 1, .04), streak=LIME)
    plates(serpent, coil[-5:], (GOLD, SUN))
    for s in BOTH:
        hood = Model()
        ball(hood, (0, 0, 0), (6.09, 11.02, 4.39), jade)
        ball(hood, (.31, 3.22, 3.37), (3.78, 5, 1.17), GOLD)
        ball(hood, (.51, 3.22, 4.01), (2.16, 2.98, 1.12), jade)
        ball(hood, (0, 1, -3.62), (3.54, 6.99, 1.16), grass)
        serpent.add(hood, (s * 6.21, 13.69, 2.68), (-19, s * 23, -s * 30))
    serpent_head(serpent, (-2, 19.42, 6.37), 1.11, grass, SUN, GOLD, (0, 11, 0), False)
    crown(serpent, (-2, 23.18, 6.37), 4.47, 5.34)
    m.add(serpent, rot=(13, 19, 0))


def mantis(m, ink):
    green, lime = 0x35AB06, 0xB4F220
    bug = Model()
    curve(bug, [(-19, 8.93, 0, .41), (-16, 4.37, 0, 2.52), (-13.62, -2, 0, 4.51),
                (-7, -5, 0, 5.16), (0, -3.27, 0, 3.33), (5, 5, 0, 2.76),
                (6.74, 13.22, 0, 2.04)], green, 10, streak=lime)
    for j in range(5):
        x = -13 + j * 2.46
        ball(bug, (x, -4.63 + .11 * (x + 7) ** 2, 0), (2.76, 4.97, 4.92 - abs(j - 2) * .61),
             green if j % 2 else 0x4DBF0A, n=9, rings=5)
    ball(bug, (8, 16.72, 0), (5.43, 4.81, 6.16), green)
    for s in BOTH:
        eye(bug, (10.21, 17.57, s * 4.14), 2.19, INK, lime)
        curve(bug, [(8.4, 19, 2 * s, .47), (9.44, 25, 4 * s, .36),
                    (13.5, 28.61, 8.7 * s, .21)], PINE, 5)
        for j in range(2):
            x = -5 + j * 8
            curve(bug, [(x, -2, s * 2, 1.62), (x - 2, 3.11, 11 * s, 1.29),
                        (x + 2, -12, s * 16, .92), (x + 5, -17, s * 18, .39)], green, 6, streak=LIME)
        curve(bug, [(6, 8, s * 2, 1.94), (10, 1.72, s * 6, 1.47), (12.15, 2, 8 * s, 2.14),
                    (21.72, 8.58, s * 9, 2.61), (23.78, 8.11, s * 9, 1.49)], green, 7, streak=lime)
        curve(bug, [(23.78, 8.11, s * 9, 1.36), (24, 3.52, 10 * s, 1.04),
                    (18.14, -1.91, 9.11 * s, .09)], lime, 7)
        for j in range(3):
            x = 15 + j * 2.27
            bug.rod((x, j * 1.51 + 3, s * 9), (x + 1, j * 1.41 + .21, s * 9), .82, SUN, 5, 0)
    m.add(bug, rot=(10, -21, 2))


def star(m, at, r, color=GOLD):
    x, y, z = at
    around = []
    for i in range(10):
        a = i * tau / 10
        d = r if i % 2 == 0 else r * .49
        around.append((x + d * sin(a), y + d * cos(a), z))
    for i in range(10):
        m.face([around[i], around[i-1], (x, y, z + r * .49)], SUN if i % 2 else color)
        m.face([around[i-1], around[i], (x, y, z - r * .61)], color)


def manta(m, ink):
    deep, sea = 0x093286, 0x2456B5
    ray = Model()
    ball(ray, (0, 4, 0), (9.4, 12.36, 5), deep, n=13, rings=8)
    ball(ray, (0, 4, -1), (8.92, 11.79, 4.37), ICE)
    half = Model()
    sections = [(1, 16, -5, 3.66), (7, 15, -3, 3.1), (13, 14.4, 1.61, 2),
                (20, 15, 7.25, 1.4), (26, 17, 12, .86), (32, 21, 20, .26)]
    for j, (x, top, bot, w) in enumerate(sections):
        h = .5 * (top - bot)
        z = x * x * .008 - 1
        row = [(x, bot + h + h * cos(k * tau / 8), z + w * sin(k * tau / 8)) for k in range(8)]
        if j:
            for k in range(8):
                half.face([prev[k - 1], prev[k], row[k], row[k - 1]], deep if k in (1, 2, 3, 4) else sea)
        else:
            half.face(row[::-1], deep)
        prev = row
    half.face(row, deep)
    curve(half, [(4.61, 12.1, 0, 2.49), (6.78, 16.44, .18, 1.73), (5, 20, 1, .49)], deep, 7)
    bead(half, (8.17, 11, .68), (1.31, 1.68, 1.39), AQUA)
    for x, y, z, r in [(7, 8, 2.69, 1.67), (13, 5.74, 2.11, 1.87), (21, 12.47, 3.74, 1.31)]:
        star(half, (x, y, z), r * 1.33)
    for j in range(4):
        ball(half, (4.74, j * 2.17, -4.57), (1.97, .43, .56), BLUE, (0, 0, -21), 7, 4)
    curve(half, [(6.9, 8, 2.64, .16), (13, 5.71, 2.29, .16), (21, 12, 3.45, .17)], GOLD, 5)
    for x, y, z in [(10, 2, 1.77), (16, 10, 3.55), (23, 14, 4.63)]:
        bead(half, (x, y, z), .41, SUN)
    pair(ray, half)
    star(ray, (0, 7.49, 4.87), 2.91)
    star(ray, (1.97, -.83, 4.5), 1.44)
    curve(ray, [(0, -3, 0, 3.3), (3.71, -9, 0, 1.52), (9, -13, 1, 1.2), (10, -18, 2, .96),
                (3, -20, 1, .81), (0, -24, -.61, .74), (-1.8, -29, 0, .04)], BLUE, 7, streak=GOLD)
    m.add(ray, rot=(-19, -9, -22))


def canine_head(m, at, size, coat, patch, eyes, angle, fox=False):
    h = Model()
    ball(h, (0, 0, 0), (9.7, 8.37, 8.91), coat, n=12, rings=7)
    for s in BOTH:
        pointed_ear(h, (s * 5.69, 5.13, -.72), 3.76, 10, coat, 0xF46355 if fox else 0x874960, -s * 14)
        ball(h, (s * 5.11, -.1, 6.57), (2.82, 2.51, 1.96), eyes, n=9, rings=5)
        bead(h, (s * 5, .13, 8.17), (.88 if not fox else 1.81, 1.96, .83), INK)
        bead(h, (s * 4.73, 1.02, 8.94), .53, WHITE)
        ball(h, (s * 5, 2.14, 7.44), (3.97, .96, 1.07), RED if fox else 0x252035,
             (0, 0, s * 22), 8, 4)
        ball(h, (s * 2.3, -3.63, 7.43), (3.54, 2.97, 4.08), patch, n=9, rings=5)
        if fox:
            h.rod((s * 7.16, -2.11, 3.94), (s * 12.14, -3.28, 2.77), 2.47, WHITE, 6, .19)
            ball(h, (s * 6.96, -2.5, 6.18), (2.34, .59, .83), 0xE6463A, (0, 0, 18 * s), 7, 4)
        else:
            h.rod((s * 3.01, -4.61, 10.21), (s * 3.24, -8.24, 10.73), 1.09, WHITE, 6, .08)
    ball(h, (0, -2.52, 10.73), (2.36, 1.69, 1.78), INK, n=9, rings=5)
    if fox:
        bead(h, (0, 4.03, 7.99), (1.18, 2.11, .56), RED)
    else:
        bead(h, (.24, -6, 9.78), (1.92, 2.35, .91), ROSE)
        h.lathe([(-10.2, 6.45), (-9.56, 7.58), (-6.63, 7.5), (-5.96, 6.39)], [WINE, RED, WINE], 12)
        for j in range(7):
            a = j * tau / 7
            h.rod((7 * sin(a), -8, 7 * cos(a)), (11.72 * sin(a), -8.5, 11.72 * cos(a)), 1.57, 0xBFBBD0, 6, .06)
    for p in h.points:
        p *= size
    m.add(h, at, (0, angle, 0))


def kitsune(m, ink):
    fox = Model()
    ball(fox, (0, -6, 0), (10.76, 13.66, 13.43), WHITE, (-24, 0, 0), 13, 8)
    for s in BOTH:
        ball(fox, (s * 6.13, -12.71, -4.16), (6, 7.79, 9.82), IVORY)
        curve(fox, [(s * 4, 2, 6.31, 3.51), (s * 5, -8, 10, 2.47),
                    (s * 5, -18, 10.24, 2)], WHITE, 8)
        ball(fox, (s * 4.77, -18.77, 12), (2.78, 1.97, 4.15), WHITE)
    ball(fox, (0, 3.43, 5.11), (8.37, 10.55, 8.02), WHITE)
    for j in range(9):
        a = (j - 4) * .39
        x, y, z = 21 * sin(a), 32 * cos(a) - 6, -16.1 - 5 * cos(1.67 * j)
        curve(fox, [(0, -14.4, -8, 2.23), (x * .68, -11, z * .81, 4.03),
                    (x, y * .48 - 5.1, z, 5.16), (x * 1.16, y, z * 1.18, 3.14)],
              WHITE if j % 2 == 0 else 0xE3DDEE, 9, ref=(1, .1, 0))
        curve(fox, [(x * 1.13, y - .61, z * 1.16, 3.27),
                    (x * 1.21, y + 5.4, z * 1.07, 2.27), (x * 1.12, y + 9, z, .16)],
              0xEE564A, 8, streak=0xFF8B62)
    fox.rod((0, 2.53, 5.11), (0, 4.98, 5.11), 8.89, RED, 12)
    ball(fox, (0, 2.22, 13.57), 2.66, GOLD)
    canine_head(fox, (0, 13, 8.66), 1.11, WHITE, IVORY, 0xFFB72F, -14, True)
    m.add(fox, rot=(9, -28, 0))


def bat_wing(m, at):
    web = Model()
    # The front and back membrane follow the arched finger bones.
    fan = [(0, 0, 0), (8, 4, -1), (13, 1, -3), (14, 7, -2), (21, 5, -3),
           (20, 11, -2), (25, 10, -2), (22, 17, -1), (16, 22, 0)]
    for i in range(1, len(fan)):
        a, b = fan[i - 1], fan[i]
        for side in BOTH:
            pts = [(9, 17, side * 1.6), (a[0], a[1], a[2] + side * .55),
                   (b[0], b[1], b[2] + side * .55)]
            web.face(pts if side > 0 else pts[::-1], 0x733974 if i % 2 else 0x57246A)
    curve(web, [(0, 0, 0, 2.73), (4, 10, 1, 2.16), (9, 17, 1, 1.91),
                (16, 22, 0, 1.41), (18, 25, 0, .12)], 0x41194F, 7, streak=LILAC)
    for x, y, z in fan[2::2]:
        web.rod((9, 17, 1.22), (x, y - .39, z + .47), 1.39, 0x481954, 7, .36)
    m.add(web, at)


def gargoyle(m, ink):
    stone, violet, trim = 0x5F486D, 0x43264A, 0xBE9DDF
    golem = Model()
    for y, w, h, col in [(-19.76, 28, 2.8, NIGHT), (-16.24, 24, 5.82, 0x625F73),
                         (-13.18, 26, 1.41, 0xAFB5CE), (-11.43, 29, 2.32, 0x56566A)]:
        golem.box((0, y, 0), (w, h, w * .81), col, .53)
    for j in range(4):
        gate = Model()
        gate.box((0, -16.66, 9.83 if j % 2 == 0 else 12.13), (14, 3.12, .54), NIGHT)
        golem.add(gate, rot=(0, j * 90, 0))
    ball(golem, (0, 1, 0), (10, 13.1, 9.27), violet)
    half = Model()
    bat_wing(half, (4, 5, -5))
    ball(half, (5.04, 6, 6.53), (6.05, 4.64, 4.93), stone)
    ball(half, (10, -5, .64), (5.43, 6.34, 7.41), stone)
    curve(half, [(10.53, 7, 5, 3.21), (13, 2, 6, 2.81), (5, -6, 11, 2.51)], stone, 8, streak=trim)
    claw_paw(half, (5, -8.41, 11.57), 3.04, violet, WHITE)
    half.rod((5.12, 16.81, 1.36), (9.02, 24.96, -.57), 2.57, trim, 8, .12)
    eye(half, (3.44, 14.07, 11.06), 1.74, RED)
    ball(half, (3.76, 15.51, 11.01), (4.35, 1.49, 1.24), stone, (0, 0, 24))
    pair(golem, half)
    ball(golem, (0, 13.3, 3), (8.21, 7.97, 8.52), violet)
    ball(golem, (0, 10.32, 10.29), (5.28, 2.95, 3.39), stone)
    for s in BOTH:
        golem.rod((s * 3.13, 9.42, 12.54), (s * 3.64, 5.61, 13), 1.06, WHITE, 7, .11)
    m.add(golem, rot=(10, -18, 0))


def phoenix(m, ink):
    bird = Model()
    half = Model()
    flight(half, (2.72, 0, 0), 1.12, (RED, FLAME, GOLD), 21, 11)
    pair(bird, half)
    ball(bird, (0, .54, 0), (6.83, 10.74, 6.89), RED)
    curve(bird, [(0, 4, 2, 5.33), (-2.48, 9, 4, 4.76), (-.68, 15, 5, 3.07)], RED, 8, streak=GOLD)
    ball(bird, (-1.81, 15.39, 5.5), (5.41, 5.63, 5.45), RED)
    for s in BOTH:
        eye(bird, (-5.13, 16.57, 5.51 + 4.17 * s), 1.17, INK, SUN)
    bird.rod((-5.44, 14.74, 5.8), (-12, 13, 6), 2.43, GOLD, 7, .22)
    for j in range(-2, 3):
        curve(bird, [(0, 18, 5, 1.81), (j * 2.6, 22, 2.41, 1.29),
                     (2.47 + 2.93 * j, 25.4 + 2 * cos(j), 1.6, .13)], FLAME if j else SUN)
    for j in range(-4, 5):
        x = j * 4.01
        y = -31 + abs(j) * 3
        curve(bird, [(0, -5, -1, 2.37), (x * .62, -12, 1.46 * j, 3.35),
                     (x + 2.36, y + 8.2, j, 2.87), (x - 2, y + 4, j * 1.42, 1.51),
                     (x - 3.74, y, j, .14)], (FLAME, GOLD, RED)[j % 3], 7, streak=SUN)
    m.add(bird, rot=(8, 4, 4))


def pegasus(m, ink):
    horse = Model()
    steed(horse, True)
    wing = Model()
    flight(wing, (0, 0, 0), 1.09, (0x5879B2, 0x98CFFB, ICE), 14)
    for side in BOTH:
        horse.add(wing, (-4, 3.68, side * 4.72), (side * 30, 0, side * 9))
    m.add(horse, rot=(10, 21, -6))


def cerberus(m, ink):
    coat, patch = 0x433B4F, 0x292331
    pack = Model()
    ball(pack, (0, -5, -1.45), (14, 13.53, 12.6), coat, n=14, rings=7)
    for s in BOTH:
        ball(pack, (s * 10.5, -11.78, -4.72), (6.04, 7.97, 8.43), patch)
        ball(pack, (s * 5.89, -10.45, 7.12), (4.76, 10.72, 4.95), coat)
        claw_paw(pack, (s * 6.37, -18.41, 9.11), 4.83, patch, 0xA79FAD)
        canine_head(pack, (s * 16.16, 7.28, 2.02), .95, coat, patch, 0xFF993B, 32 * s)
        curve(pack, [(s * 6, -3, 1, 6.2), (s * 13, 1, 1, 5.57), (s * 16, 5.89, 2, 4.52)], coat)
    canine_head(pack, (0, 12.29, 11.33), 1.09, coat, patch, GOLD, 0)
    curve(pack, [(0, -8, -9, 2.13), (-9, -14.16, -14, 2.06), (-19, -14.34, -13, 1.7),
                 (-23, -11.01, -9.3, 1.22), (-23, -8, -6, .17)], patch)
    m.add(pack, rot=(6, -6, 0))


def hydra(m, ink):
    beast = Model()
    dark, scales = 0x07642C, 0x0BA037
    coil = [(15 * sin(.31 * j), -17.7 + j * .08, 12 * cos(.31 * j), 4.57) for j in range(24)]
    curve(beast, coil, dark, 9, ref=(0, 1, 0), streak=LIME)
    ball(beast, (0, -10, 0), (11.9, 13, 10.3), scales)
    for s in (0, -1, 1):
        h = 22 if not s else 12
        z = -2 if s else 5
        neck = [(3 * s, -11, z, 6.47), (8.77 * s, -4.31, z + .14, 4.63),
                (16.54 * s if s else 3, 1.77, z + .61, 4.16), (19 * s, h - 5.77, z + 1, 3.72),
                (16.23 * s, h, z + 2, 4.57)]
        curve(beast, neck, scales, 9, streak=LIME)
        plates(beast, neck[1:], (SUN, GOLD))
        x = 16.38 * s
        serpent_head(beast, (x, h, z + 3), 1.14 if not s else .94, scales, SUN, GOLD, (0, 28 * s, 0))
    for i in range(4):
        ball(beast, (0, -4 - 3 * i, 9.04), (6.69, 2.69, 2), GOLD if i % 2 else SUN, n=9, rings=4)
    m.add(beast, rot=(6, -4, 0))


def mimic(m, ink):
    grape, berry, brass = 0x342072, 0xA53354, 0xFFBE28
    monster = Model()
    # The chest's lid doubles as the upper jaw, rotating around the rear hinge.
    box = Model()
    box.box((0, -7.37, 0), (34, 12.76, 22.51), 0x50193C, 1.17)
    for k in range(3):
        y = -11.56 + 4.07 * k
        box.box((0, y, 0), (34.8, 3.99, 23.08), 0xAD384B if k == 2 else 0x93283F, .43)
    box.box((0, -13.86, 0), (35.46, 2.15, 23.99), NIGHT, .48)
    box.box((0, -1.52, 0), (35.63, 2.26, 24.07), HONEY, .43)
    box.box((0, -.29, .16), (34.12, 1.06, 22.96), 0x400929, .43)
    lid = Model()
    lid.box((0, 1.17, 0), (35.91, 2.36, 24.32), brass, .61)
    lid.box((0, .18, 0), (34.2, .77, 23.04), WINE, .21)
    for j in range(9):
        a = (j - 4) * tau / 20
        lid.box((0, 1.4 + 10.81 * cos(a), 10.54 * sin(a)), (34.07, 3.87, 3.78),
                berry if j % 2 else 0x8E254B, .42, (a * 360 / tau, 0, 0))
    for s in BOTH:
        x = s * 11
        box.box((x, -7.67, 0), (4.46, 13.07, 24.76), grape, .48)
        for j in range(2):
            for side in BOTH:
                bead(box, (x, -11 + 7.12 * j, 12.41 * side), 1.03, GOLD)
        lid.rod((s * 13, 2.21, 0), (s * 17.35, 2.21, 0), 11.04, grape, 18)
        lid.rod((s * 17, 2.21, 0), (s * 17.93, 2.21, 0), 7.06, NIGHT, 14)
        lid.rod((s * 17.82, 2.21, 0), (s * 18.58, 2.21, 0), 3.77, brass, 10)
        eye(lid, (6.42 * s, 6.81, 10.77), 2.11, WINE, GOLD)
        ball(lid, (s * 6.43, 9.8, 10.08), (5.38, 1.49, 2.08), grape, (0, 0, s * 22))
        curve(lid, [(s * 12.41, 8, 3, 2.47), (s * 16.12, 13, 5, 1.77),
                    (s * 17.54, 17.07, 4.12, .11)], IVORY, 8, streak=HONEY)
        ball(monster, (s * 16.71, -10, 4), (5.1, 6.81, 6.06), grape)
        claw_paw(monster, (s * 16, -15.67, 7.31), 4.73, grape, IVORY)
        monster.rod((s * 10, 0, -9.41), (s * 15, 0, -9.41), 2.15, brass, 8)
    for j in range(9):
        x = 3.65 * (j - 4)
        lid.rod((x, .22, 9.97), (x, -4.76 - 3.7 * (j in (1, 7)), 10), 1.79, IVORY, 7, .07)
        if abs(x) > 5:
            box.rod((x, -.32, 10.49), (x, 4.41 + j % 2, 10.94), 1.66, WHITE, 6, .13)
    box.box((0, -6.1, 11.87), (8.11, 8.76, 2.15), GOLD, .89)
    box.rod((0, -5, 12.77), (0, -5, 13.33), 1.59, WOOD, 9)
    box.box((0, -7.18, 13.16), (1.81, 3.33, .47), WOOD)
    monster.add(box)
    monster.add(lid, (0, 7.31, -3.33), (-40, 0, 0))
    monster.box((0, 5.52, -8.53), (28.13, 13, 5.14), 0x450C31, 1.42)
    curve(monster, [(0, 1, -4, 4.82), (.36, 2.1, 5, 4.74), (2.42, 4.17, 14, 3.92),
                    (6.38, 2.7, 17.38, 3.4), (8, -.71, 18.51, 2.04)], ROSE, 10, ref=(1, 0, 0), streak=PINK)
    m.add(monster, rot=(9, -18, 0))


def scarab(m, ink):
    beetle = Model()
    ball(beetle, (0, -4, 0), (10.62, 13.61, 7.72), NIGHT, n=15, rings=8)
    ball(beetle, (0, 3.31, 1.46), (9.84, 7.16, 7.38), TEAL, n=14, rings=7)
    for j in range(5):
        ball(beetle, (0, -3.1 - j * 2.58, -3.04), (9.63 - .81 * j, 2.61, 4.89),
             0x148A87 if j % 2 else TEAL)
    side = Model()
    ball(side, (4.14, -6.81, 4.73), (5.73, 10.81, 4.17), AQUA, (0, 0, -13))
    ball(side, (4.91, -6.47, 5.1), (4.61, 9.6, 4.53), 0x109A8D, (0, 0, -13))
    for j in range(5):
        curve(side, [(6.41, .7 - j, -2, 2.6), (14, 6 - j * 2, -1, 2.66),
                     (22, 13.5 - j * 3.88, 1, 2.79), (28.16, 20 - j * 4.64, 1.27, .27)],
              0xF6D354 if j != 2 else BLUE, 7, streak=SUN)
    curve(side, [(6.1, 1, 1.7, 1.43), (15.21, 8, 1.46, 1.38),
                 (21, 14.89, 2.4, 1.04), (26.13, 20.27, 2, .23)], BLUE)
    for j in range(3):
        curve(side, [(7, -1 - j * 3, -1, 1.41), (13.4, -3 - j * 4, 0, 1.45),
                     (12.15 + 2.54 * j, -10.31 - j * 4, -.6, 1.1), (15.91 + j * 1.5, -13 - 4.33 * j, 0, .19)],
              TEAL, 6, streak=AQUA)
    curve(side, [(3.37, 8.62, 0, 1.02), (7.29, 12.88, 0, 1.06), (6.84, 18, 1, .41)], GOLD)
    pair(beetle, side)
    ball(beetle, (0, 8, 0), (5.77, 4.68, 5.21), AQUA)
    for s in BOTH:
        eye(beetle, (s * 3.76, 9.25, 3.54), 1.24)
    beetle.ring((0, 16.1, 0), 6.61, 4.72, 2.51, GOLD, 18)
    ball(beetle, (0, 16.1, 0), (5.42, 5.42, 2.71), FLAME)
    star(beetle, (0, 16.1, 2.63), 2.66)
    beetle.ring((0, -6.73, 9), 4.63, 3.41, 1.31, GOLD, 12)
    ball(beetle, (0, -6.73, 9.33), (3.63, 3.63, 1.67), HONEY)
    m.add(beetle, rot=(4, -6, 0))


def sandworm(m, ink):
    worm = Model()
    crimson, scarlet = 0xA42928, 0xFD4C46
    ball(worm, (0, -15, 0), (24.17, 5.71, 16), TAN, n=14)
    for j in range(12):
        a = j * tau / 12
        ball(worm, (18 * cos(a), -13.71, 13 * sin(a)), (4.86, 3.22, 4.58),
             (BROWN, TAN, 0xF0B676)[j % 3], n=7, rings=4)
    curve(worm, [(5, -15, -6, 11.71), (8, -6, -7, 10.78), (8.74, 2, -5.11, 10.14),
                 (6.17, 8.31, -1, 10.92), (2, 12, 2.67, 11.18)], crimson, 14, ref=(1, 0, 0))
    for j in range(5):
        ball(worm, (7 + sin(j), -9 + j * 4.16, -5.02), (11.36, 5.21, 11.32),
             0xBC3236 if j % 2 else 0xDA3B3A, (0, 0, j * 6), 13, 6)
        ball(worm, (6, -10 + j * 3.34, 3), (8.02, 3.68, 4.81), 0xFCD6A4, n=11, rings=5)
    maw = Model()
    ball(maw, (0, 0, -2), (14.52, 14.6, 9.61), crimson, n=16, rings=8)
    maw.ring((0, 0, 5), 14.39, 11.7, 5.16, scarlet, 18)
    maw.rod((0, 0, 2), (0, 0, 7.7), 12.13, 0x4F0F24, 24)
    maw.rod((0, 0, 7.33), (0, 0, 8), 7.16, INK, 18)
    for ring, n in enumerate([19, 13]):
        for j in range(n):
            a = j * tau / n
            x, y = cos(a), sin(a)
            r = 6.56 if ring else 11.89
            maw.rod((x * r, y * r, 7.35), (x * r * .58, y * r * .58, 9.42 + 1.61 * (j % 2)),
                    .97 if ring else 1.83, WHITE if ring else IVORY, 6, .06)
    for s in BOTH:
        eye(maw, (s * 9.38, 10.53, .11), 2.11, INK, GOLD)
    worm.add(maw, (-2, 14.11, 1.62), (-7, -21, 1))
    m.add(worm, rot=(11, -5, 0))


def djinn(m, ink):
    mist, dusk = 0x83C9FA, 0x385697
    genie = Model()
    curve(genie, [(-12.2, -24, 0, .31), (-5, -22, -1, 1.7), (12, -20.61, -2, 2.84),
                  (15.27, -17.15, -3, 3.43), (11, -13.77, -1, 4.41),
                  (1.81, -12.42, 0, 5.73), (-2.3, -8, 0, 7.71), (0, 0, 0, 9)], dusk, 12, streak=SKY)
    ball(genie, (0, 2, 0), (16.1, 12.75, 9.77), mist, n=14, rings=8)
    genie.lathe([(-10, 9.16), (-9, 10.93), (-7, 11.72), (-6.2, 12.77)], [HONEY, GOLD, SUN], 16)
    ball(genie, (0, 14.5, 0), (10.77, 10.74, 10.23), mist, n=15, rings=8)
    for s in BOTH:
        genie.rod((s * 8.51, 15, .37), (s * 15, 19.8, -2), 3.63, mist, 7, .13)
        genie.ring((s * 11.47, 13.84, .67), 2.77, 1.71, 1.04, GOLD, 12)
        eye(genie, (s * 3.54, 16.86, 9.37), 1.02)
        ball(genie, (s * 3.92, 19.13, 8.12), (2.91, .81, .91), NIGHT, (0, 0, s * 11))
        ball(genie, (s * 14.33, 4, 1.64), (6.13, 6.94, 6.92), mist)
        y = 1.01 + s * 2.83
        curve(genie, [(s * 14, 5, 1, 5.33), (s * 16, y, 6.56, 4.42),
                      (s * 12, y, 11.3, 4.34), (-s * 7.62, y, 13.19, 3.51)], mist, 11,
              ref=(0, 1, 0), streak=ICE)
        genie.rod((-s * 1.43, y, 12.5), (-s * 5.68, y, 12.91), 4.73, GOLD, 12)
        ball(genie, (-s * 9.27, y, 12), (4.72, 4.03, 3.88), mist)
    ball(genie, (0, 12.66, 9.86), (5.17, 1.73, .82), NIGHT)
    ball(genie, (0, 13.39, 10.48), (4.13, .89, .51), WHITE)
    genie.rod((0, 23.32, 0), (0, 26.04, 0), 3.77, GOLD, 10)
    curve(genie, [(0, 25, 0, 2.63), (3, 30, -1, 2.43), (8.24, 28, -2, 2.11),
                  (13.5, 28, -3, 1.23), (16, 32.13, -2, .18)], BLUE, 9, streak=SKY)
    m.add(genie, rot=(6, -17, 0))


def thunderbird(m, ink):
    bird = Model()
    wing = Model()
    flight(wing, (2.91, 1.81, -1.6), 1.06, (0x073AA4, 0x0587FF, SKY), 20, 9)
    curve(wing, [(3, 2, 1.11, 1.47), (9, 11.21, 3.04, 1.21),
                 (12, 8.97, 4, 1.11), (18, 18, 3, .16)], SUN, 5)
    pair(bird, wing)
    ball(bird, (0, 0, 0), (7.31, 12.42, 6.97), BLUE, (-31, 0, 0))
    for j in range(-3, 4):
        petal(bird, (0, -4, 2), 20.47 - abs(j) * 2.46, 3.42, (NIGHT, BLUE, SKY),
              (10, 0, 180 + j * 12), 3.64)
    for s in BOTH:
        claw_paw(bird, (s * 4.21, -5.47, 6.02), 2.07, GOLD, INK)
    head = Model()
    ball(head, (0, 0, 0), (6.51, 6.36, 7.43), SKY)
    for s in BOTH:
        eye(head, (s * 4.12, 1.12, 5.41), 1.32, INK, WHITE)
        ball(head, (s * 4.19, 2.68, 5.74), (2.76, .94, .92), BLUE, (0, 0, 24 * s))
    beak(head, (0, -.38, 5.44), .99)
    bird.add(head, (2.29, 1.74, 8.86), (-4, 38, 0))
    m.add(bird, rot=(22, 22, -21))


def moonstag(m, ink):
    deer = Model()
    midnight, velvet = 0x211458, 0x332877
    ball(deer, (-2, -6, -1), (13.74, 7.08, 6.34), midnight, (0, 0, 8), 14, 7)
    curve(deer, [(5.41, -5, 0, 6.04), (7.62, 1.33, 0, 5.61), (6.62, 8.6, 0, 3.96),
                 (8.8, 12.4, 0, 3.47)], velvet, 10, streak=BLUE)
    deer.rod((-12, -4, 0), (-18, 1, 1), 2.73, midnight, 8, .19)
    for s in BOTH:
        for front in BOTH:
            x = 8 * front - 2
            ball(deer, (x, -8, 3.51 * s), (4.04, 5.94, 3.06), midnight)
            u = x - (4.14 if front < 0 else -1.7) + s * 1.78
            v = u + s * 2.07
            curve(deer, [(x, -8, s * 3.33, 2.74), (u, -15, s * 3.72, 1.57),
                         (v, -23.5, s * 3.76, .92), (v + .42, -25, s * 3.76, .97)], velvet, 8)
            deer.rod((v, -24.18, s * 3.76), (v + .81, -26.11, s * 3.76), 1.12, GOLD, 7, 1.74)
        for j in range(4):
            bead(deer, (-10.27 + j * 3.07, -4.32 + sin(j), s * 5.47 - .72), .61, GOLD)
    head = Model()
    ball(head, (0, 0, 0), (5.16, 5.86, 5.28), midnight)
    head.rod((0, -.72, 1.31), (0, -2.54, 8), 4.09, velvet, 9, 2.73)
    ball(head, (0, -2.35, 8), (2.61, 2.31, 1.43), INK)
    for s in BOTH:
        pointed_ear(head, (s * 3.87, 1.99, 0), 2.22, 6.9, midnight, BLUE, -s * 56)
        bead(head, (s * 3.84, .44, 3.41), (1.12, 1.28, 1.12), SUN)
    rack = Model()
    antler(rack, (2.3, 3, 0), .96, GOLD, SUN, 0)
    pair(head, rack)
    deer.add(head, (8.53, 12.96, 0), (0, 29, 0))
    # Biconvex harvest moon and a raised crescent between the antlers.
    ball(deer, (8.14, 24.21, -8), (13.18, 13.18, 2.67), 0xFBE460, n=24, rings=8)
    for s in BOTH:
        curve(deer, [(10.67, 34.06, -8 + s * 1.78, .24), (5, 33, -8 + s * 2, 1.21),
                     (.7, 28.04, -8 + s * 2, 2.06), (.29, 21.66, -8 + s * 2, 2.46),
                     (5.54, 16.46, -8 + s * 2, 1.21), (12.04, 14.69, -8 + s * 1.78, .26)], GOLD, 8)
    m.add(deer, rot=(5, 9, 0))


def leviathan(m, ink):
    sea = Model()
    scales, mint = 0x1B8394, 0xCEEFF5
    ball(sea, (0, -19.71, 0), (22.11, 4.81, 16.87), 0x4184AE, n=17, rings=6)
    for j in range(20):
        a = j * tau / 20
        ball(sea, (17.1 * cos(a), -17.1 + 1.26 * sin(j * 3), 12.11 * sin(a)),
             (4.31, 3.26 + .93 * cos(j), 4.69), (WHITE, mint, 0x83C8EB)[j % 3], n=8, rings=5)
    path = [(11, 3, -5, .59), (18.1, 1.22, -5, 2.62), (20, -4, -7, 3.54),
            (15, -9.92, -8, 4.39), (5, -12.46, -4, 5.76), (-3, -13.11, 1, 7.37),
            (-6, -7.02, 3, 7.31), (-5.27, .62, 4, 6.77), (1, 9.74, 4.1, 5.86),
            (.57, 16.31, 4.44, 4.97), (-4, 19.68, 5, 4.24)]
    curve(sea, path, scales, 12, streak=AQUA)
    plates(sea, path[5:], (mint, IVORY), -.69)
    for j, (x, y, z, r) in enumerate(path[5:-1]):
        if j:
            petal(sea, (x + 2, y, z - 1), r * 1.89, 2.42, (0x23487B, BLUE, SKY),
                  (0, -16, -72 + 9 * j))
    for s in BOTH:
        petal(sea, (-4, -6, 3 + s * 3), 14.2, 3.71, (0x23487B, BLUE, SKY), (s * 72, 0, s * 21))
        petal(sea, (12, 2.8, -5), 9.32, 2.54, (TEAL, SKY, ICE), (s * 17, 0, 62 + s * 29))
    serpent_head(sea, (-6, 19.33, 5), 1.06, 0x59B4B4, IVORY, GOLD, (9, -54, 0))
    crown(sea, (-6.11, 23.19, 5), 4.31, 5.87, AQUA)
    m.add(sea, rot=(9, 3, 0))


def sunlion(m, ink):
    lion = Model()
    ball(lion, (0, -4.33, 0), (15.91, 8.29, 7.1), GOLD, (0, 0, -9), 13, 7)
    for s in BOTH:
        for end in BOTH:
            x = end * 10 + s * 1.37
            ball(lion, (x, -7, s * 3.57), (5.57, 6.61, 4.33), GOLD)
            curve(lion, [(x, -8, s * 4, 3.47), (x + 2.76, -13, s * 4.56, 2.56),
                         (x + s * 2.71, -20, 4.84 * s, 1.83)], GOLD if s > 0 else HONEY, 8)
            x += s * 2.71
            ball(lion, (x - 1.82, -20.72, s * 4.84), (4.24, 2.39, 3.1), GOLD)
            for j in range(-1, 2):
                bead(lion, (x - 4, -21.66, 4.84 * s + 1.61 * j), (1.51, 1.11, 1.06), IVORY)
    feline_tail(lion, [(12, -4, 0, 1.82), (17.41, -3.02, 0, 1.52), (21.73, -9.22, 1, 1.46),
                       (26.17, -8.53, 2, 1.51), (27.16, -3, 2, 1.42)],
                [(27, -3.54, 2, 1.59), (26, .71, 2, 3.73), (27.78, 5.12, 1, 2.31),
                 (29.46, 9.04, 1, .22)], GOLD, FLAME, SUN)
    head = Model()
    ball(head, (0, 0, 0), (13.41, 14, 9.42), RUST, n=15, rings=8)
    for j in range(17):
        a = tau * j / 17
        x, y = cos(a), sin(a)
        h = 19.74 + 2.16 * sin(j * 2.57)
        curve(head, [(8 * x, 8 * y, 2, 4.41), (13.11 * x, 13.11 * y, 1, 3.58),
                     (16.33 * x - 1.87 * y, 16.33 * y + 1.87 * x, 0, 2.43), (h * x, h * y, -1, .06)],
              FLAME if j % 2 else 0xE64A11, 7, streak=GOLD)
    for j in range(12):
        a = tau * j / 12
        x, y = cos(a), sin(a)
        curve(head, [(3 * x, 3 * y, -8, 2.87), (10 * x, 10 * y, -5.87, 3.73),
                     (14 * x - 1.67 * y, 14 * y + 1.67 * x, -7, 2.23),
                     (17.8 * x, 17.8 * y, -7.2, .17)], 0xDE4511, 7, streak=FLAME)
    ball(head, (0, 0, 5.5), (10.12, 10.84, 8.87), GOLD, n=13, rings=7)
    for s in BOTH:
        ball(head, (s * 8, 7, 6), (3.95, 4, 2.94), HONEY)
        ball(head, (s * 8, 7, 7.52), (2.76, 2.86, 2.43), RUST)
        eye(head, (s * 5.29, 2.86, 12.67), 1.93)
        ball(head, (s * 3.18, -2.54, 13.01), (4.87, 3.94, 4.72), IVORY)
    ball(head, (0, -.96, 16.87), (2.71, 1.86, 1.83), WOOD)
    lion.add(head, (-10, 6.3, 1), (1, -57, 0))
    m.add(lion, rot=(5, 13, 0))


def starwhale(m, ink):
    midnight, blue = 0x172957, 0x335080
    whale = Model()
    body = [(-28, .1, 3.4, 4.1), (-24, .81, 6.38, 8.57), (-17, 1, 8.56, 11.36),
            (-8, 1.19, 9.53, 12.06), (1.8, 1.34, 8.09, 9.63), (9.56, 1, 4.83, 5.13),
            (17, 2.6, 2.31, 3.31), (22.23, 6.67, 1.76, 2.21)]
    for i, (x, y, h, w) in enumerate(body):
        row = [(x, y + h * cos(j * tau / 16), w * sin(j * tau / 16)) for j in range(16)]
        if i:
            for j in range(16):
                k = min(j, 17 - j)
                color = blue if k < 4 else midnight
                if 7 <= j <= 10 and i < 6:
                    color = 0xD0D1DD
                whale.face([last[j-1], last[j], row[j], row[j-1]], color)
        else:
            whale.face(row[::-1], blue)
        last = row
    whale.face(row, midnight)
    for s in BOTH:
        pupil = Model()
        eye(pupil, (0, 0, 0), 1.64)
        whale.add(pupil, (-18.74, 1.27, s * 10.94), (0, 0 if s > 0 else 180, 0))
        curve(whale, [(-28.14, -1.24, .1, .49), (-23.46, -1.01, 8.58 * s, .53),
                      (-15.86, -2.74, 10.67 * s, .29)], INK, 6, ref=(0, 1, 0))
        flipper = Model()
        curve(flipper, [(-9, -1, 7, 3.93), (-5, -5, 12, 4.38), (3, -9, 18, 3.43),
                        (11, -11, 20.23, .22)], blue, 8, streak=GOLD)
        curve(flipper, [(-6, -7, 12, 1.71), (1.77, -11.47, 17.91, 1.63),
                        (11.14, -10.91, 20.31, .21)], GOLD, 7)
        curve(flipper, [(21.79, 6.33, 0, 2.31), (24, 8.61, 5.74, 3.15), (28, 12, 11, .29)],
              blue, 8, streak=GOLD)
        if s == 1:
            whale.add(flipper)
        else:
            for face, c in zip(flipper.faces, flipper.inks):
                whale.face([(flipper.points[i][0], flipper.points[i][1], -flipper.points[i][2])
                            for i in reversed(face)], c)
        for x, y, z, size in [(-13.67, 6.03, 9.44, 1.23), (-5, 3.86, 10.8, 1.58),
                              (1.13, .29, 9.66, 1.41), (7.09, 3.01, 6.32, .97)]:
            star(whale, (x, y, s * z), size)
    for x, r, y in [(-20, 8.77, -5.89), (-16, 10.27, -6.93), (-12, 11.31, -7.93), (-8, 11.71, -8.22)]:
        curve(whale, [(x, y + 3.57, -r * .77, .38), (x + 1, y + .63, -r * .34, .37),
                      (x + 1.44, y, 0, .4), (x + 1, y + .63, r * .34, .37),
                      (x, y + 3.57, r * .77, .38)], 0x83A1CB, 6, ref=(1, 0, 0))
    for i in range(8):
        a = tau * i / 8
        star(whale, (-8 + 6.31 * sin(a), 9.74 - abs(1.83 * cos(a)), 5.84 * cos(a)), 1.23)
    for x, y, z, size in [(-18.28, 16, 1, 2.51), (-3, 19, -3.14, 3.63),
                          (13.78, 14.35, 2.86, 1.96), (25.33, -7, 0, 3.14)]:
        star(whale, (x, y, z), size)
    m.add(whale, rot=(16, 9, 0))


def ouroboros(m, ink):
    serpent = Model()
    # Continuous ring with a taper under the jaw, gold ventral plates, and
    # raised enamel scales following the body around both faces.
    count = 40
    for j in range(count + 1):
        a = j * tau / count + tau / 2
        r = 2.36 + 4.74 * min(1, j / 10)
        x, y = 20.12 * cos(a), 20.12 * sin(a)
        ring = [((20.12 + r * cos(k * tau / 14)) * cos(a), (20.12 + r * cos(k * tau / 14)) * sin(a),
                 -r * sin(k * tau / 14)) for k in range(14)]
        if j:
            for k in range(14):
                tint = GOLD if 6 <= k <= 9 else 0x087326
                if j % 2:
                    tint = HONEY if 6 <= k <= 9 else 0x086128
                serpent.face([prev[k-1], prev[k], ring[k], ring[k-1]], tint)
        else:
            serpent.face(ring[::-1], GOLD)
        prev = ring
        if j >= 3 and j % 2:
            scale = Model()
            for s in BOTH:
                ball(scale, (20.12 + r * .27, 0, s * r * .88), (.57 * r, 4.12, 1.39),
                     0x29BE39, (0, s * 14, 0), 6, 4)
                bead(scale, (20.12 - r * .66, 0, s * r * .67), (1.04, 2.49, .87), SUN)
            bead(scale, (20.12 + r, 0, 0), (1.32, 4.51, 2.75), 0x18892C)
            serpent.add(scale, rot=(0, 0, a * 360 / tau))
    serpent.face(ring, PINE)
    head = Model()
    ball(head, (0, 0, 0), (8.76, 10.37, 8.42), 0x11A82A, n=13, rings=8)
    ball(head, (0, -5, 2.7), (6.33, 7.21, 6.41), 0x32C734)
    for s in BOTH:
        ball(head, (s * 4.36, 1.53, 6.46), (3.47, 3.96, 2.73), IVORY)
        eye(head, (s * 4.31, 1.29, 8.33), 2.23, WINE)
        ball(head, (s * 4.66, 4.5, 7.64), (4.38, 1.24, 1.43), GREEN, (0, 0, s * 21))
        bead(head, (s * 2.67, -6.53, 8.29), (.67, .88, .66), PINE)
        head.rod((s * 3.21, -8.84, 5.36), (s * 2.37, -14.51, 3.68), 1.24, IVORY, 7, .06)
    star(head, (0, 6.43, 5.92), 2.21)
    serpent.add(head, (-19.9, 2.33, .31), (-9, -12, 17))
    m.add(serpent, rot=(0, -4, 8))


def build(m, index, ink):
    builders = (
        jackalope, griffin, axolotl, yeti, unicorn,
        kraken, basilisk, mantis, manta, kitsune,
        gargoyle, phoenix, pegasus, cerberus, hydra,
        mimic, scarab, sandworm, djinn, thunderbird,
        moonstag, leviathan, sunlion, starwhale, ouroboros,
    )
    builders[index](m, ink)
