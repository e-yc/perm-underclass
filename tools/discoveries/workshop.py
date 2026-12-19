"""The four middle trays of regular prints. Units are miniature millimetres, +Z facing the player."""

from math import cos, sin, radians
from finish import stamp

N, K, S, A, W = 0x20314E, 0x221B2D, 0x849AC1, 0xC9DDFA, 0xFFFAFA
P, C, F, H, B = 0xFFEBC6, 0xFFC974, 0xEA9132, 0xB35423, 0x6C3423
G, Y, R, D, J = 0xFFBC27, 0xFFE364, 0xEF3043, 0x921733, 0xFF5095
T, E, L, I, M = 0x19C3B4, 0x188664, 0x7BCE3A, 0x135361, 0x99EED3
U, V, X, Z, Q = 0x345FC7, 0x4BBAF6, 0x9151BC, 0xCE93ED, 0x512D87
RAIN = (R, F, Y, L, V, U, X)
SIDES = (-1, 1)


def build(m, i, ink):
    def box(x, y, z, w, h, d, c, b=0, rot=0):
        m.box((x, y, z), (w, h, d), c, b, (0, 0, rot))

    def ball(x, y, z, w, h, d, c, rot=0):
        m.ball((x, y, z), (w, h, d), c, 10, 6, (0, 0, rot))

    def peg(x, y, z, r, d, c, n=12):
        m.rod((x, y, z), (x, y, z + d), r, c, n)

    def rod(a, b, r, c, end=None):
        m.rod(a, b, r, c, 8, end)

    def curve(c, r, *points):
        m.path(points, r, c, 7)

    def arc(x, y, z, r, start, stop, t, c):
        a = [radians(start + (stop - start) * k / 12) for k in range(13)]
        curve(c, t, *[(x + r * cos(v), y + r * sin(v), z) for v in a])

    def foot(y, w, h, d, c):
        box(0, y, 0, w, h, d, c, 1)
        box(0, y - h * 0.5, 0, w + 5, 2, d + 4, c, 0.65)

    def leaves(x, y, z, s=1, c=L):
        for j in SIDES:
            ball(x + 4 * s * j, y + 3 * s, z, 6 * s, 2.7 * s, 3 * s, c, 31 * j)

    def portrait(x, y, z, w, h, c=B, crop=None):
        box(x, y, z, w, h, 2.4, c, 0.65)
        box(x, y, z + 1.2, w - 1.7, h - 1.7, 0.65, P)
        if crop:
            stamp(m, ink, (x, y, z + 1.6), w - 2.6, h - 2.6, crop)
        else:
            box(x, y, z + 1.6, w * 0.69, h * 0.68, 0.3, V)
            ball(x, y + 1, z + 1.9, w * 0.18, h * 0.2, 0.45, B)
            ball(x, y + 0.4, z + 2, w * 0.14, h * 0.15, 0.55, C)
            ball(x, y - h * 0.2, z + 2, w * 0.26, h * 0.13, 0.55, R)

    def book(x, y, z, w, h, d, c, pages=P, mark=True):
        # Hard covers and a rounded spine around a real block of pages.
        box(x, y, z, w - 1.5, h - 2, d - 2, pages, 0.55)
        for j in SIDES:
            box(x, y + j * (h / 2 - 0.75), z, w, 1.5, d, c, 0.48)
        box(x - w / 2 + 1, y, z, 3, h, d, c, 1.2)
        for j in (-0.13, 0.17):
            box(x + 0.6, y + h * j, z + d / 2 - 0.9, w - 3, 0.44, 0.36, C)
            box(x + w / 2 - 0.8, y + h * j, z, 0.4, 0.44, d - 2, C)
        if mark:
            box(x - w * 0.19, y - 2, z + d / 2 + 0.3, 4, 6, 1.2, D)

    def spread(y, c):
        for j in SIDES:
            box(13 * j, y, 0, 27, 2, 32, c, 0.6)
            box(13 * j, y + 2, 0, 24, 3, 30, C, 0.6)
            box(12 * j, y + 4, 0, 23, 2.5, 29, P, 0.7, -j * 4)
            for k in range(5):
                box(12 * j, y + 5.27, 8 - k * 4, 15, 0.25, 0.65, 0xD59760, 0, -j * 4)
        box(0, y, 0, 4, 4, 33, c, 1)

    def loaf(x, y, z, w, h, d):
        box(x, y, z, w, h, d, H, min(w, h, d) * 0.23)
        box(x, y + h * 0.22, z, w + 1, h * 0.54, d + 0.3, F, h * 0.21)
        box(x, y, z + d / 2, w * 0.86, h * 0.86, 1.5, C, 0.66)
        for a, b in ((-0.17, 0.2), (0.22, -0.19), (0.1, 0.08), (-0.07, -0.24)):
            ball(x + w * a, y + h * b, z + d / 2 + 0.8, w * 0.049, h * 0.054, 0.3, F)
        for k in (-1, 0, 1):
            m.box((x, y + h * 0.493, z + k * d * 0.22), (w * 0.6, 0.8, 1.6), C, 0.3, (0, 22, 0))

    def face(x, y, z, c=K):
        for j in SIDES:
            box(x + 5 * j, y + 1, z, 1.7, 2.8, 1.1, c, 0.35)
        curve(c, 0.65, (x - 3, y - 2, z), (x - 1, y - 3.4, z), (x + 1, y - 3.4, z), (x + 3, y - 2, z))

    def cross(x, y, z, c):
        box(x, y, z, 10, 3.4, 2.5, c, 0.25)
        box(x, y, z + 0.05, 3.4, 10, 2.5, c, 0.25)

    def buttons(x, y, z, c=R):
        for a, b in ((-4, 0), (4, 0), (0, 4), (0, -4)):
            peg(x + a, y + b, z, 1.85, 2, c)

    def pot(body, rim, white=None, neck=9):
        # The return at the rim goes down inside the vessel.
        m.lathe(
            [
                (-27, 10),
                (-25, 11),
                (-23, 10),
                (-18, 14),
                (-8, 18),
                (0, 17),
                (7, 14),
                (12, neck),
                (19, neck),
                (23, neck + 3),
                (25, neck + 3.6),
                (26, neck + 2),
                (26, neck),
                (23, neck - 2),
                (13, neck - 2),
            ],
            [rim, rim, body, body, body, body, body, white or body, body, rim, white or rim, rim, body, N],
        )

    def handles(c, d=2):
        for j in SIDES:
            curve(
                c, d, (10 * j, 15, 0), (18 * j, 18, 0), (23 * j, 15, 0), (24 * j, 9, 0), (21 * j, 4, 0), (16 * j, -4, 0)
            )

    def laptop(c, screen, keys, loaves=False):
        box(0, 5, -6, 43, 31, 6, c, 2.3)
        box(0, 5, -2.6, 37, 25, 1.5, screen, 0.65)
        box(0, -11, 5, 45, 4, 30, c, 1.2)
        rod((-20, -9, -5), (20, -9, -5), 2, N)
        for row in range(4):
            for col in range(9):
                box(4.2 * (col - 4), -8.9, 1 + row * 3.6, 3.6, 1.2, 2.9, keys, 0.3)
        box(0, -8.9, 16, 12, 0.45, 4.7, keys, 0.2)
        for j in SIDES:
            box(22 * j, -11, 0, 1.4, 1.25, 4, N)
        if loaves:
            face(0, 4, -1.7, H)
            for j in SIDES:
                loaf(6 * j, 21, -6, 10, 7, 6)

    def wing(x, y, z, j):
        for k in range(3):
            u = y + 5 * k
            ball(x + 5 * j, u, z, 8, 2.6, 3, H, 30 * j)
            ball(x + 6 * j, u + 0.9, z + 1, 7, 1.9, 2, F, 30 * j)

    def brush(a, b, c):
        x, y, z = b
        rod(a, b, 2, H, 2.4)
        rod((x, y - 2, z), (x, y + 2, z), 2.6, A)
        ball(x, y + 4, z, 3.3, 4, 3.3, B)
        rod((x, y + 5, z), (x + 2, y + 10, z), 3, c, 0)

    def reel(x, y, z, r, c):
        peg(x, y, z, r, 4, c, 20)
        for k in range(5):
            a = radians(k * 72)
            peg(x + r * 0.61 * sin(a), y + r * 0.61 * cos(a), z - 0.1, r * 0.228, 4.3, K, 8)
        peg(x, y, z + 4, r * 0.12, 1, S)

    def speech(x, y, z, r, depth, c, j):
        ball(x, y, z, r, r * 0.79, depth, c)
        m.poly(
            [(x + j * r * 0.49, y - r * 0.48), (x + j * r * 0.3, y - r * 0.7), (x + j * r * 0.86, y - r * 1.05)],
            z - 2,
            z + 2,
            c,
        )

    if i == 64:  # Family Loaf
        loaf(4, 0, -4, 29, 31, 39)
        face(4, 0, 12, H)
        box(-6, -8, 20, 25, 24, 4, F, 1.85, -13)
        box(-6, -8, 22, 22, 21, 1.4, C, 0.6, -13)
        face(-6, -8, 23, H)
        m.box((-15, -15, 34), (25, 3, 24), H, 1, (0, -18, 0))
        m.box((-15, -13, 34), (22, 1.6, 21), C, 0.66, (0, -18, 0))
        for x, z in ((-8, 35), (-12, 30), (-20, 39)):
            ball(x, -12, z, 1, 0.53, 1, F)

    elif i == 65:  # Pop-Up Story
        spread(-13, N)
        box(0, -1, 0, 19, 14, 15, 0xE3B978, 0.35)
        for j in SIDES:
            box(5 * j, 9, 0, 16, 3, 19, D, 0.75, -j * 42)
            box(5 * j, -1, 7.8, 4, 5, 1.4, P)
            box(5 * j, -1, 8.5, 3, 4, 0.5, V)
            rod((14 * j, -8, 0), (14 * j, 4, 0), 1.4, B)
            for h in (3, 9):
                rod((14 * j, h - 5, 0), (14 * j, h + 8, 0), 5, E, 0)
            ball(j * 10, -6, 7, 5, 3, 5, L)
            box(0, 5, j * 7.4, 10, 9, 1, 0xE3B978, 0, 45)
        box(0, -4, 8, 4, 9, 1.4, H)
        box(-6, 11, -3, 3.5, 8, 4, H, 0.35)
        for k in range(3):
            box(0, -7.2, 10 + 2 * k, 4, 0.3, 1.6, F)

    elif i == 66:  # Heirloom
        pot(0xFFF0F5, 0xAC5F8A, 0xFFDFEE)
        handles(G, 1.55)
        for k in range(12):
            a = radians(30 * k)
            ball(13 * sin(a), 9, 13 * cos(a), 2.7, 2.7, 2.7, J)
            ball(14.5 * sin(a), 9, 14.5 * cos(a), 1.5, 1.5, 1.5, P)
        peg(0, -5, 15, 9, 3.4, G, 20)
        peg(0, -5, 18, 7.9, 1, B)
        stamp(m, ink, (0, -5, 19.1), 12.5, 12.5, (26, 28, 38, 40))

    elif i == 67:  # Talking Picture
        box(0, 0, 0, 54, 38, 19, B, 3)
        box(0, 0, 9.5, 50, 33, 2, H, 0.7)
        portrait(-9, 0, 11, 27, 27, G, (10, 24, 33, 46))
        box(15, 4, 11, 14, 19, 2, C, 0.6)
        for x in range(5):
            for y in range(6):
                peg(10 + 2.5 * x, -2 + 2.5 * y, 12, 0.8, 0.4, B, 6)
        for j in SIDES:
            peg(15 + 4 * j, -10, 12, 2.4, 2, G)
            box(15 * j, -19, 0, 5, 3, 11, K)
        for y in (-6, 6):
            rod((26, y, 0), (29, y, 0), 3, G)
            box(0, y, -9.5, 34, 1.5, 1, K)

    elif i == 68:  # Family Tree
        foot(-22, 23, 5, 17, P)
        curve(B, 2, (0, -21, 0), (0, -5, 0), (-4, 6, 0), (-5, 17, 0), (0, 25, 0))
        for j in SIDES:
            curve(H, 1.3, (0, -6, 0), (10 * j, 3, 0), (14 * j, 15, 0), (17 * j, 22, 0))
            curve(H, 1.2, (10 * j, 3, 0), (20 * j, 7, 1), (25 * j, 13, 1))
            for x, y in ((21, 8), (14, 15), (16, 21), (4, 15)):
                rod((j * x, y, 0), (j * (x + 5), y + 5, -3), 1, H, 0.32)
            rod((16 * j, 4, 0), (16 * j, -2, 0), 0.6, G)
            rod((0, -15, 0), (j * 7, -20, 3), 2, B, 0.7)
        rod((-5, 19, 0), (6, 19, 0), 1, H)
        for x, y in ((-16, -5), (16, -5), (1, 12)):
            peg(x, y, -1, 6, 3, H)
            peg(x, y, 2, 5, 0.5, C)
            portrait(x, y, 3, 7, 8, P)

    elif i == 69:  # Growing Up
        box(0, -18, 0, 29, 18, 13, M, 2)
        for z, r, c in ((6, 8, E), (8, 6, A), (10, 5, N), (12, 3, K)):
            peg(2, -18, z, r, 2, c)
        box(-8, -14, 7, 5, 2, 1, E)
        curve(B, 2.7, (-3, -10, 0), (4, -5, 1), (-2, 2, 0), (0, 12, 0))
        for x, y, z in ((-11, 9, 0), (11, 10, 1), (0, 18, 0), (-6, 15, -3), (8, 16, -4)):
            rod((0, 2, 0), (x, y, z), 1.8, B)
            ball(x, y, z, 10, 7, 8, E)
            ball(x - 1, y + 4, z, 8, 4, 7, L)
        for x, y in ((-14, 8), (7, 10), (-1, 19), (14, 5), (-7, 14)):
            portrait(x, y, 9, 7, 7, P)

    elif i == 70:  # Fossil Flash
        ball(2, -1, -1, 19, 18, 16, H)
        box(-6, 5, 7, 30, 17, 25, H, 6)
        box(-13, 1, 13, 25, 10, 20, 0xAC4726, 4)
        box(-10, -6, 10, 21, 4, 20, K)
        box(-10, -10, 12, 25, 6, 20, H, 2)
        box(-14, -5, 26, 18, 0.8, 19, P)
        box(-14, -4.5, 24, 14, 0.3, 12, E)
        for j in SIDES:
            ball(9 * j, 9, 15, 3.3, 3.3, 3, K)
            ball(j * 9 - 0.4, 10, 18, 1, 1, 0.6, W)
            peg(-13 + j * 6, 2, 22, 1.6, 1.4, B)
            ball(j * 11, -15, 1, 6, 5, 8, H)
        for x in (-20, -15, -10, -5):
            rod((x, -3, 20), (x, -6, 20), 1.6, P, 0)
        for y, z in ((14, 9), (17, 1), (14, -8), (8, -15)):
            rod((0, y, z), (0, y + 7, z - 1), 4, P, 0)
        rod((7, -8, -6), (29, -8, -14), 8, H, 0)

    elif i == 71:  # Photo Quest
        box(0, 0, 0, 50, 49, 10, Z, 2)
        box(0, -23, 0, 51, 5, 12, Q, 1)
        for k in range(16):
            x, y = 11 * (k % 4 - 1.5), 15 - 11 * (k // 4)
            box(x, y, 5, 9.6, 9.6, 1.6, Y if k > 11 else X, 0.6)
            if k in (0, 2, 4, 5, 7, 8, 9, 10, 12, 13):
                a, b = 7 + k % 4 * 11, 9 + k // 4 * 11
                stamp(m, ink, (x, y, 6), 7.9, 7.9, (a, b, a + 8, b + 8))
        for j in range(5):
            box(0, j * 3, -5, 25, 1.4, 0.5, Q)

    elif i == 72:  # Family Records
        box(0, 0, 0, 42, 53, 12, D, 1)
        box(0, 0, 5.9, 38, 49, 1, P)
        portrait(-2, 12, 7, 17, 14, G, (27, 23, 38, 31))
        for k in range(4):
            box(20, 18 - k * 11, 0, 3, 3, 11, G)
        peg(5, -10, 6, 8, 2.8, D)
        peg(5, -10, 8.8, 6, 1, R)
        m.ring((5, -10, 10), 4, 3.1, 1, D)
        for j in SIDES:
            box(15, 21 * j, 6, 10, 3, 2, G)
            box(18, 18 * j, 6, 3, 9, 2, G)

    elif i == 73:  # Family Matinee
        box(-3, -7, 0, 36, 21, 17, R, 2)
        portrait(-9, -7, 9, 17, 14, G, (12, 40, 25, 51))
        for k in range(5):
            box(6, -11 + k * 2, 9, 6, 1, 1, B)
        for j in SIDES:
            rod((j * 7, 0, 0), (j * 10, 9, 0), 2, B)
            reel(j * 10 - 3, 10 + j * 2, 1, 9 + j, S)
            reel(j * 10 - 3, 10 + j * 2, -5, 9 + j, S)
        for a, b, r, c in ((14, 19, 6, B), (19, 26, 8, G), (26, 28, 9, H), (28, 29, 7, V)):
            rod((a, -5, 0), (b, -5, 0), r, c)

    elif i == 74:  # Picture Disc
        m.ring((0, 0, 0), 27, 6, 4, V)
        for k in range(6):
            m.ring((0, 0, 0), 25 - 2 * k, 24 - 2 * k, 4.5, Z if k % 2 else A)
        peg(0, 0, -3, 12, 6, X)
        peg(0, 0, 3, 10, 0.4, J)
        stamp(m, ink, (0, 0, 3.6), 16, 15, (24, 25, 40, 40))

    elif i == 75:  # Photo Dictionary
        box(0, 0, 0, 38, 45, 10, H, 1.3)
        box(1, 1, 5, 36, 43, 2, F, 0.8)
        for k, c in enumerate((F, L, V, Z)):
            box(20, 15 - k * 9, 0, 6, 8, 6, c, 1)
            rod((-21, 14 - k * 10, -6), (-21, 14 - k * 10, 7), 1, S)
            box(-18, 14 - k * 10, 6, 7, 2, 2, S, 0.5)
        portrait(3, 7, 6, 15, 14, W)
        portrait(-3, 10, 8, 15, 14, W, (14, 18, 28, 30))
        peg(8, -10, 6, 6.5, 2, V)
        ball(6, -9, 8, 2.5, 4, 1, L, 15)
        speech(8, 22, 7, 5, 2, A, 1)

    elif i == 76:  # Seed Library
        box(0, 0, 0, 45, 40, 32, E, 1.5)
        for j in SIDES:
            box(10 * j, 9, 16, 19, 16, 2, I)
            portrait(10 * j, 9, 18, 14, 12, G, (27, 23, 37, 32))
            leaves(10 * j, 8, 20, 0.5)
            peg(10 * j, 10, 20, 2, 1, J)
        box(0, -9, 22, 38, 4, 25, B)
        box(0, -6, 33, 39, 13, 4, E, 0.6)
        for k in range(5):
            ball((k - 2) * 6, -5, 24, 3.5, 4, 4, C, 20)
        portrait(0, -6, 36, 17, 9, G, (30, 44, 43, 51))

    elif i == 77:  # Ice Age Selfie
        box(0, 0, 0, 38, 41, 9, A, 2, -9)
        box(0, 3, 5, 34, 33, 1.5, W)
        stamp(m, ink, (0, 3, 6), 31, 30, (14, 10, 50, 43))
        for x, y in ((-16, -18), (14, -27), (-9, -25), (3, -20)):
            rod((x, -13, 1), (x, y - 6, 1), 3, A, 0)

    elif i == 78:  # Royal Cameo
        ball(0, -10, 3, 16, 6, 14, G)
        ball(0, -9.2, 3, 15, 5.5, 13, P)
        for j in range(9):
            a = radians(j * 20 + 10)
            rod((0, -10, -7), (17 * cos(a), -8 + 18 * sin(a), -7), 5, 0xE5D9FE, 3.8)
            rod((0, -10, -3), (17 * cos(a), -8 + 18 * sin(a), -3), 0.8, G)
        ball(0, -2, 5, 6, 6, 6, T)
        box(0, 2, 5, 13, 2, 9, G, 0.65)
        for j in (-1, 0, 1):
            rod((4 * j, 2, 5), (4 * j, 6, 5), 2, G, 0)
        face(0, -1, 10, I)

    elif i == 79:  # Cloud Album
        for j in SIDES:
            ball(j * 15, -4, 0, 12, 12, 9, A)
            ball(j * 12, 6, 0, 9, 10, 7, A)
            box(j * 12, -18, 0, 6, 9, 6, S, 0.75)
            box(j * 12, -19, 3, 2, 4, 1, N)
        ball(1, 9, -1, 13, 14, 10, A)
        box(0, -4, 0, 41, 22, 14, A, 5)
        portrait(0, -3, 10, 31, 21, W, (18, 26, 46, 43))

    elif i in (80, 97, 98, 101):  # Lobed wooden painter's palettes
        wood = P if i == 97 else 0xC88447 if i in (98, 101) else C
        # Open thumb bore and a curved outer rail.
        m.ring((-11, -9, 0), 11, 4, 6, wood)
        ball(2, 6, 0, 21, 13, 3.9, wood, 12)
        ball(11, -5, 0, 11, 13, 3.8, wood, -30)
        if i != 97:
            for k, c in enumerate((D, R, L, V, F)):
                a = radians(150 - 49 * k)
                ball(16 * cos(a), 14 * sin(a), 3.1, 4, 3.5, 2, c)
        if i == 80:
            for x, y in ((-9, -3), (0, 7), (6, -6), (-4, 3)):
                ball(x, y, 3.9, 1.6, 1.3, 0.6, P)
        elif i == 97:
            # The cutout becomes an eye socket. A hinged jaw, horns and teeth.
            for j in SIDES:
                rod((-13, -2, 5 * j), (-26, 10, 6 * j), 3, P, 0)
                rod((-12, -14, 3 * j), (-30, -19, 4 * j), 5, P, 2)
                rod((-10, -20, 4 * j), (-26, -23, 4 * j), 3, T, 1)
            for x in (-25, -20, -15):
                rod((x, -18, 4), (x, -21, 4), 1.3, P, 0)
            for k, c in enumerate((F, Y, L, V, X)):
                a = radians(130 - 42 * k)
                peg(3 + 14 * cos(a), 3 + 13 * sin(a), 3, 2.9, 2, c)
        elif i == 98:
            peg(0, 0, 2, 7, 5, Q)
            brush((0, 0, 6), (0, 18, 6), L)
            ball(0, 22, 6, 1, 3, 3.5, V)
        else:
            # Double-cutaway body and a fretted diagonal neck.
            ball(12, 10, 0, 12, 7, 4, J, 45)
            rod((4, 4, 0), (33, 33, 0), 3, T)
            box(34, 34, 0, 7, 10, 5, J, 1, -45)
            for d in (-1, 0, 1):
                rod((-6 + d, -6 - d, 4), (34 + d, 34 - d, 3), 0.3, P)
                box(33 + d * 2, 33 + d * 2, 0, 3, 13, 2, G, 0.3, -45)
            box(-6, -6, 4, 9, 3, 3, T, 0.45, -45)

    elif i == 81:  # Breadtime Stories
        book(0, 0, 0, 34, 16, 43, H)
        box(0, 8, 0, 34, 7, 43, F, 3.2)
        ball(0, 10, 0, 16, 4, 20, C)
        for k in (-1, 0, 1):
            m.box((0, 14, 8 * k), (17, 1, 3), P, 0.44, (0, 24, 0))
        box(-6, -6, 22, 6, 12, 1.6, R)

    elif i == 82:  # Flour Vase
        pot(0xB9571E, H, C, 8)
        handles(0xAC4920, 2.35)
        for j in range(5):
            a = 72 * j

            def wheat(x, y, z):
                return (cos(radians(a)) * x + sin(radians(a)) * z, y, -sin(radians(a)) * x + cos(radians(a)) * z)

            rod(wheat(0, -16, 17), wheat(0, 7, 17), 0.9, C)
            for y in (-10, -4, 2):
                for side in SIDES:
                    rod(wheat(0, y, 17), wheat(5 * side, y + 6, 17), 1.65, C, 0.3)

    elif i == 83:  # Breadcast
        foot(-24, 17, 3, 12, T)
        rod((0, -24, 0), (0, -12, 0), 2, I)
        curve(T, 1.9, (-16, 4, 0), (-16, -8, 0), (-10, -14, 0), (10, -14, 0), (16, -8, 0), (16, 4, 0))
        rod((0, -11, 0), (0, 8, 0), 8, T, 11)
        peg(0, -4, 9, 3, 1.5, R)
        ball(0, 11, 0, 14, 14, 13, F)
        peg(0, 12, 10, 8, 3, H)
        for k in range(-2, 3):
            box(k * 3, 12, 13, 0.85, 13, 1, G)
            box(0, 12 + k * 3, 13, 13, 0.85, 1, G)

    elif i == 84:  # Toast of the Town
        foot(-24, 24, 5, 17, D)
        box(0, -24, 9, 13, 3, 0.8, Y)
        ball(0, 1, 0, 8, 23, 8, F)
        for k in (-1, 0, 1):
            ball(0, 2 + 8 * k, 7, 6, 1.6, 1.5, C, 42)
        for j in SIDES:
            curve(S, 1, (0, -20, 6), (9 * j, -13, 5), (14 * j, -3, 2))
            for k in range(3):
                ball((6 + 3 * k) * j, -15 + 5 * k, 5, 2, 5, 1.7, A, 41 * j)

    elif i == 85:  # Doughsaurus
        ball(0, 0, 0, 17, 12, 11, C)
        ball(-17, -4, 2, 8, 6, 7, F)
        peg(-18, -4, 8, 1.4, 1, K)
        for x in (-10, 8):
            for j in SIDES:
                ball(x, -9, 8 * j, 4, 6, 4, F)
        for k in range(7):
            a = radians(26 + k * 20)
            rod((14 * cos(a), 10 * sin(a), 0), (21 * cos(a), 19 * sin(a), 0), 4, H, 0)
            ball(12 * cos(a), 7 * sin(a), 6, 1.5, 3, 1.8, H, 20 * k)
        curve(F, 2.7, (11, -3, 0), (20, -6, 0), (25, -2, 0), (24, 4, 0))

    elif i == 86:  # Extra Loaf
        box(0, 1, 0, 46, 20, 12, C, 5)
        for j in SIDES:
            ball(j * 17, -3, 0, 9, 12, 7, G, -j * 24)
            box(15 * j, 11, 0, 9, 3, 7, H, 0.6)
            box(j * 3, -5, 6, 4, 1.5, 1, H, 0.4)
        cross(-14, 2, 7, B)
        buttons(14, 1, 7)

    elif i == 87:  # Burden of Proof
        foot(-23, 19, 4, 12, H)
        rod((0, -22, 0), (0, 20, 0), 2.6, F)
        for k in range(8):
            ball(0, -19 + 5 * k, 0, 3, 4, 3, C, 43)
        curve(F, 1.9, (-18, 13, 0), (0, 20, 0), (18, 13, 0))
        for j in SIDES:
            x = 18 * j
            ball(x, 14, 0, 3, 3, 3, H)
            ball(x, -8, 0, 9, 4, 9, F)
            rod((x, -7, 0), (x, -6, 0), 9, C)
            for k in range(3):
                a = radians(k * 120 + 10)
                rod((x, 13, 0), (x + 9 * cos(a), -6, 9 * sin(a)), 0.6, G)

    elif i == 88:  # Feature Bread
        for k in range(16):
            a, b = radians(k * 22.5), radians((k + 1) * 22.5)
            m.face(
                [(r * cos(t), y, -r * sin(t)) for t, y, r in ((a, -23, 12), (b, -23, 12), (b, 10, 20), (a, 10, 20))],
                R if k % 2 else P,
            )
            m.face([(0, -23, 0), (12 * cos(b), -23, -12 * sin(b)), (12 * cos(a), -23, -12 * sin(a))], D)
        rod((0, 7, 0), (0, 10, 0), 20, H)
        for k in range(11):
            a = radians(138 * k)
            r = 15 * (1 - k / 12)
            x, y, z = r * cos(a), 10 + k * 0.85, r * sin(a)
            ball(x, y, z, 6, 5, 6, F, 12 * k)
            rod((x - 3, y + 4, z), (x + 3, y + 4, z + 2), 1, C)
        ball(0, -4, 17, 7, 5, 1.5, Y)

    elif i == 89:  # Rye Note
        curve(
            F,
            3.8,
            (0, -12, 0),
            (-14, -10, 0),
            (-20, 1, 0),
            (-17, 10, 0),
            (-10, 13, 0),
            (0, 7, 0),
            (10, 13, 0),
            (17, 10, 0),
            (20, 1, 0),
            (13, -10, 0),
            (0, -12, 0),
        )
        curve(
            H,
            2.2,
            (-5, -20, 6),
            (0, -24, 6),
            (3, -20, 6),
            (-1, 19, 6),
            (3, 25, 6),
            (7, 19, 6),
            (-8, 3, 6),
            (-7, -5, 6),
            (3, -9, 6),
            (9, -3, 6),
            (6, 3, 6),
            (-1, 3, 6),
            (-3, 0, 6),
        )

    elif i == 90:  # High Gluten Tide
        arc(0, 0, 0, 17, 22, 351, 7, F)
        arc(1, -1, 6, 14, 75, 345, 5, U)
        arc(2, -1, 10, 12, 90, 335, 1.6, V)
        for k in range(6):
            a = radians(10 + 14 * k)
            ball(17 * cos(a), 17 * sin(a), 6, 5, 5, 6, P)
        ball(11, 6, 8, 5, 2, 4, P, 55)

    elif i == 91:  # Loaf in Translation
        speech(9, -6, -4, 16, 9, C, 1)
        loaf(-6, 6, 2, 25, 22, 18)
        m.poly([(-14, 0), (-18, -10), (-5, -4)], 6, 10, H)
        for x in (-11, -4):
            box(x, 7, 12, 8, 1, 1, H, 0.3, 42)
        for k in range(3):
            peg(8 + 5 * k, -10, 4, 1.6, 2, H)

    elif i in (92, 105, 116):  # Three different tools, each forged as a fork.
        c = C if i == 92 else G
        handle = F if i == 92 else T
        rod((0, -25, 0), (0, 7, 0), 3, handle)
        curve(c, 2, (-12, 15, 0), (-11, 7, 0), (-7, 3, 0), (7, 3, 0), (11, 7, 0), (12, 15, 0))
        for j in (-1, 0, 1):
            x = 12 * j
            y = 16 if j else 23
            rod((x, 4, 0), (x, y, 0), 2.4, c)
            if i == 105:
                brush((x, y - 5, 0), (x, y - 1, 0), U)
            else:
                rod((x, y - 1, 0), (x, y + 7, 0), 3.3, c, 0)
            if i == 92:
                for q in (7, 11):
                    box(x, q, 2, 4, 1, 0.8, H, 0.2, 28)
        if i == 116:
            rod((0, -24, 0), (0, -36, 0), 4, G, 0)
            box(0, -28, 2, 1, 7, 1, N)
            ball(13, -14, 0, 5, 6, 5, U)
            rod((13, -12, 0), (13, 0, 0), 4, U, 0)
        else:
            ball(0, -25, 0, 4, 4, 4, A if i == 92 else M)
            curve(
                T if i == 92 else 0xFF8455,
                1.7,
                (-8, 2, 0),
                (-12, -1, 0),
                (-9, -6, 0),
                (0, -1, 3),
                (10, -6, 0),
                (12, -2, 0),
                (9, 1, 0),
            )

    elif i == 93:
        laptop(D, F, C, True)

    elif i == 94:  # Color Commentary
        rod((-17, 0, 0), (12, 0, 0), 6, T, 15)
        rod((12, 0, 0), (13, 0, 0), 14, I)
        rod((-9, -2, 0), (-7, -14, 0), 3, E)
        curve(A, 4.3, (-16, 0, 0), (-20, -4, 0), (-21, -12, 0), (-26, -17, 2))
        rod((-20, -5, 0), (-21, -10, 0), 4.8, R)
        curve(R, 4, (11, -4, 0), (18, -7, 1), (21, -11, 1), (20, -17, 2))
        rod((21, -15, 2), (19, -22, 2), 3, R, 0)

    elif i == 95:  # State of the Art
        foot(-19, 19, 10, 15, N)
        rod((0, -15, 0), (0, 4, 0), 3, H)
        rod((0, -2, 0), (0, 6, 0), 2, G, 8)
        box(0, 10, 0, 16, 9, 10, G, 1)
        for k in range(-3, 4):
            rod((k * 2, 10, 0), (k * 2, 20, 0), 2, C)
            rod((k * 2, 18, 0), (k * 2, 22 + abs(k), 0), 2.3, R)
        for j in SIDES:
            wing(10 * j, 4, 0, j)

    elif i in (96, 109):  # Brushwood and Paperback Birch
        if i == 96:
            rod((0, -25, 0), (0, -10, 0), 10, S, 12)
            rod((0, -11, 0), (0, -9, 0), 12, N)
            for x, c in ((-6, D), (-3, R), (4, G)):
                box(x, -13, 10, 2, 9, 2, c, 0.6)
            peg(13, -19, 4, 8, 2, A)
            m.ring((13, -19, 6), 8, 6, 1, S)
        else:
            book(0, -20, 0, 28, 8, 22, D)
            for j in SIDES:
                rod((0, -11, 0), (j * 11, -17, 7), 3, B, 0.7)
        curve(B, 3.1, (0, -16, 0), (4, -7, 0), (-3, 3, 1), (2, 10, 0), (0, 16, 0))
        for x, y, c in ((-16, 8, R), (2, 16, U), (17, 9, Y)):
            curve(B, 1.65, (0, 4, 0), (0.8 * x, 3, 1), (x, y, 0))
            if i == 96:
                rod((x, y, 0), (x, y + 4, 0), 4, S, 6)
                for k in range(-2, 3):
                    ball(x + k * 2.3, y + 7, 0, 2.7, 5 - abs(k), 4, c, -k * 18)
            else:
                for j in SIDES:
                    box(x + j * 4, y + 2, 0, 8, 11, 4, P, 0.7, j * 14)
                    for k in range(3):
                        box(x + j * 4, y - 1 + 2 * k, 2, 6, 0.55, 0.35, H, 0, j * 14)

    elif i == 99:  # Brush with the Law
        rod((-21, -25, 0), (-6, -9, 0), 3, B)
        curve(S, 1.4, (-6, -9, 0), (0, -2, 0), (-13, 11, 0), (-6, 18, 0))
        rod((-7, 18, 0), (24, -10, 0), 6, H)
        rod((-7, 21, 3), (24, -7, 3), 3, R)
        for j in (-2, 8, 22):
            ball(j, 11 - 0.94 * j, 5, 2, 5, 2, R)
        rod((22, -21, 0), (22, -16, 0), 7, G)
        ball(22, -15, 0, 6, 1, 6, Y)

    elif i == 100:  # Motion Pigments
        for z in (-6, 3):
            reel(-5, 5, z, 19, X)
        peg(-5, 5, -2, 17, 5, Q)
        for k in range(13):
            x, y, z = -15 + 3 * k, -11 - 6 * cos(0.56 * k), 10 + 0.6 * k
            box(x, y, z, 5, 10, 2, Q, 0.35)
            box(x, y, z + 1, 4.6, 7, 0.8, RAIN[k % 7])

    elif i == 102:  # Colorful Language
        box(0, 2, 0, 45, 39, 9, H, 2)
        m.poly([(-18, -14), (-18, -26), (-3, -14)], -4, 4, G)
        for j in SIDES:
            box(21 * j, 2, 3, 4, 42, 6, G, 1)
            box(0, 20 * j + 2, 3, 46, 4, 6, G, 1)
            for k in SIDES:
                ball(21 * j, 20 * k + 2, 5, 4, 4, 3, Y)
        stamp(m, ink, (0, 2, 4.7), 38, 35, (14, 13, 50, 44))

    elif i == 103:  # Paint by Nature
        for j in SIDES:
            ball(j * 6, -17, 0, 10, 7, 9, B, j * 19)
            ball(j * 8, -14, 0, 8, 5, 7, H, j * 19)
        curve(E, 2, (0, -17, 0), (-2, -7, 0), (3, 0, 1), (0, 12, 0))
        for k, c in enumerate(RAIN):
            a = radians(50 * k)
            ball(13 * cos(a), 11 + 12 * sin(a), 0, 7, 4.7, 5, c, k * 50)
            if k % 2 == 0:
                rod((14 * cos(a), 11 + 12 * sin(a), 2), (14 * cos(a), 2 + 12 * sin(a), 2), 1.9, c, 0.4)
        ball(0, 11, 3, 8, 7, 6, F)

    elif i == 104:  # Cave Canvas
        box(0, 0, 0, 49, 41, 18, H, 6)
        box(0, 1, 3, 47, 40, 15, F, 5)
        stamp(m, ink, (0, 0, 10.7), 39, 31, (12, 26, 51, 53))
        for x, y in ((-18, 19), (13, 20), (-24, -4), (18, -17)):
            ball(x, y, 2, 4, 4, 5, F)

    elif i == 106:  # Pixel Painter
        laptop(M, P, M)
        for k, c in enumerate(RAIN):
            x = (k - 3) * 3.5
            curve(c, 2.25, (x + 3, 11, -1), (x - 1, 6, 0), (x, 0, 3), (x + 1, -7, 8), (x + 1, -7, 16))
        rod((0, 14, -8), (0, 25, -8), 1.7, H)

    elif i == 107:  # Plot Pot
        pot(P, U, P)
        handles(D, 1.35)
        for j in range(6):
            pts = []
            for y, r in ((-22, 11), (-14, 16), (-7, 18), (0, 17), (7, 14), (13, 9), (20, 9), (24, 12)):
                a = radians(j * 60 + 18 * sin(y * 0.12))
                pts.append((r * sin(a), y, r * cos(a)))
            curve(U if not j else C, 2.1 if not j else 0.65, *pts)

    elif i == 108:  # Literary Giant
        foot(-19, 34, 9, 24, E)
        box(0, -12, 0, 39, 3, 27, L, 0.7)
        spread(-9, H)
        rod((-5, -5, 4), (21, 26, 4), 0.9, N)
        for k in range(6):
            x, y = k * 3, 2 + 3.5 * k
            ball(x + 3, y, 4, 7, 1.8, 1.5, S, 21)
            ball(x - 1, y + 3, 4, 7, 1.8, 1.5, A, 63)
        rod((-5, -5, 6), (21, 26, 6), 0.6, W)

    elif i == 110:  # Cliffhanger
        book(0, -12, 0, 38, 9, 24, E)
        box(0, 11, 1, 39, 11, 27, E, 3)
        box(8, 7, 7, 31, 9, 20, L, 3)
        for j in SIDES:
            ball(-7, 14, j * 11, 6, 6, 6, E)
            peg(-7, 14, j * 16, 3, 1.3 * j, G)
            peg(-7, 14, j * 17, 1.4, j, K)
        box(0, -4, 1, 28, 4, 20, D, 1)
        for k in range(7):
            x = -12 + 4 * k
            rod((x, 4, 14), (x, 0, 14), 2, P, 0)
            rod((x, -7, 13), (x, -3, 13), 2, P, 0)
        box(-6, -15, 13, 5, 11, 1.5, R)

    elif i == 111:  # Save Your Place
        for j in SIDES:
            box(13 * j, 0, 0, 27, 36, 8, N, 2)
            box(13 * j, 0, 4, 25, 34, 2, U, 0.6)
            box(13 * j, 8, 5, 18, 13, 1, N, 0.4)
        rod((0, -17, 3), (0, 17, 3), 2, V)
        cross(-13, -9, 5, F)
        buttons(13, -9, 5, G)
        box(5, 10, 6, 5, 19, 1.4, R)

    elif i == 112:  # Lyrical Prose
        book(0, 0, 0, 38, 12, 40, D, mark=False)
        for j in SIDES:
            box(16 * j, 6, 0, 0.6, 0.3, 37, G)
            box(0, 6, 18 * j, 32, 0.3, 0.6, G)
        for k in range(5):
            x = -14 + k * 5
            box(x, 0, 22, 3, 4, 10, G, 0.75)
            rod((x, -4, 20), (x, 0, 22), 1.5, C)
        rod((-18, 0, 0), (-24, 0, 0), 1.4, G)
        for j in SIDES:
            m.ring((-24, j * 4, 0), 5, 2.5, 2, G, 10)

    elif i == 113:  # Paper Passage
        m.poly([(-20, 2), (16, 2), (22, 8), (-26, 8)], -6, 6, C)
        rod((0, 6, 0), (0, 30, 0), 1, B)
        m.poly([(1, 11), (17, 11), (1, 26)], -1, 1, P)
        m.poly([(-2, 12), (-14, 12), (-2, 23)], -1, 1, P)
        box(4, 29, 0, 9, 4, 1.1, R)
        for j in range(4):
            z = j * 4 - 6
            arc(11, -6, z, 10, -44, 262, 3, U if j % 2 else V)
            curve(V if j % 2 else U, 2.9, (-25, -10, z), (-13, -12, z), (-3, -8, z), (7, -1, z))

    elif i == 114:  # Plot Twist
        book(0, 0, 0, 35, 13, 42, E, mark=False)
        box(0, 6, 0, 28, 2, 35, L, 0.5)
        box(0, 7, 0, 26, 1, 33, E)
        ball(0, 8, 0, 5, 2, 8, B, 12)
        leaves(0, 9, 0, 0.8)
        for x, z in ((-13, 20), (-3, 22), (5, 22), (12, 18), (16, 13), (17, 1)):
            ball(x, 0, z, 2.2, 2, 5, C, 29)
        curve(L, 1.65, (5, 4, -16), (8, 17, -17), (6, 23, -17), (1, 23, -17), (-1, 19, -17), (2, 17, -17))

    elif i == 115:  # Thick Plot
        box(0, 0, 0, 34, 42, 13, H, 2)
        box(0, 20, 0, 30, 2, 10, P, 0.8)
        for j in SIDES:
            ball(j * 17, 8, 0, 7, 10, 7, B)
            ball(j * 18, 9, 4, 4, 7, 5, H)
            ball(9 * j, 5, 9, 1.7, 2, 1.7, K)
            curve(P, 2.5, (8 * j, -4, 7), (11 * j, -11, 14), (17 * j, -10, 17), (19 * j, -3, 15))
        curve(H, 4.4, (0, 3, 7), (0, -12, 15), (2, -17, 17), (7, -17, 19), (8, -13, 19))
        for k in range(-2, 3):
            ball(k * 6, 15, 6, 4, 5, 2, B, 13)
        box(-5, -22, 1, 5, 8, 2, R)

    elif i == 117:  # Open Source
        spread(-11, Q)
        for j in SIDES:
            box(13 * j, 6, -13, 27, 29, 5, Q, 1)
            box(13 * j, 6, -10, 24, 27, 2, P, 0.66)
            curve(Q, 1.2, (j * 13, 8, -8), (j * 10, 10, -8), (j * 7, 8, -8))
        curve(Q, 1.25, (-9, 4, -8), (0, 1, -8), (9, 4, -8))
        box(-12, -10, 18, 4, 3, 10, D)

    elif i == 118:  # Speaking Vessel
        m.lathe(
            [
                (-24, 10),
                (-22, 13),
                (-20, 12),
                (-15, 17),
                (-4, 20),
                (3, 18),
                (8, 12),
                (10, 9),
                (13, 9),
                (19, 9),
                (24, 17),
                (26, 18),
                (26, 16),
                (23, 13),
                (18, 6),
                (10, 6),
            ],
            [N, U, N, U, U, U, U, G, U, U, G, G, U, N, N],
        )
        for j in range(8):
            a = j * 0.785398
            rod((9 * sin(a), 12, 9 * cos(a)), (9 * sin(a), 20, 9 * cos(a)), 0.9, V)

    elif i == 119:  # Coin Jar
        box(0, -2, -5, 32, 44, 21, I, 4)
        box(0, 5, 6, 24, 20, 1, K, 0.5)
        box(0, 19, -1, 33, 7, 27, T, 2)
        box(0, -7, 9, 32, 5, 22, T, 1)
        box(0, -16, 5, 31, 16, 14, I, 2)
        box(0, -17, 12, 6, 7, 1.4, G, 0.5)
        box(0, -17, 13, 2, 5, 0.8, H)
        rod((-7, -6, 13), (-8, 0, 13), 1, K)
        ball(-8, 0, 13, 2.4, 2.4, 2.4, R)
        rod((6, -5, 13), (6, -3, 13), 3, G)
        handles(T, 2.5)

    elif i == 120:  # Fine China
        pot(W, U, A)
        handles(G, 1.2)
        for j in SIDES:
            rod((20 * j, 7, 3), (20 * j, 0, 5), 0.6, G)
            for k in SIDES:
                rod((20 * j, 0, 5), (20 * j + 6 * k, -11, 5), 0.6, H)
            ball(20 * j, -11, 5, 6, 2, 6, G)
            rod((20 * j, -11, 5), (20 * j, -10, 5), 5, P)

    elif i == 121:  # Final Cut
        pot(D, K, R)
        for y, r in ((-17, 15), (-4, 18), (10, 11)):
            rod((0, y - 3, 0), (0, y + 3, 0), r + 0.4, K)
            for k in range(15):
                a = radians(k * 24)
                for j in SIDES:
                    m.box(((r + 0.4) * sin(a), y + j * 1.8, (r + 0.4) * cos(a)), (2, 1, 0.65), A, 0, (0, k * 24, 0))
        for j in SIDES:
            curve(N, 1.6, (16 * j, -10, 0), (22 * j, -12, 0), (18 * j, 2, 0), (23 * j, 12, 0))
            reel(22 * j, 12, 0, 7, S)

    elif i == 122:  # Clay Solo
        ball(0, 0, 0, 13, 23, 12, E, -36)
        rod((6, 8, 0), (17, 24, 0), 7, T, 5)
        rod((16, 23, 0), (18, 26, 0), 8, G)
        rod((18, 25, 0), (19, 26.5, 0), 5, B)
        for x, y, z in ((-10, -9, 10), (-5, -2, 11), (0, 5, 11), (6, 11, 9), (-3, -11, 10), (6, 0, 11)):
            ball(x, y, z, 2.2, 2.7, 1.6, I, -25)

    elif i == 123:  # Splash Guard
        m.lathe(
            [
                (-27, 10),
                (-23, 14),
                (-19, 17),
                (-15, 18),
                (-5, 17),
                (0, 14),
                (4, 12),
                (7, 14),
                (8, 14),
                (8, 11),
                (4, 10),
            ],
            [U, W, U, W, W, W, U, W, U, N],
        )
        for j in range(5):
            a = radians(j * 72)
            for k in range(8):
                v = radians(k * 38)
                r = 6 - 0.6 * k
                angle = a + r * cos(v) / 17
                ball(17 * sin(angle), -10 + r * sin(v), 17 * cos(angle), 1.7, 1.7, 1.7, U)
        arc(0, 14, 0, 11, -80, 141, 5, U)
        arc(-1, 15, 3, 12, 23, 147, 3, W)
        arc(0, 15, 6, 9, -68, 104, 1.3, V)
        ball(-11, 17, 3, 3, 3, 3, W)

    elif i == 124:  # Pottery Talk
        speech(0, 0, 0, 22, 12, F, 1)
        rod((0, 14, 0), (0, 21, 0), 5, H)
        rod((0, 21, 0), (0, 24, 0), 7, G)
        rod((0, 23, 0), (0, 24.5, 0), 5, B)
        speech(0, 0, 11, 11, 3, T, -1)

    elif i == 125:  # Poppy Shaker
        m.lathe(
            [(-19, 2), (-13, 13), (-4, 18), (8, 16), (14, 11), (18, 10), (20, 14), (21, 13), (19, 10)],
            [Q, X, Z, X, X, Q, Z, X],
            12,
        )
        for j in range(8):
            a = radians(j * 45)
            curve(
                Q,
                0.85,
                *[(r * sin(a), y, r * cos(a)) for r, y in ((3, -18), (14, -12), (18, -4), (16, 8), (10, 18), (14, 21))],
            )
            ball(12 * sin(a), 21, 12 * cos(a), 3, 2, 3, X)
        for k in range(13):
            ball(8 * cos(2.3 * k), 21 + k % 2, 8 * sin(2.3 * k), 1.9, 1.6, 1.9, G)
        leaves(0, -24, 1, 2, E)
        leaves(0, -25, 7, 1.65, L)

    elif i == 126:  # Trunk Show
        ball(0, -2, 0, 18, 17, 16, H)
        rod((0, 11, 0), (0, 15, 0), 10, B)
        ball(0, 15, 0, 10, 4, 10, T)
        ball(0, 20, 0, 3, 3, 3, E)
        curve(B, 2.6, (11, 9, 0), (20, 15, 0), (25, 11, 0), (25, -3, 0), (14, -10, 0))
        curve(H, 3.6, (-11, -6, 6), (-18, -3, 7), (-25, 13, 8))
        rod((-24, 11, 8), (-26, 15, 8), 4, H, 5)
        rod((-25, 14, 8), (-26, 15.4, 8), 3, B)
        for j in SIDES:
            ball(-12, 1, 10 * j, 5, 7, 4, B)
            ball(-14, 1, 11 * j, 4, 6, 4, H)
            ball(-10, 4, 13 * j, 1, 1.5, 1, K)
            curve(P, 2.4, (-10, -6, 11 * j), (-15, -10, 15 * j), (-21, -8, 15 * j), (-24, -3, 14 * j))
            rod((-24, -3, 14 * j), (-25, 2, 13 * j), 2.4, P, 0)

    elif i == 127:  # Smart Pot
        box(0, -1, -2, 36, 30, 29, U, 5)
        box(0, 0, 13, 30, 22, 3, N, 1.4)
        face(0, 1, 15, V)
        rod((0, 13, -2), (0, 21, -2), 8, U, 9)
        rod((0, 21, -2), (0, 25, -2), 9, N, 13)
        rod((0, 24, -2), (0, 25.5, -2), 9, K)
        box(0, -14, 18, 37, 4, 22, A, 1)
        for x in range(-3, 4):
            for z in range(4):
                box(4.5 * x, -12, 11 + 4.4 * z, 3.9, 1.3, 3.6, W, 0.36)
        for j in range(5):
            box(0, 4 - j * 2.5, -16.5, 16, 1, 1, N)
    else:
        raise ValueError(i)
