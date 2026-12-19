"""The 46 bonus discoveries on discoveries.png, in tile order.

Each result is one painted mesh. Only printing, such as a portrait in a
locket or the illustration on a page, comes from a flat crop of the tile.
"""

from math import sin, cos, tau
from mesh import Model
from finish import stamp
from horizon import (
    carve,
    fit,
    fork,
    mammoth,
    breaker,
    AMBER,
    GOLD,
    SUN,
    BLUE,
    SKY,
    TEAL,
    SEA,
    MINT,
    ICE,
    SNOW,
    IVORY,
    DARK,
)
import figures
import trimmings

WINE, RED, ROSE = 0x801729, 0xD6353E, 0xFF7551
WALNUT, CEDAR, OAK = 0x633328, 0xA65D36, 0xDB9860
GRAPE, LILAC = 0x803EAE, 0xD286FD
FOREST, GRASS, LIME = 0x246237, 0x62B832, 0xC4EB61
STEEL, SLATE, PEWTER = 0x44435A, 0x737B96, 0xCFD8E3
PAPER = 0xFFF2CF
SIDES = (-1, 1)


def disc(m, center, r, d, c, n=16):
    x, y, z = center
    m.rod((x, y, z - d / 2), (x, y, z + d / 2), r, c, n)


def star(m, x, y, z, r):
    m.poly(
        [
            (x + w * sin(a), y + w * cos(a))
            for j in range(10)
            for a, w in [(j * tau / 10, r if j % 2 == 0 else 0.48 * r)]
        ],
        z,
        z + 1.8,
        GOLD,
    )


def frame(m, i, ink):
    # A hanging eyelet, a hinged easel on the back, or a ship's porthole.
    oval = i == 4
    r = 20
    trim = 0x2865AE if i == 3 else AMBER
    disc(m, (0, 0, -2), 21, 5, trim, 28)
    for radius, z, c in [(23, 0, trim), (21.8, 1.5, SKY if i == 3 else GOLD), (20, 2, AMBER), (17, 2.4, SUN)]:
        m.ring((0, 0, z), radius, radius - 1.5, 3, c, 28)
    if i == 3:
        m.ring((0, 23, -1), 3.7, 2.1, 2, SKY, 12)
        disc(m, (0, 0, 1), 19, 2, GOLD)
        for j in range(16):
            a = j * tau / 16
            m.box(
                (16 * sin(a), 16 * cos(a), 3.6),
                (5.7, 6, 3.2),
                0xF67718 if j % 2 else SUN,
                0.65,
                rot=(0, 0, -360 * j / 16),
            )
        fit(m, trimmings.baseball, (0, 0, 6), (24, 24, 22))
    else:
        stamp(m, ink, (0, 0, 0.7), 33, 33, (18, 14, 46, 51) if oval else (15, 15, 49, 49))
        for j in range(20 if oval else 8):
            a = j * tau / (20 if oval else 8)
            m.ball((r * sin(a), r * cos(a), 3), (1.4, 1.4, 1.3), SUN if oval else AMBER, 6, 4)
        if oval:
            m.box((0, -8, -10), (7, 27, 2), WALNUT, 0.7, (26, 0, 0))
            for s in SIDES:
                m.box((0, 22 * s, 0), (5, 5, 3), GOLD, 0.55, (0, 0, 45))
            for v in m.points:
                v.x *= 0.88
                v.y *= 1.15
        else:
            for j in (0, 1, 2):
                m.box((0, 21 - j * 1.15, -5), (11, 1.2, 4), GOLD, 0.35)


def bound(m, i, ink):
    cloth = {1: 0x88D7AE, 6: 0x24142E, 10: 0xEF7216, 30: 0x264670, 44: 0x703B80}[i]
    edge = {1: 0x4D966B, 6: WINE, 10: AMBER, 30: DARK, 44: TEAL}[i]
    m.box((0, 0, 0), (36, 44, 10), PAPER, 1.1)
    for z in (-3, 0, 3):
        m.box((0, 0, z), (36.2, 44.2, 0.35), 0xE1BE82)
    for s in SIDES:
        m.box((0, 0, s * 5.5), (39, 47, 2), cloth, 0.8)
    m.box((-17, 0, 0), (6, 47, 13.4), edge, 2)
    if i == 1:
        for y in range(-18, 22, 7):
            clip = Model()
            clip.ring((0, 0, 0), 9, 7.45, 1.4, OAK, 16)
            for p in clip.points:
                p.x *= 0.65
            m.add(clip, (-18, y, 0), (90, 0, 0))
        m.box((2, 3, 6.7), (23, 23, 1.2), PAPER, 0.5)
        stamp(m, ink, (2, 4.3, 7.4), 19, 16, (25, 19, 43, 35))
        m.box((19, 0, 0), (8, 8, 15), 0xF77858, 1.2)
        disc(m, (17, 0, 8), 2, 1.4, GOLD)
        for x, y, c in [(14, 18, 0xFF9977), (-9, -18, OAK), (14, -18, 0x8AC5E1)]:
            m.box((x, y, 6.6), (9, 9, 0.7), c, 0.3)
    elif i == 10:
        # A pair of padded over-ear cups actually straddles the book.
        m.path([(24 * cos(tau * j / 24), 5 + 26 * sin(tau * j / 24), 0) for j in range(13)], 1.6, STEEL)
        for s in SIDES:
            for x, r, c in [(21, 9, DARK), (24, 8, SLATE), (27, 6, 0xEF7417)]:
                m.rod(((x - 1.6) * s, 2, 0), ((x + 1.6) * s, 2, 0), r, c, 12)
        m.path([(-4, -3, 7.5), (-4, 10, 7.5), (7, 13, 7.5), (7, 0, 7.5)], 1.3, SUN)
        for x, y in [(-6, -4), (5, -1)]:
            m.ball((x, y, 7.6), (3.8, 2.8, 1.6), GOLD, 10, 5, rot=(0, 0, 18))
    else:
        if i == 6:
            stamp(m, ink, (1, 0, 6.7), 34, 44, (11, 8, 54, 56))
            disc(m, (1, 12, 7.3), 3, 0.8, GOLD)
            disc(m, (1, 12, 7.8), 1.9, 0.6, WINE)
        elif i == 30:
            stamp(m, ink, (1, 1, 6.7), 34, 40, (13, 9, 51, 53))
            m.box((-7, -25, -1), (6, 8, 0.7), FOREST)
        else:
            m.box((1, 1, 6.9), (25, 32, 2), DARK, 0.96)
            stamp(m, ink, (1, 1, 8.1), 22, 28, (21, 15, 45, 43))
            m.box((20, 0, 0), (7, 8, 16), GRAPE, 1.3)
            disc(m, (20, 0, 8.3), 2.6, 1.1, GOLD)
            stamp(m, ink, (-17, 0, 6.85), 5, 44, (10, 9, 17, 50))


