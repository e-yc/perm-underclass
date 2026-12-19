"""Small, high-contrast fittings for mixed prints."""

from math import cos, sin, tau

from mathutils import Vector
from mesh import Model


INK, STEEL, SILVER = 0x1B2036, 0x536586, 0xB4CDE4
BRASS, GOLD, GLEAM = 0xBA6127, 0xFFAD33, 0xFFE183
WINE, RUBY, ROSE = 0x7D1D47, 0xC62B54, 0xFF6275


def lock(m):
    # A bent chrome bar, with an open centre and sockets in the lock body.
    for j in range(9):
        arc = j*tau/16
        row = []
        for i in range(8):
            angle = i*tau/8
            r = 12 + 4.2*cos(angle)
            row.append((r*cos(arc), 10 + r*sin(arc), -4.2*sin(angle)))
        if j:
            m.bridge(prev, row, SILVER)
        prev = row
    for x in (-12, 12):
        m.rod((x, -1, 0), (x, 10.1, 0), 4.2, SILVER, 8)
        m.rod((x, .5, 0), (x, 3.5, 0), 5.7, STEEL, 8)
    m.box((0, -11, 0), (43, 27, 20), BRASS, 3)
    m.box((0, -10, 0), (42, 25.8, 21.5), GOLD, 2.8)
    m.box((0, -1, 10.65), (32, 1.9, 1), GLEAM)
    m.rod((0, -8, 10), (0, -8, 11.5), 5.3, INK, 10)
    m.poly([(-5, -19), (5, -19), (1.6, -8), (-1.6, -8)], 10, 11.4, INK)


def sprout(m):
    # The leaf blades fold around their raised central veins.
    for angle, tilt, height in ((57, -19, -1), (-44, 17, 2)):
        leaf = Model()
        edge = [(0, 0, 0), (6, 4, 1), (9, 12, 0), (7, 20, -1), (0, 29, -4),
                (-7, 20, -1), (-9, 12, 0), (-6, 4, 1)]
        for i, p in enumerate(edge):
            q = edge[i-1]
            leaf.face([q, p, (0, 13, 5)], 0x55CB48 if i in range(1, 5) else 0x94EB5D)
            leaf.face([p, q, (0, 13, -2)], 0x229765)
        leaf.rod((0, 0, 0), (0, 13, 5), 1.7, 0x188751, 6, 1)
        leaf.rod((0, 13, 5), (0, 24, -1.75), 1, 0x188751, 6, 0)
        m.add(leaf, (0, height, 0), (0, tilt, angle))
    m.rod((0, -16, 0), (0, 4, 0), 3.2, 0x29985D, 7, 1.8)
    m.ball((0, -19, 0), (17, 7, 11), 0x603538, 10, 5)
    for x, z, r in ((-11, 2, 7), (12, 1, 6), (3, 6, 5)):
        m.ball((x, -18, z), (r, r*.85, r), 0xAB6442, 7, 4)


def trident(m):
    # The middle tine extends above the others. Each has a sharp central ridge.
    m.rod((0, -27, 0), (0, 20, 0), 3.9, BRASS, 10)
    m.rod((0, -23, 0), (0, -9, 0), 4, 0x227F87, 10)
    for y in (-26, -9):
        m.rod((0, y, 0), (0, y+3, 0), 5.3, GOLD, 10)
    for s in (-1, 1):
        arm = [(0, -5), (13, -3), (20, 4), (20, 17), (14, 17),
               (14, 7), (10, 3), (0, 2)]
        m.poly([(s*x, y) for x, y in arm], -3, 3, GOLD)
    for x, y in ((-17, 14), (17, 14), (0, 20)):
        rim = [(x, y-2, 0), (x+7, y-4, 0), (x, y+11, 0), (x-7, y-4, 0)]
        for i, p in enumerate(rim):
            q = rim[i-1]
            m.face([q, p, (x, y+1, 4.5)], GOLD if i == 2 else GLEAM)
            m.face([p, q, (x, y+1, -4.5)], BRASS)
    m.box((0, -1, 0), (10, 10, 9), GLEAM, 1.4, (0, 0, 45))
    m.box((0, -1, 4.5), (6, 6, 3), 0x10BEBC, 1, (0, 0, 45))