def open_book(m, i, ink):
    cloth = FOREST if i == 31 else WINE
    m.box((0, 0, -2), (6, 38, 7), cloth, 1.7)
    for s in SIDES:
        leaf = Model()
        leaf.box((0, 0, -3), (25, 38, 3), cloth, 0.95)
        for j in range(4):
            leaf.box((0, 0, j * 1.4 - 1), (23.7 - 0.45 * j, 36 - 0.3 * j, 1.65), 0xE0AC67 if j % 2 == 0 else PAPER, 0.5)
        if i == 7:
            stamp(leaf, ink, (0, 0, 4.2), 20, 32, (10, 15, 29, 45) if s < 0 else (40, 15, 55, 45))
        else:
            for y in range(-14, 16, 3):
                leaf.box((0, y, 4.2), (17 - (y % 4), 0.6, 0.2), OAK)
            if i == 31:
                turning = Model()
                turning.box((0, 0, 0), (18, 33, 1), PAPER, 0.36)
                stamp(turning, ink, (0, 0, 0.6), 16, 30, (17, 11, 30, 40) if s < 0 else (34, 11, 46, 40))
                m.add(turning, (s * 5.5, 2, 11.5), (0, -s * 53, 0))
        m.add(leaf, (s * 12.2, 0, 0), (0, -s * 10, 0))
    if i == 7:
        m.poly([(1, 20), (6, 20), (6, -25), (3, -22), (1, -25)], 5, 6.2, RED)


def typewriter(m, ink):
    m.box((0, -13, 0), (42, 7, 33), WINE, 2)
    m.box((0, -10, 0), (43, 6, 34), RED, 1.7)
    m.box((0, -4, -8), (42, 12, 17), RED, 2)
    m.box((0, -7, 8), (37, 2, 16), WINE, 0.9)
    for j in range(3):
        for k in range(9 - j % 2):
            x = (k - 4 + j % 2 * 0.5) * 4
            m.rod((x, -7, j * 4 + 2), (x, -2 - j * 1.3, j * 4 + 2), 1.7, WALNUT, 8)
            m.rod((x, -2 - j * 1.3, j * 4 + 2), (x, -1 - j * 1.3, j * 4 + 2), 1.75, IVORY, 8)
    m.box((0, -4, 14), (23, 2.4, 2.8), PAPER, 0.8)
    m.rod((-21, 4, -9), (21, 4, -9), 3.5, STEEL, 12)
    for s in SIDES:
        m.rod((20 * s, 4, -9), (23 * s, 4, -9), 3.9, GOLD, 10)
        m.rod((s * 13, 2, -3), (s * 13, 4, -3), 4, WINE, 12)
        m.rod((s * 13, 3, -3), (s * 13, 4.4, -3), 1, PEWTER)
    for x in range(-9, 10, 3):
        m.rod((0, 3, 0), (x, 3, -5), 0.57, SLATE, 5)
    sheet = Model()
    sheet.poly([(-14, 0), (14, 0), (14, 15), (8, 21), (-14, 21)], -0.6, 0.5, PAPER)
    sheet.poly([(8, 15), (14, 15), (8, 21)], 0.5, 1.2, OAK)
    stamp(sheet, ink, (0, 10, 0.66), 15, 12, (24, 10, 39, 22))
    m.add(sheet, (0, 3, -5), (-12, 0, 0))


def ceramics(m, i):
    base, lid, trim = (PAPER, IVORY, OAK) if i == 8 else (0x77CB52, GRASS, FOREST)
    if i == 15:
        m.lathe(
            [(-12, 7), (-7, 11), (2, 13), (9, 9), (10, 6), (15, 6), (16, 8), (18, 8), (18, 5), (10, 4), (8, 2)],
            [trim, base, base, lid, base, trim, lid, lid, FOREST, FOREST],
            14,
        )
        m.ball((-5, -1, 7), (10, 9, 10), GRASS)
        m.ball((-12, 1, 11), (8, 7, 8), base)
        m.ball((-8, 6, 8), (10, 10, 3), FOREST, 9, 6, (-13, -31, 0))
        for s in SIDES:
            m.ball((-14, 2, 11 + 7.4 * s), (1.65,) * 3, DARK)
            m.ball((-14.5, 2.6, 11 + 8.6 * s), (0.53,) * 3, SNOW, 6, 4)
            m.rod((-11, 6, 10 + s * 5), (-17, 13, 10 + s * 6), 2, IVORY, 7, 0)
            for z in (-7, 7):
                m.rod((s * 6, -16, z), (s * 6, -4, z), 3.1, GRASS, 7, 4.5)
                for dx in (-1.1, 1.1):
                    m.ball((s * 6 + dx, -15.2, z + 2.8), (0.85, 1, 1), IVORY, 6, 4)
            carve(m, [(s * 3, 11, 7, 1), (s * 6, 8, 9, 2), (s * 9, 3, 10, 1)], TEAL)
        m.rod((-17, 2, 11), (-22, 7, 11), 1.9, IVORY, 7, 0)
        m.path([(9, -5, 0), (18, 0, 0), (19, 7, 0), (15, 10, 0), (8, 9, 0)], 1.5, FOREST)
        return
    m.lathe(
        [
            (-23, 8),
            (-21, 10),
            (-19, 9),
            (-11, 14),
            (0, 17),
            (8, 16),
            (14, 9),
            (21, 9),
            (22, 11),
            (25, 11),
            (25, 8),
            (21, 7),
            (14, 7),
            (11, 8),
            (4, 6),
        ],
        [trim, lid, base, base, base, base, lid, trim, lid, IVORY, OAK, WALNUT, WALNUT, WALNUT],
    )
    for s in SIDES:
        m.path([(s * x, y, 0) for x, y in [(9, 18), (15, 21), (19, 20), (21, 16), (20, 9), (16, 3)]], 1.35, GOLD)
    m.path([(0, -16, 11), (1, -9, 15), (0, -4, 16), (0, 2, 17)], 0.65, FOREST)
    for s in SIDES:
        m.ball((3 * s, -12 + s * 2, 13.6 + s * 1.1), (4, 1.55, 1.2), FOREST, 7, 4, (0, 0, s * 32))
    for j in range(6):
        a = j * tau / 6
        m.ball((4.7 * cos(a), 2 + 4.7 * sin(a), 16.4), (4.3, 4.3, 1.65), 0xF33614 if j % 2 else 0xD81E0C, 9, 5)
    m.ball((0, 2, 18), (2.7, 2.7, 1), WALNUT)


def trophy(m, ink):
    m.box((0, -23, 0), (25, 9, 19), WALNUT, 1.5)
    m.box((0, -26, 0), (27, 3, 21), CEDAR, 0.9)
    m.box((0, -22, 9.7), (19, 6, 1.3), GOLD, 0.52)
    for y, w in [(-21, 12), (-23, 8)]:
        m.box((0, y, 10.4), (w, 0.7, 0.23), AMBER)
    m.lathe(
        [(-19, 8), (-17, 9), (-13, 3), (-10, 3), (-8, 7), (-3, 11), (14, 13), (16, 14), (17, 11), (9, 10), (4, 6)],
        [AMBER, GOLD, SUN, GOLD, AMBER, GOLD, SUN, GOLD, AMBER, AMBER],
        16,
    )
    for s in SIDES:
        m.path([(s * x, y, 0) for x, y in [(12, 12), (18, 14), (21, 11), (20, 6), (15, 1), (10, -1)]], 1.12, GOLD)
    fit(m, trimmings.baseball, (0, 21, 0), (16, 16, 16))
    m.box((0, 6, 12), (18, 16, 3.4), SUN, 0.9)
    stamp(m, ink, (0, 6, 13.8), 16, 13, (24, 22, 40, 35))


def glass(m, i):
    if i == 2:
        m.lathe(
            [(-21, 14), (-19, 17), (-16, 17), (1, 7), (5, 6), (18, 6), (19, 8), (22, 8), (22, 5), (14, 4)],
            [0x8173DF, LILAC, 0xB055D5, 0xDE93FA, 0xC5F4DB, SKY, ICE, SNOW, 0x83C662],
            16,
        )
        m.rod((0, -3, 0), (0, -2, 0), 9.7, 0xF8EDFF, 16, 9.4)
        for j in range(4):
            m.box((5, -16 + j * 3, 16.2 - j * 1.8), (6 if j % 2 == 0 else 3, 0.65, 1.9), IVORY)
        for x, y, r in [(2, 23, 6), (-4, 26, 6), (4, 30, 7), (12, 27, 5), (13, 21, 3), (11, 14, 1.6)]:
            m.ball((x, y, x % 3), (r,) * 3, 0xD2FD8B if x % 3 else 0xEBFFBF, 8, 5)
    else:
        # Blown-glass outline and clear front. The tree fills the round chamber.
        m.lathe(
            [(-23, 8), (-21, 12), (-17, 17), (-13, 17), (-13, 15), (-14, 14)], [SKY, ICE, 0x8DD9F0, SNOW, FOREST], 16
        )
        m.ball((0, -14, 0), (15, 3, 15), FOREST)
        m.ball((0, -12, 0), (15, 2, 15), GRASS)
        fit(m, figures.canopy, (0, 0, 0), (30, 25, 22))
        for j in range(10):
            a = j * tau / 10
            m.ball((12 * sin(a), -12, 12 * cos(a)), (3.6, 2.6, 4), GRASS if j % 3 else 0x83C032, 6, 4)
        for j in range(10):
            a = j * tau / 10
            m.ball((7.5 * sin(a), 26 + j % 3, 7.5 * cos(a)), (0.63, 1, 0.71), CEDAR, 6, 4)
        for x, y, z in [(-8, 5, 1), (1, 10, 1), (8, 6, 0)]:
            m.ball((x, y, z), (6, 3, 5), 0x63A826, 7, 4)
        for a in (0, 0.62, 2.84, 3.5, 4.35, 5.52):
            m.path(
                [(r * cos(a), y, r * sin(a)) for r, y in [(16, -15), (20, -6), (20, 2), (16, 10), (8, 16)]],
                1.07 if sin(a) > 0.3 else 1.66,
                SNOW if sin(a) > 0.3 else ICE,
                6,
            )
        m.lathe(
            [(15, 9), (17, 8), (21, 8), (22, 9), (24, 9), (24, 7), (22, 7), (23, 7.5), (29, 8), (30, 6)],
            [ICE, 0xA4E9FD, SKY, ICE, SNOW, CEDAR, CEDAR, OAK, 0xF9BE7B],
            14,
        )


def guard(m, baseball):
    c, d, l = (0xB36732, 0x773D22, 0xDC9150) if baseball else (0xBC533F, 0x753032, 0xF58C62)
    # Oxidized bronze sports bust or lacquered terracotta lamellar armor.
    if baseball:
        figures._plinth(m, 25, 16, OAK)
        m.lathe([(-12, 6), (-10, 8), (-5, 14), (-2, 11), (0, 5), (6, 5)], [d, c, c, c, c], 12)
        for s in SIDES:
            m.path([(s * 8, 0, 4), (s * 1, -6, 10), (s * 1, -11, 7)], 0.8, l)
        y = 10
    else:
        m.box((0, -23, 0), (26, 4, 19), c, 1)
        for s in SIDES:
            m.box((s * 5, -19, 1), (7, 6, 10), d, 1)
        m.rod((0, -16, 0), (0, 6, 0), 11, d, 10, 8)
        for j in range(6):
            for k in range(12):
                a = k * tau / 12
                r = 11 - j * 0.48
                m.box((r * sin(a), -14 + 3.35 * j, r * cos(a)), (r * 0.49, 3.25, 2.5), c, 0.48, (0, k * 30, 0))
        for s in SIDES:
            m.rod((s * 9, 2, 0), (s * 14, -5, 3), 4, c, 7, 3.4)
            m.ball((s * 13, -7, 5), (3, 4, 3), d)
            m.rod((s * 8, 6, 1), (s * 2, 1, 10), 1.5, 0x32577C)
            m.rod((s * 2, 3, 9), (s * 4, -2, 11), 1.2, 0x32577C)
        y = 13
    m.ball((0, y, 0), (9, 10, 9), c, 12, 7)
    m.box((0, y - 2, 3), (13, 13, 11), c, 2.7)
    for s in SIDES:
        m.ball((s * 8, y - 1, 1), (1.9, 3, 1.9), l, 7, 4)
        m.box((s * 3.5, y + 0.3, 8.8), (3.3, 0.87, 1), d)
        m.box((s * 3.5, y + 2, 8.5), (4.7, 1.3, 1.5), d, 0.35, (0, 0, s * 12))
        if not baseball:
            m.ball((s * 2.3, y - 4, 9), (3.2, 0.91, 1), d, 7, 4, rot=(0, 0, -s * 15))
    m.box((0, y - 1.3, 9.2), (2.5, 4, 2.4), l, 0.55)
    m.box((0, y - 5.2, 8.6), (4, 0.75, 1), d)
    if baseball:
        m.ball((0, 16, 0), (10, 8, 10), c, 12, 6)
        m.rod((0, 14, 0), (0, 16, 0), 10.1, d, 12)
        m.ball((0, 14, 9), (10, 1.1, 7), l, 12, 4)
        m.ball((0, 24, 0), (1.5, 1, 1.5), d)
    else:
        m.ball((0, 20, -2), (9, 4, 9), d)
        m.rod((0, 22, -2), (0, 26, -2), 3, 0x355987)
        m.ball((0, 26, -2), (4, 2.5, 4), c)