def baseball(m):
    # One continuous figure-eight seam around two panels of white leather.
    m.ball((0, 0, 0), (20, 20, 20), 0xFFF5D8, 14, 10)

    def seam(t):
        a, b = .715, .285
        u = a*cos(t) + b*cos(3*t)
        v = a*sin(t) - b*sin(3*t)
        return Vector(((u+v)/2**.5, (u-v)/2**.5, 2*(a*b)**.5*sin(2*t)))

    for i in range(65):
        t = tau*i/64
        normal = seam(t)
        along = (seam(t+.01) - seam(t-.01)).normalized()
        across = normal.cross(along)
        p = normal*20.16
        row = [p + across*.7, p - across*.7]
        if i:
            m.face([*prev, *row[::-1]], 0xA32145)
        if i % 2:
            stitch = across*2.55 + along*.95
            m.rod(p-stitch, p+stitch, 1, 0xE52B40, 4)
        prev = row


def pencil(m):
    # Chisel the exposed cedar to a point. A double crimp holds the eraser.
    pen = Model()
    pen.lathe([(-32, 0), (-27, 2.8), (-19, 7.4), (16, 7.4)],
              [INK, 0xFFCA7F, GOLD], 6)
    pen.lathe([(15, 7.5), (16, 8), (17.5, 8), (18, 7.6), (21, 7.6),
               (21.5, 8), (23, 8), (24, 7.5)],
              [STEEL, SILVER, INK, STEEL, INK, SILVER, STEEL], 12)
    pen.lathe([(23, 7.2), (30, 7.2), (31, 6)], [0xF45C57, ROSE], 12)
    pen.box((0, 2, 6.35), (3, 28, .5), GLEAM)
    pen.box((0, 7, -6.35), (3, 10, .5), BRASS)
    m.add(pen, rot=(0, 0, -30))


def ribbon(m):
    # Hollow satin loops. The free edge curls forward away from the knot.
    outer = [(1, 1), (13, -3), (24, -2), (29, 4), (29, 12),
             (24, 18), (17, 18), (10, 14), (1, 5)]
    inner = [(6, 3), (14, 1), (22, 2), (24, 5), (24, 10),
             (21, 13), (17, 13), (13, 11), (6, 5)]
    for s in (-1, 1):
        def loop(points, z):
            return [(s*x, y, z+x*.17) for x, y in points[::s]]

        front, back = loop(outer, 4), loop(outer, -6)
        rim, lining = loop(inner, 4), loop(inner, -6)
        m.bridge(back, front, RUBY)
        m.bridge(front, rim, 0xED4160)
        m.bridge(rim, lining, WINE)
        m.bridge(lining, back, RUBY)
        tail = [(1, 3), (11, 2), (16, -9), (23, -16), (14, -16), (11, -23), (3, -11)]
        m.poly([(s*x, y) for x, y in tail], -5, -1, RUBY)
        m.poly([(s*x, y) for x, y in [(2, 0), (11, -1), (16, -9)]], -1.1, -.5, WINE)
    m.box((0, 2, 1), (15, 16, 17), WINE, 3.5)
    m.box((0, 2, 5), (13, 16.5, 11), RUBY, 3)
    m.box((0, 7, 10), (8, 2, 1.4), ROSE, .6)


def controller(m):
    m.box((0, 0, 0), (62, 31, 13), 0xD0DDE0, 2.6)
    m.box((0, 0, 6.2), (57, 24, 2), STEEL, .8)
    m.box((0, 0, 7), (55, 22, 1.6), 0x30364C, .6)
    # Cross-shaped rocker, two rubber buttons and a pair of red plungers.
    cross = [(-3, -9), (3, -9), (3, -3), (9, -3), (9, 3), (3, 3),
             (3, 9), (-3, 9), (-3, 3), (-9, 3), (-9, -3), (-3, -3)]
    for scale, depth, color in ((1.1, 8.2, SILVER), (.91, 10.8, INK)):
        m.poly([(x*scale-16, y*scale) for x, y in cross], 7, depth, color)
    for y in (4, 8):
        m.box((0, y, 7.9), (10, 2.2, .7), STEEL)
    m.box((0, -4, 7.8), (11, 6, 1.4), SILVER, .5)
    for x in (-2.5, 2.5):
        m.box((x, -4, 8.8), (3.8, 2.7, 1.9), INK, .6)
    for x, y in ((11, -4), (21, 1)):
        m.rod((x, y, 7), (x, y, 8.5), 5.25, SILVER, 10)
        m.rod((x, y, 8.5), (x, y, 11), 4.2, 0xEC3940, 10, 3.9)
    for x in (-24, 24):
        m.rod((x, 0, -7), (x, 0, -6), 2, STEEL, 6)