def fossil(m, i, ink):
    if i == 16:
        m.ball((0, 1, 0), (24, 24, 11), 0x845637, 11, 6)
        m.box((0, -1, 3), (42, 44, 14), 0xB37E5D, 6)
        for j in range(7):
            a = j * tau / 7
            m.ball((19 * sin(a), 17 * cos(a), 0), (5, 7, 7), CEDAR if j % 2 else 0xAE7B53, 7, 4)
        # Fossilized jaw and raised teeth over the stone.
        m.ball((7, 10, 10), (10, 9, 4), PAPER, 9, 6)
        m.ball((-4, 7, 11), (13, 5, 4.2), IVORY, 9, 5, rot=(0, 0, 14))
        for x, y, r in [(7, 11, 4), (13, 10, 1.6), (-11, 8, 1.3)]:
            disc(m, (x, y, 14.7), r, 1, WALNUT, 7)
        m.path([(-12, -5, 12), (0, -5, 13), (9, -1, 12), (12, 5, 11)], 2.1, PAPER)
        for j in range(7):
            x = -12 + j * 2.8
            for s in SIDES:
                y = -0.4 + s * 3.4
                m.rod((x, y, 13), (x + 0.3, y - s * 2.3, 13), 1, IVORY, 5, 0.08)
        m.box((0, -15, 11), (23, 7, 2), GOLD, 1)
        stamp(m, ink, (0, -15, 12.1), 19, 4, (22, 45, 42, 49))
    elif i == 17:
        m.box((0, 0, 0), (31, 41, 13), 0x91CA77, 4)
        m.box((0, 7, 6.5), (24, 20, 1.4), 0x426246, 0.68)
        stamp(m, ink, (0, 7, 7.3), 20, 16, (23, 17, 41, 34))
        for w, h in [(10, 3), (3, 10)]:
            m.box((-8, -10, 7.3), (w, h, 2.5), GOLD, 0.6)
        for x, y in [(4, -12), (10, -9)]:
            disc(m, (x, y, 7.6), 2.3, 2.9, RED, 10)
        m.ball((-16, 9, -1), (7, 6, 5), GRASS)
        m.ball((-20, 6, 0), (5.7, 3.7, 4), 0x91CA77)
        disc(m, (-17, 10, 3.8), 1, 1, DARK)
        for j in range(4):
            m.rod((14, 12 - j * 7, 0), (20, 14 - j * 7, 0), 3.8, LIME, 5, 0)
        for s in SIDES:
            m.ball((s * 8, -20, 0), (4, 3, 5), FOREST)
        carve(m, [(13, -14, 0, 4), (20, -15, 0, 3), (24, -12, 0, 0.12)], GRASS)
    else:
        m.poly(
            [(-21, -7), (-15, 7), (-6, 21), (10, 21), (18, 12), (23, -4), (14, -15), (-3, -23), (-17, -17)], -10, 3, ICE
        )
        for x, y in [(-16, -12), (-5, -19), (14, -13), (19, -9)]:
            m.rod((x, y + 3, 0), (x, y - 7, 2), 3, SKY, 5, 0)
        m.ball((3, 4, 4), (10, 11, 9), IVORY)
        m.ball((0, -2, 6), (7, 7, 6), PAPER)
        for s in SIDES:
            disc(m, (2 + 4 * s, 5, 12), 2.6, 1.2, WALNUT, 8)
            carve(
                m,
                [
                    (4 * s, -2, 8, 2.2),
                    (10 * s, -9, 10, 2),
                    (15 * s, -7, 11, 1.6),
                    (16 * s, -1, 12, 0.9),
                    (13 * s, 3, 13, 0.1),
                ],
                PAPER,
                8,
            )
        m.box((0, -3, 12), (2.8, 6, 1), WALNUT, 0.45)


def seal(m, i):
    if i == 18:
        m.rod((0, -12, 0), (0, 6, 0), 14, 0x18255C, 16, 13)
        m.rod((0, -12, 0), (0, -10, 0), 14.4, DARK, 16)
        m.box((0, 7, 0), (36, 2.8, 36), 0x263F77, 0.76, (0, 45, 0))
        m.ball((0, 9, 0), (2, 1.3, 2), DARK)
        m.path([(0, 9, 0), (-16, 9, 7), (-16, -10, 7)], 0.62, GOLD)
        m.rod((-16, -9, 7), (-16, -17, 7), 1, GOLD, 7, 3.3)
        m.path([(0, -9, 14), (0, 0, 14)], 0.79, GOLD)
        m.rod((-6, -2, 14), (6, -2, 14), 0.72, GOLD)
        for x in (-5, 5):
            m.path([(x - 2.5, -6, 14), (x, -2, 14), (x + 2.5, -6, 14)], 0.38, SUN)
            m.rod((x, -7.5, 14), (x, -6, 14), 1, GOLD, 7, 3)
    elif i == 19:
        m.box((0, 0, 0), (49, 33, 4), IVORY, 1.4)
        m.poly([(-24, 16), (0, -5), (24, 16)], 1.9, 2.9, PAPER)
        for s in SIDES:
            m.rod((24 * s, -16, 2), (6 * s, 0, 2), 0.42, OAK)
            m.rod((s * 4, -18, 3), (s * 3, 17, 3), 0.66, CEDAR)
        disc(m, (0, 0, 4), 11, 3, RED, 12)
        m.ring((0, 0, 6), 9.5, 8, 2, WINE, 14)
        disc(m, (0, 1, 6), 2, 1, WINE)
        m.poly([(-2, -4), (0, 1), (2, -4)], 5.5, 6.6, WINE)
    else:
        hammer = Model()
        hammer.rod((-18, 0, 0), (15, 0, 0), 6.5, RED, 12)
        for s in SIDES:
            hammer.rod((s * 10, 0, 0), (s * 12, 0, 0), 7, GOLD)
        hammer.rod((-16, 0, 0), (-28, 0, 0), 6.7, GOLD, 10, 0)
        hammer.rod((12, 0, 0), (16, 0, 0), 7, WALNUT)
        hammer.rod((0, 0, 0), (0, -36, 0), 1.8, CEDAR, 10, 2.55)
        hammer.rod((0, -8, 0), (0, -11, 0), 3, GOLD)
        star(hammer, 0, 0, 6.4, 4.2)
        m.add(hammer, (3, 6, 0), (0, 0, -44))
        m.rod((17, -20, 0), (17, -16, 0), 10, WALNUT, 16)
        m.rod((17, -16, 0), (17, -14, 0), 8.6, CEDAR, 16)


def hifi(m, i, ink):
    if i == 9:
        m.box((0, 0, 0), (53, 29, 17), 0xAF59CD, 2.4)
        m.path([(-18, 12, 0), (-18, 23, 0), (-15, 26, 0), (15, 26, 0), (18, 23, 0), (18, 12, 0)], 1.87, PEWTER)
        m.box((0, 26, 0), (28, 4.7, 4.5), GRAPE, 0.9)
        for s in SIDES:
            for x, y, r in [(17, -5, 7.5), (19, 7, 4)]:
                disc(m, (s * x, y, 9), r, 2, DARK)
                m.ring((s * x, y, 10), r - 1, r - 1.8, 1.4, 0x5478AF, 14)
                disc(m, (s * x, y, 10.3), r * 0.57, 1.2, 0x385695)
                disc(m, (s * x, y, 11), r * 0.24, 1.1, ICE)
            m.box((s * 18, 15, 0), (7, 2, 5), STEEL, 0.65)
        m.box((0, 0, 9), (18, 27, 2), GRAPE, 0.8)
        stamp(m, ink, (0, 0, 10.1), 17, 26, (23, 25, 41, 56))
    elif i == 21:
        m.box((0, -6, 0), (33, 23, 21), WINE, 1.9)
        m.box((0, -6, 11), (27, 22, 2), GOLD, 0.8)
        fit(m, lambda a: open_book(a, 21, ink), (0, -6, 13), (24, 16, 6))
        for s in SIDES:
            m.box((s * 10, -19, 0), (6, 4, 14), WALNUT, 1)
            disc(m, (s * 10, 14, 0), 10, 6, STEEL)
            for z in (-3, 3):
                disc(m, (s * 10, 14, z), 9.9, 1.2, PEWTER)
                for j in range(5):
                    a = j * tau / 5
                    disc(m, (s * 10 + 6 * sin(a), 14 + 6 * cos(a), z * 1.24), 2.45, 0.6, DARK, 8)
            disc(m, (s * 10, 14, 4), 2, 1.3, SLATE)
        m.rod((15, -5, 0), (23, -5, 0), 4, GOLD, 12, 7.5)
        m.rod((23, -5, 0), (25, -5, 0), 7.5, RED, 12)
        m.rod((25, -5, 0), (26, -5, 0), 6, SKY, 12)
    elif i == 22:
        m.box((0, -4, 0), (42, 18, 12), STEEL, 2.35)
        for w, h in [(10, 3), (3, 10)]:
            m.box((-12, -4, 6.7), (w, h, 2.3), GOLD, 0.72)
        for s in SIDES:
            m.ball((s * 15, -11, 0), (7, 11, 6), STEEL, 8, 5, (0, 0, s * 21))
            disc(m, (s * 5, -9, 6.4), 1.8, 1.9, RED, 8)
        for j, c in enumerate([SKY, RED, GRASS, GRAPE]):
            a = j * tau / 4
            disc(m, (12 + 4 * sin(a), -4 + 4 * cos(a), 6.6), 1.83, 2, c, 8)
        for j in range(2):
            bar = Model()
            bar.box((0, 0, 0), (43, 5, 8), DARK, 0.52)
            for k in range(-2, 3):
                bar.box((k * 8, 0, 0), (4, 5.15, 8.14), SNOW, rot=(0, 0, (-1) ** j * 33))
            m.add(bar, (0, 6 + j * 10, 0), (0, 0, 14 * j))
        disc(m, (-19, 10, 4), 3.3, 2, SLATE)
    elif i == 23:
        disc(m, (9, 0, 0), 19, 1.7, DARK, 32)
        for j in range(4):
            m.ring((9, 0, 1), 10 + 2.4 * j, 9.4 + 2.4 * j, 0.5, STEEL, 32)
        disc(m, (9, 0, 1), 6, 1, RED)
        m.box((-8, 0, 0), (36, 40, 4), 0xDC4C31, 1.2)
        star(m, -4, 3, 2, 10)
        for j in range(3):
            m.rod((-21 + j * 2, -10 - j * 2, 2), (-11 + j * 2, j * -2, 2.5), 1.1, GOLD, 6)
    elif i == 24:
        mic = Model()
        mic.lathe(
            [(-26, 3), (-25, 4), (-23, 4), (-22, 4), (-2, 5), (2, 6), (4, 9), (6, 9), (8, 8)],
            [AMBER, GOLD, GRAPE, GRAPE, 0x562F79, GRAPE, GOLD, GRAPE],
            12,
        )
        mic.ball((0, 11, 0), (10, 11, 10), LILAC, 14, 10)
        mic.rod((0, 9, 0), (0, 11, 0), 10.4, GOLD, 14)
        for j in range(12):
            a = j * tau / 12
            for k in range(4):
                r = 10 * cos(k * 0.32)
                mic.ball((r * sin(a), 12 + 10 * sin(0.32 * k), r * cos(a)), (0.85,) * 3, GRAPE, 5, 3)
        mic.box((0, -8, 4.65), (3.4, 9, 2), GOLD, 0.8)
        mic.box((0, -6, 6), (2.2, 3, 1), WINE)
        m.add(mic, rot=(0, 0, -38))
    elif i == 25:
        m.box((0, -14, 0), (33, 10, 28), WINE, 2.2)
        m.box((0, -10, 0), (35, 2, 30), RED, 0.6)
        m.rod((0, -9, 0), (0, -7, 0), 12, DARK, 22)
        m.rod((0, -7, 0), (0, -6, 0), 3, STEEL)
        m.path([(18, -15, 0), (24, -15, 0), (24, -18, 0), (28, -18, 0)], 0.8, PEWTER)
        m.path([(11, -7, -7), (11, 0, -7), (7, 5, -7), (3, 5, -7)], 2.1, GOLD)
        horn = Model()
        horn.lathe(
            [(0, 2), (6, 3), (10, 6), (14, 13), (17, 16), (18, 16), (18, 14), (15, 12), (11, 5), (6, 2), (1, 1)],
            [AMBER, GOLD, GOLD, GOLD, SUN, SUN, GOLD, 0xD37F1D, AMBER, WALNUT],
            12,
        )
        m.add(horn, (5, 4, -7), (37, 0, 61))
        for j in range(14):
            a = 1.05 + j * 0.25
            m.box((-9 + 16 * cos(a), -15, 7 + 15 * sin(a)), (4.1, 8, 1.2), PEWTER, 0.35, (0, 90 - a * 360 / tau, 0))
            for y in (-18, -12):
                m.box((-9 + 16 * cos(a), y, 7 + 15 * sin(a)), (4.2, 1, 1.6), STEEL, rot=(0, 90 - a * 360 / tau, 0))


def travel(m, i, ink):
    if i == 26:
        board = Model()
        board.ball((0, 0, 0), (13, 32, 3.7), TEAL, 12, 12)
        for s in SIDES:
            for a in (-3, 0, 3):
                board.ball((a, 0, s * 2), (1, 29, 2), RED, 6, 8)
        fit(board, trimmings.baseball, (0, 0, 4), (24, 24, 17))
        board.box((0, 21, 3.6), (6, 10, 0.85), GOLD, 0.32)
        board.poly([(-2, -14), (2, -14), (0, -22)], -10, -2, IVORY)
        m.add(board, rot=(0, 0, -41))
    elif i == 27:
        m.box((0, 0, 0), (48, 31, 18), GOLD, 2.6)
        m.box((0, -12, 0), (48, 8, 18.25), TEAL, 2)
        m.box((-20, -1, 4), (10, 25, 17), SEA, 2)
        m.box((2, 17, 0), (14, 6, 12), TEAL, 1.8)
        m.box((2, 17, 6), (8, 3, 2), IVORY, 0.7)
        m.rod((-14, 15, 0), (-14, 17, 0), 3, TEAL)
        m.box((17, 10, 9), (8, 5, 2), TEAL, 0.77)
        disc(m, (3, 0, 11), 14, 9, TEAL, 20)
        m.ring((3, 0, 16), 13, 11, 2, SEA, 20)
        stamp(m, ink, (3, 0, 15.6), 22, 22, (23, 25, 47, 47))
    elif i == 29:
        for j, c in enumerate([GRASS, SKY, GRAPE, LIME, RED, PAPER]):
            card = Model()
            card.box((12, -15, 0), (32, 39, 1.9), c, 0.84)
            disc(card, (0, 0, 1), 1.6, 0.3, DARK, 8)
            if j == 5:
                stamp(card, ink, (12, -17, 1.15), 21, 26, (24, 25, 45, 49))
            m.add(card, (-15, 12, 2.06 * j), (0, 0, [73, 58, 44, 27, -3, 13][j]))
        loop = Model()
        loop.ring((0, 0, 0), 9, 7.8, 1.2, PEWTER, 16)
        m.add(loop, (-19, 16, 5), (57, 30, 0))
    elif i == 32:
        m.box((0, 0, 0), (29, 42, 14), SEA, 3)
        m.box((0, 8, 7), (23, 17, 1.7), TEAL, 0.8)
        stamp(m, ink, (0, 8, 8), 20, 15, (21, 20, 42, 37))
        m.rod((8, 20, 0), (8, 34, 0), 1.4, TEAL)
        m.rod((-8, 20, 0), (-8, 23, 0), 2.6, RED)
        disc(m, (0, -10, 7), 8.5, 2, GOLD)
        disc(m, (10, -3, 7), 1.85, 2, RED)
        for x in range(-6, 7, 2):
            for y in range(-6, 7, 2):
                if x * x + y * y < 52:
                    m.box((x, y - 10, 8.2), (1, 1, 0.5), AMBER)
    else:
        m.box((0, -6, 0), (37, 34, 13), 0x2549A2, 2)
        disc(m, (0, 9, 0), 18.5, 13, BLUE, 20)
        m.ring((0, 9, 6.6), 17, 15.8, 1.7, SKY, 20)
        stamp(m, ink, (0, -15, 6.75), 31, 9, (15, 45, 49, 55))
        m.rod((0, -9, 8), (0, 19, 8), 1.1, GOLD)
        m.path([(-11, 12, 8), (0, 15, 8), (11, 12, 8)], 0.89, GOLD)
        for s in SIDES:
            m.path([(s * 11 - 4, 2, 8), (s * 11, 12, 8), (s * 11 + 4, 2, 8)], 0.51, SUN)
            m.rod((s * 11, 0, 8), (s * 11, 2, 8), 2, GOLD, 10, 4.8)
        m.rod((0, -9, 8), (0, -6, 8), 7, GOLD, 10, 3)


def garden(m, i):
    if i in (13, 34):
        if i == 13:
            m.lathe(
                [(-23, 7), (-20, 14), (-14, 18), (-7, 18), (0, 15), (14, 10), (19, 6), (20, 2)],
                [AMBER, 0xD27F26, 0xF6AA29, 0xFAC144, 0xF9AE36, GOLD, AMBER],
                16,
            )
            m.rod((0, 17, 0), (3, 28, 0), 1.35, WALNUT)
            m.ball((-7, 24, 0), (9, 3.6, 4), GRASS, 9, 4, (0, 0, -22))
            for y, z in [(-11, 17), (-1, 15), (9, 12)]:
                m.ball((0, y, z), (10, 1.75, 1.5), AMBER, 10, 4, (0, 0, 34))
                m.ball((0, y + 1, z + 0.55), (9, 0.95, 1.6), SUN, 10, 4, (0, 0, 34))
        else:
            loaf = Model()
            loaf.ball((0, 0, 0), (26, 15, 16), 0xDC8021, 14, 9)
            loaf.ball((0, 3, 0), (24, 14, 15), 0xF9AE37, 14, 9)
            for x in (-14, -4, 6, 16):
                loaf.ball((x, 9 - x * x * 0.01, 11.7 - 0.011 * x * x), (2.5, 8, 2.2), AMBER, 10, 5, (0, 0, 18))
                loaf.ball((x + 1, 9 - x * x * 0.01, 12.8 - 0.011 * x * x), (1.3, 7, 1.7), IVORY, 8, 4, (0, 0, 18))
            loaf.rod((-9, -9, 13), (14, -4, 13), 0.71, GOLD)
            for j in range(6):
                for s in SIDES:
                    loaf.ball(
                        (-4 + 3.5 * j, -8 + 0.8 * j + s * 1.6, 14), (2.6, 1.2, 1.3), SUN, 6, 4, (0, 0, 12 + s * 28)
                    )
            m.add(loaf, rot=(11, 0, 26))
    elif i == 35:
        m.lathe([(-23, 1), (-15, 12), (-6, 16), (-4, 18), (0, 17), (1, 15)], [CEDAR, OAK, WALNUT, CEDAR, GRASS], 12)
        for x, z, h in [(-10, 3, 17), (8, 3, 14), (10, -5, 20), (-6, -5, 19), (0, 0, 28)]:
            m.rod((x, 0, z), (x, h * 0.65, z), 1.3, WALNUT, 6)
            for j in range(3):
                m.rod(
                    (x, h * (0.18 + 0.2 * j), z),
                    (x, h * (0.61 + 0.2 * j), z),
                    h * (0.28 - 0.053 * j),
                    [FOREST, 0x397F2D, GRASS][j],
                    8,
                    0,
                )
            m.ball((x, 1, z), (6, 2.4, 6), GRASS, 7, 4)
    elif i in (36, 37):
        if i == 36:
            m.rod((0, -20, 0), (0, -2, 0), 12, WINE, 14, 17)
            for j in range(18):
                a = tau * j / 18
                m.rod(
                    (12 * sin(a), -19, 12 * cos(a)), (17 * sin(a), -2, 17 * cos(a)), 1.55, RED if j % 2 else ROSE, 6, 2
                )
            m.ball((0, 5, 0), (20, 14, 19), 0xED9337, 12, 7)
            for j in range(8):
                a = tau * j / 8
                m.ball((15 * sin(a), 8 + j % 3, 15 * cos(a)), (4.8, 5.7, 4.5), 0xFDBA51, 8, 4)
                m.ball((19 * sin(a), 9 + j % 3, 19 * cos(a)), (1.8, 1.9, 1.8), WALNUT, 6, 4)
            fit(m, lambda p: mammoth(p, 0xF4AB4B, 0xFFDA6A, 0xB1602E, IVORY), (-5, 9, 12), (35, 26, 31), (0, -24, 0))
        else:
            m.lathe(
                [(-23, 10), (-12, 14), (-11, 16), (-6, 16), (-6, 13), (-8, 12)],
                [0xEA6837, AMBER, 0xFF863F, 0xFCAC57, WALNUT],
                12,
            )
            fit(m, lambda p: mammoth(p, 0x418C31, GRASS, FOREST, IVORY), (0, 9, 0), (35, 34, 40), (0, -32, 0))
            for x, y, z in [(5, 16, -3), (2, 13, -11), (-8, 20, 3), (-5, 19, 9)]:
                m.ball((x, y, z), (6, 5, 6), GRASS, 8, 4)
    else:
        # A crocus rooted inside the broken tusk.
        carve(
            m,
            [(-20, 3, 4, 0.1), (-20, -6, 3, 2), (-16, -13, 2, 3), (-9, -19, 0, 4), (1, -20, 0, 5), (12, -17, 0, 5.2)],
            IVORY,
            9,
            streak=SNOW,
        )
        m.ball((0, -16, 0), (6, 7, 6), OAK)
        m.ball((-1, -15, 2), (5, 6, 5), IVORY)
        for x in (-14, -6, 8, 15):
            m.ball((x, -21, x % 3), (5, 2, 6), SNOW, 7, 4)
        for angle in (-39, -15, 14, 38):
            m.rod((0, -16, 0), (0.36 * angle, 5 - abs(angle) * 0.2, 1), 1.8, GRASS, 6, 0.14)
        m.rod((0, -18, 0), (0, 13, 0), 1.3, FOREST)
        for j in range(7):
            a = tau * j / 7
            m.ball(
                (4 * sin(a), 14 + j % 2 * 3, 4 * cos(a)),
                (4, 8, 3.5),
                GRAPE if j % 2 else LILAC,
                7,
                5,
                (26 * cos(a), 0, -26 * sin(a)),
            )


def myth(m, i):
    if i == 40:
        # Gilt carp pitcher. The tail loops around the handle.
        m.lathe(
            [
                (-19, 9),
                (-17, 12),
                (-14, 10),
                (-6, 15),
                (5, 13),
                (12, 7),
                (19, 7),
                (23, 13),
                (24, 13),
                (24, 11),
                (20, 6),
                (13, 5),
                (10, 4),
            ],
            [TEAL, SEA, SEA, SEA, MINT, SEA, MINT, TEAL, MINT, TEAL, TEAL, TEAL],
            14,
        )
        m.ball((-6, -2, 0), (12, 12, 13), SEA)
        for s in SIDES:
            for r, c, z in [(3.3, IVORY, 12), (2.3, DARK, 12.45), (1, SNOW, 13)]:
                disc(m, (-10, -1, s * z), r, 1, c)
            m.ball((-16, -6, s * 3), (5, 2, 3), ROSE, 8, 4)
            m.ball((0, -4, s * 13), (6, 4, 2), ROSE, 8, 5, (0, 0, 29))
        carve(m, [(7, -6, 0, 7), (16, -8, 0, 6), (23, -1, 0, 4), (24, 9, 0, 3), (19, 15, 0, 2)], GOLD, 9, streak=SUN)
        for j in range(4):
            m.ball((10 + 3 * j, -6 + 0.35 * j * j, 4), (3.7, 3.7, 1.75), SUN if j % 2 else GOLD, 7, 4)
        for x, y, angle in [(17, 18, -19), (21, 19, -46), (14, 16, 25)]:
            m.ball((x, y, 0), (3.7, 9, 2.8), ROSE, 7, 4, (0, 0, angle))
        for j in range(3):
            for k in range(5):
                x = 3 + j * 3
                m.ball((x, k * 3 - 8 + j % 2, 13 - 0.05 * x * x), (2.2, 2.45, 1.15), SUN if (j + k) % 2 else GOLD, 7, 4)
    elif i == 41:
        m.lathe([(-24, 17), (-22, 19), (-19, 18), (-15, 12), (-12, 11)], [TEAL, MINT, TEAL, SEA], 12)
        m.ball((0, 1, -3), (16, 20, 13), TEAL, 12, 8)
        m.box((0, 4, 3), (23, 25, 18), SEA, 4.6)
        for s in SIDES:
            m.box((s * 6, 7, 12.3), (6, 1.8, 1.9), GOLD, 0.56, (0, 0, s * 13))
            m.box((s * 6, 9, 12.8), (10, 2.5, 2.6), MINT, 0.68, (0, 0, s * 19))
            for j in range(3):
                x = s * (4 + 4 * j)
                carve(
                    m,
                    [
                        (x, 3, 10, 3),
                        (x + s * 3, -2, 13, 3.5),
                        (x + s * 2, -8, 12, 3),
                        (x + s * 5, -13 + j * 2, 11, 1),
                        (x + s * 4, -18 + j * 2, 11, 0.1),
                    ],
                    MINT if j % 2 == 0 else SEA,
                    7,
                    streak=TEAL,
                )
            carve(m, [(0, 0, 14, 2.5), (s * 5, -1, 15, 2), (s * 9, -6, 15, 0.1)], MINT)
            m.ball((s * 16, -18, 6), (4.5,) * 3, LILAC, 7, 5)
        m.box((0, 4, 13), (4, 9, 5), MINT, 1.1)
        carve(m, [(0, -4, 10, 5), (0, -12, 13, 6), (3, -18, 14, 4), (5, -13, 15, 0.4)], SEA, 8, streak=MINT)
        m.rod((0, 14, 0), (0, 17, 0), 12, ROSE, 12)
        for j in range(9):
            a = tau * j / 9
            m.rod((10 * sin(a), 16, 10 * cos(a)), (15 * sin(a), 23 + j % 3 * 2, 15 * cos(a)), 2.2, ROSE, 6, 0.1)
        m.ball((0, 17, 12), (2.1, 2.5, 2), LILAC)
    elif i == 42:
        carve(
            m,
            [
                (-8, 14, 2, 5),
                (-4, 8, 0, 5),
                (-5, 2, 0, 6),
                (-12, -9, 3, 6),
                (-9, -16, 6, 6),
                (0, -18, 7, 5),
                (6, -12, 3, 5),
                (11, -6, 1, 5),
                (16, -3, -1, 4.8),
                (21, -4, -2, 4.4),
                (24, -9, -3, 4),
                (22, -14, -4, 3.8),
                (18, -17, -5, 3.5),
                (12, -16, -6, 3),
                (9, -12, -6, 2.6),
                (10, -6, -7, 2.4),
                (14, 4, -7, 1),
            ],
            TEAL,
            9,
            streak=SEA,
        )
        carve(m, [(-9, 9, 5, 2.6), (-11, 2, 4, 2.9), (-16, -8, 5, 3), (-12, -16, 9, 3), (-4, -20, 10, 0.5)], ROSE)
        for j, (x, y, z) in enumerate(
            [(-9, 7, 7), (-11, 3, 7), (-13, -1, 8), (-15, -5, 9), (-16, -9, 10), (-14, -13, 11), (-11, -17, 12)]
        ):
            m.ball((x, y, z), (3.5, 2.4, 1.8), 0xFF9F54 if j % 2 else 0xF69148, 8, 4, (0, 0, -18 + j * 8))
        for s in SIDES:
            m.ball((-21, 14, 4 + s * 2.7), (1.1, 1.2, 1.1), DARK, 7, 4)
            for j in range(3):
                x = -14 - j * 3
                m.rod((x, 12, 4 + s * 3), (x, 8 - j * 0.56, 4 + s * 3), 0.86, IVORY, 6, 0.05)
        m.ball((-9, 15, 2), (8, 7, 7), SEA)
        m.ball((-16, 13, 4), (8, 4, 5), TEAL, 9, 5, rot=(0, 0, 16))
        m.ball((-15, 9, 4), (8, 2.8, 4), WINE, 9, 4, rot=(0, 0, 27))
        for s in SIDES:
            m.ball((-11, 16, 2 + s * 6), (2, 2, 1), GOLD)
            m.ball((-11, 16, 2 + s * 6.8), (0.8, 1.6, 0.7), DARK)
            m.rod((-18, 13, 4 + s * 3), (-18, 8, 4 + s * 3), 1, IVORY, 6, 0.08)
            for j in range(3):
                m.rod((-6, 14, 2 + s * 4), (4, 10 + j * 5, 2 + s * 8), 3, ROSE, 5, 0.1)
        m.rod((-9, 20, 2), (-9, 22, 2), 5, GOLD, 9)
        for j in (-1, 0, 1):
            m.rod((-9 + 4 * j, 21, 2), (-9 + 6 * j, 27 - abs(j), 2), 1.7, GOLD, 6, 0.1)
        m.rod((14, 3, -7), (20, 13, -7), 3.6, ROSE, 5, 0)
    else:
        fit(m, breaker, (0, -3, -1), (49, 35, 26))
        # Mirror the curl so the staff follows its leading edge.
        for point in m.points:
            point.x *= -1
        m.faces = [f[::-1] for f in m.faces]
        m.rod((-21, -19, 11), (16, 18, 11), 1.3, SKY, 9)
        fork(m, 14, 16, 11, 1.1, -45)
        m.rod((-22, -20, 11), (-18, -16, 11), 1.7, GOLD)


def arcade(m):
    m.box((0, -13, 0), (32, 19, 26), BLUE, 1.7)
    m.box((0, 5, -5), (32, 25, 17), SKY, 1.4)
    m.box((0, 5, 4), (27, 23, 3), DARK, 1.4, (-10, 0, 0))
    for s in SIDES:
        m.box((s * 14.5, 1, 0), (3, 36, 24), 0x177ED9, 1.4)
        m.ball((s * 6, 6, 5.7), (1.8, 1.9, 1.2), GOLD, 6, 4)
    m.path([(-5, 2, 6), (0, 0, 7), (5, 2, 6)], 0.88, GOLD, 6)
    m.box((0, 19, 0), (33, 8, 26), SKY, 1.65)
    m.box((0, 19, 13), (28, 6, 1), DARK, 0.4)
    for w, h in [(5, 1.7), (1.7, 5)]:
        m.box((0, 19, 14), (w, h, 1), LIME)
    m.box((0, -7, 12), (34, 4, 12), SKY, 1)
    m.rod((-7, -6, 13), (-7, -1, 13), 1.1, DARK)
    m.ball((-7, 0, 13), (2.45,) * 3, RED, 8, 6)
    for x, c in [(4, GRASS), (9, RED)]:
        m.rod((x, -6, 13), (x, -4, 13), 2, c)
    for x in range(1, 12, 2):
        m.box((x, -15, 13), (1, 5, 0.4), DARK)


def build(m, i, ink):
    if i == 0:
        trophy(m, ink)
    elif i in (1, 6, 10, 30, 44):
        bound(m, i, ink)
    elif i in (2, 14):
        glass(m, i)
    elif i in (3, 4, 28):
        frame(m, i, ink)
    elif i == 5:
        typewriter(m, ink)
    elif i in (7, 31):
        open_book(m, i, ink)
    elif i in (8, 15):
        ceramics(m, i)
    elif i in (9, 21, 22, 23, 24, 25):
        hifi(m, i, ink)
    elif i in (11, 12):
        guard(m, i == 11)
    elif i in (13, 34, 35, 36, 37, 39):
        garden(m, i)
    elif i in (16, 17, 38):
        fossil(m, i, ink)
    elif i in (18, 19, 20):
        seal(m, i)
    elif i in (26, 27, 29, 32, 33):
        travel(m, i, ink)
    elif 40 <= i <= 43:
        myth(m, i)
    elif i == 45:
        arcade(m)
    else:
        raise IndexError(i)
