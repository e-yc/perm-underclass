"""Space branch of Training Combos. +Y is up and +Z faces the player."""

from math import sin, cos, tau
from mesh import Model
from finish import stamp

INK, SLATE, STEEL, SILVER = 0x1C1937, 0x444769, 0x7886AA, 0xC2CBE3
WHITE, IVORY, TAN = 0xFFFEFA, 0xFFFCCF, 0xCEBA92
COPPER, BRASS, GOLD, LIGHT = 0xA8522D, 0xD98C2B, 0xFFC74A, 0xFFF18E
BLUE, SEA, AQUA, ICE = 0x123469, 0x197BB2, 0x44EEF1, 0xBAFFFF
BOTH = (-1, 1)


def orbit(m, radius, width, depth, tilt, color, offset=(0, 0, 0), n=36):
    ring = Model()
    ring.ring((0, 0, 0), radius, radius - width, depth, color, n)
    m.add(ring, offset, tilt)


def rocket(m, ink):
    red, ruby, cherry = 0xE01912, 0x930606, 0xFF6453
    hull = Model()
    hull.lathe(
        [(-26, 3.3), (-24, 3.1), (-20, 3.9), (-19, 4.5), (-18, 4.5),
         (-14, 6.4), (-6, 8.5), (2, 9.5), (10, 9.1), (16, 7.6), (19, 6.4),
         (19.7, 6.3), (23, 5), (28, 2.3), (31, 0)],
        [BRASS, GOLD, ruby, red, TAN, 0xE9D9AD, IVORY, IVORY, IVORY, IVORY,
         ruby, red, red, 0xF32719], 20)
    hull.rod((0, -26.4, 0), (0, -25, 0), 2.6, ruby, 12)
    hull.rod((0, -26.7, 0), (0, -26.2, 0), 1.8, LIGHT, 12)
    # Four swept stabilizers, with a curved leading edge and a darker web.
    fin = Model()
    fin.poly([(6, -2), (11, -4), (15, -9), (17, -15), (17.6, -20),
              (17, -26), (14.5, -20), (11, -17), (5.4, -14)], -1.35, 1.35, ruby)
    for sign in BOTH:
        fin.poly([(7, -2.9), (11, -4.6), (14.5, -9), (16.3, -15), (17, -22),
                   (14.2, -15), (10.4, -11), (7, -9)], *sorted((sign * 1.1, sign * 1.58)), red)
        fin.poly([(8, -3.9), (10.8, -5), (14, -9.5), (11.2, -7)], *sorted((sign * 1.55, sign * 1.75)), cherry)
    for angle in range(0, 360, 90):
        hull.add(fin, rot=(0, angle, 0))
    # The raised bezel sits on a saddle which sinks into the tapered hull.
    hull.rod((0, 8, 6), (0, 8, 9.85), 5.8, INK, 16)
    hull.ring((0, 8, 10.1), 5.65, 4.35, 1.5, STEEL, 16)
    hull.ring((0, 8, 10.8), 5.25, 4.55, .6, SILVER, 16)
    hull.ball((0, 8, 10), (4.15, 4.15, 1.94), 0x299995, 16, 8)
    hull.ball((-1.1, 9.3, 11.46), (2.1, 1.3, .36), 0x8CEBFD, 10, 5, (0, 0, 34))
    hull.ball((-1.7, 9.8, 11.78), (.77, .77, .28), WHITE, 7, 4)
    hull.box((0, 6, -8.8), (6.4, 11, 1.7), TAN, .52)
    for y in (3, 5, 7, 9):
        hull.box((0, y, -9.64), (4.7, .99, .45), SLATE)
    m.add(hull, rot=(5, 11, 0))


def station(m, ink):
    # Tubular habitation ring, four radial connecting tubes and a command pod.
    lab = Model()
    for y, r, w, d, c in [(-2.6, 16.5, 6.4, 2.3, COPPER), (-1.1, 16.95, 6.9, 2.4, SILVER),
                           (1.4, 16.7, 6.7, 3, WHITE), (2.85, 15.75, 5, .8, IVORY)]:
        orbit(lab, r, w, d, (90, 0, 0), c, (0, y, 0), 24)
    lab.lathe([(-9, 3.7), (-8, 5), (-6, 5), (-4, 6), (4, 6), (6, 7.5),
               (10.5, 7.5), (12, 6.5), (13, 4.8), (13.5, 3.8), (14, 3.1)],
              [INK, GOLD, STEEL, SILVER, COPPER, WHITE, WHITE, IVORY, GOLD, INK], 14)
    lab.ball((0, 13.9, 0), (2.48, 1.8, 2.48), SEA, 10, 6)
    for angle in range(0, 360, 90):
        boom = Model()
        boom.rod((3, 0, 0), (19, 0, 0), 2.15, WHITE, 8)
        boom.rod((9, 0, 0), (13, 0, 0), 2.68, GOLD, 8)
        boom.rod((15, 0, 0), (17.8, 0, 0), 2.9, COPPER, 8)
        boom.rod((17.6, 0, 0), (19.5, 0, 0), 2.6, WHITE, 8)
        if angle in (90, 270):
            boom.rod((18, 0, 0), (23, 0, 0), 1.25, SLATE, 8)
            boom.rod((22, 0, 0), (24.5, 0, 0), 1.9, GOLD, 8)
        lab.add(boom, rot=(0, angle, 0))
    for j in range(12):
        module = Model()
        module.box((0, .23, 16.76), (3.8, 1.6, .55), BLUE, .24)
        module.box((-.6, .46, 17.07), (1.7, .43, .16), AQUA)
        lab.add(module, rot=(0, j * 30 + 15, 0))
    m.add(lab, rot=(51, 0, 39))
    for s in BOTH:
        wing = Model()
        wing.box((0, 0, 0), (15.2, 10.7, 2.4), COPPER, .55)
        wing.box((0, 0, .4), (14.85, 10.35, 2.14), GOLD, .39)
        wing.box((0, 0, 1.36), (13.7, 9.3, .65), INK)
        for col in range(4):
            x = (col - 1.5) * 3.3
            for row in range(3):
                y = (row - 1) * 2.94
                wing.box((x, y, 1.69), (2.97, 2.6, .28), 0x1A3A84)
                wing.box((x, y + .52, 1.88), (2.84, .62, .15), 0x4389C6)
        wing.box((0, 0, -1.2), (14.3, 8.8, .45), SLATE)
        for a in BOTH:
            wing.box((0, 0, -1.47 + a * .12), (15, .94, .46), STEEL, rot=(0, 0, a * 31))
        pair = Model()
        pair.add(wing, (18.8 * s, 0, 3), (18, -s * 8, 0))
        m.add(pair, rot=(0, 0, 39))


def world(m, ink):
    # Coastlines follow a longitude grid around the whole planet. Only
    # exposed shore edges receive cliffs, so land has a continuous surface.
    ocean = [(20 * sin(i * tau / 32), 20 * cos(i * tau / 32)) for i in range(-8, 9)]
    ocean[0], ocean[-1] = (-20, 0), (20, 0)
    m.lathe(ocean, [BLUE] * 3 + [0x2393C6] * 3 + [0x3AC2F5] * 10, 32)
    land = set()
    for i, j, widths in [
        (-6, 6, [6, 7, 6, 7, 4, 5, 4, 2, 1]), (-2, 3, [2, 3, 1]),
        (6, 6, [6, 8, 7, 4, 2, 3, 5, 6, 6, 3, 2]), (5, -2, [3, 4, 5, 5]),
        (0, -2, [2, 3, 4, 4, 3, 2]), (-12, 2, [3, 4, 4, 5, 2, 2, 1]),
        (-17, 5, [4, 5, 4, 3, 2]), (14, -1, [3, 5, 7, 6, 3]),
        (1, 5, [1]), (1, 1, [1]), (-11, -5, [2, 3]),
    ]:
        for d, w in enumerate(widths):
            land.update(((i + k - w // 2) % 32, j - d) for k in range(w))

    def point(a, b, r):
        u, v = a * tau / 32, b * tau / 32
        return r * sin(u) * cos(v), r * sin(v), r * cos(u) * cos(v)

    for i, j in sorted(land):
        corners = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
        top = [point(a, b, 21) for a, b in corners]
        light = 0xA6EB2D if j > 0 else 0x52CA28
        m.face(top, light if (i + j * 2) % 5 else 0x41B717)
        for k, (dx, dy) in enumerate([(-1, 0), (0, -1), (1, 0), (0, 1)]):
            if ((i + dx) % 32, j + dy) not in land:
                m.face([point(*corners[k-1], 19.6), point(*corners[k], 19.6), top[k], top[k-1]], 0x1A6E1F)
    for angle, lean, size in [(23, 7, 1), (-8, -5, .73), (-137, 25, .75)]:
        tree = Model()
        tree.rod((0, 18, 0), (0, 24, 0), 1.14, 0x905329, 7, .75)
        for x, y, z, r, c in [(-2, 23, 0, 2.7, 0x21952D), (1, 24, 1, 3, 0x40C729),
                              (0, 26, -1, 2.7, 0x84E238), (.5, 25, 2, 1.6, 0xAAFC50)]:
            tree.ball((x * size, y, z * size), (size * r,) * 3, c, 8, 5)
        m.add(tree, rot=(lean, 0, angle))
    band = Model()
    band.ring((0, 0, 0), 31, 27.8, 1.2, BRASS, 48)
    band.ring((0, 0, .64), 30.6, 28.1, .4, LIGHT, 48)
    band.ball((28.6, 7, 0), (2.55,) * 3, 0x36BEEB, 10, 6)
    m.add(band, rot=(-63, 0, 26))


def radio(m, ink):
    purple, violet, pink = 0x9329BB, 0x530969, 0xDA8CFC
    box = Model()
    box.box((0, 0, 0), (48, 21, 15), violet, 1.75)
    box.box((0, 0, 1), (47.8, 20.8, 14.7), purple, 1.3)
    box.box((0, 9.87, 7.58), (45.5, 1.12, 1.21), pink, .38)
    for s in BOTH:
        x = s * 15.8
        box.rod((x, 0, 8), (x, 0, 9.6), 7.53, INK, 20)
        box.ring((x, 0, 9.63), 7.32, 6.04, 1.52, GOLD, 20)
        box.ring((x, 0, 9.59), 5.64, 4.45, 1.1, 0x45404B, 16)
        box.ball((x, 0, 9.45), (3, 3, 1.42), 0x343039, 12, 6)
        box.ball((x - .7, 1, 10.81), (.9, .55, .18), 0x898393, 7, 4)
        box.rod((x, 10, 0), (x, 12, 0), 2.25, BRASS, 12)
        box.rod((x, 11.7, 0), (x, 12.5, 0), 2.36, GOLD, 12)
        box.box((x, -10.5, 0), (7, 1.75, 10), INK, .6)
        box.rod((s * 9, 10, -4), (s * 9, 21, -4), 1.05, violet, 8)
        for j in range(5):
            box.box((s * 23.96, 1 - j * 1.8, 0), (.32, .97, 8), violet)
    box.rod((-9, 21, -4), (9, 21, -4), 1.05, pink, 8)
    box.box((0, 1.8, 8.5), (15, 12.8, 1.5), GOLD, .5)
    box.box((0, 1.8, 9.17), (13.7, 11.48, .91), BLUE)
    # Deskew the little turquoise oscilloscope trace from its isometric tile.
    pixels = {(x, y): ink.get((21 + x, 31 + y + x // 3), BLUE) for x in range(12) for y in range(9)}
    stamp(box, pixels, (0, 1.8, 9.71), 12.64, 10)
    for x in range(-6, 7, 3):
        box.box((x, -6.5, 8.7), (2.24, 2.75, 2.5), LIGHT if x == -3 else GOLD, .42)
    box.box((0, -2, -7.5), (19, 10.7, 1.1), INK, .4)
    box.box((0, -2, -8.05), (17.5, 9, .49), violet)
    for s in BOTH:
        for n in range(4):
            box.box((s * 16, 5 - n * 2, -7.5), (9, .91, .6), SLATE)
    box.rod((0, 10, 1.5), (0, 15, 1.5), 2, STEEL, 8)
    # Open dish and receiver suspended above the dial.
    dish = Model()
    dish.lathe([(-2.3, 1), (-1.4, 4), (0, 6.7), (1, 7.2), (1.5, 7.1), (1.2, 6.3),
                (-.45, 3.7), (-1.2, 1)], [STEEL, SILVER, WHITE, WHITE, STEEL, 0x93929C, SLATE], 16)
    dish.rod((0, -1, 0), (0, 6, 0), .7, STEEL, 8)
    dish.ball((0, 6, 0), (1.45,) * 3, GOLD, 8, 4)
    box.add(dish, (0, 16.8, 2), (39, 0, 28))
    m.add(box, rot=(18, -19, -6))


def engine(m, ink):
    violet, plum, lilac, gem = 0x372058, 0x674887, 0xD7A5FF, 0xD017BE
    machine = Model()
    # Octagonal plinth with a gilded power bus and inset drive modules.
    machine.lathe(
        [(-26, 14), (-25, 16.3), (-23.6, 16.3), (-22, 15), (-21, 15),
         (-19.8, 14.4), (-10, 14.4), (-9, 15.1), (-7.6, 15.1), (-6.7, 14.3),
         (-5, 14.3), (-3, 11.6), (-2.6, 8), (-1.2, 7.5), (.3, 7.5),
         (1.4, 6.4), (4.8, 5.7), (5.5, 6.6), (6.6, 6.6), (7, 4)],
        [INK, BRASS, GOLD, INK, plum, violet, INK, BRASS, GOLD,
         INK, plum, violet, GOLD, BRASS, SLATE, COPPER, GOLD, INK, AQUA], 16)
    for j in range(8):
        panel = Model()
        panel.box((0, -15, 13.9), (9, 11.6, 1.84), plum, .8)
        panel.box((0, -15, 14.7), (5.4, 8.7, 1.48), violet, .64)
        panel.poly([(0, -10.9), (2.98, -15), (0, -19.1), (-2.98, -15)], 15, 16, BRASS)
        panel.poly([(0, -12), (1.95, -15), (0, -18), (-1.95, -15)], 15.8, 16.5, GOLD)
        panel.poly([(0, -12.4), (.05, -15), (-1.5, -15)], 16.4, 16.65, WHITE)
        panel.box((-4.1, -12.74, 14.8), (.64, 5.45, .42), lilac)
        machine.add(panel, rot=(0, j * 45, 0))

    # Gyroscope. The outer band rotates in a different plane from the
    # inner bearing. Six cabochons are mounted around a third axis.
    center = (0, 13.5, 0)
    orbit(machine, 21.4, 2.15, 2.26, (-78, 0, -8), BRASS, center)
    orbit(machine, 21.66, .85, .88, (-78, 0, -8), GOLD, center)
    orbit(machine, 12.75, 2, 2.8, (-90, 0, 8), COPPER, center)
    orbit(machine, 13, 1.36, 1.43, (-90, 0, 8), GOLD, center)
    carrier = Model()
    carrier.ring((0, 0, 0), 17.1, 14, 2.5, violet, 32)
    carrier.ring((0, 0, .95), 17.3, 16.7, 1.22, lilac, 32)
    for j in range(6):
        a = (j + .5) * tau / 6
        x, y = 15.66 * cos(a), 15.66 * sin(a)
        carrier.rod((x, y, -1.7), (x, y, 1.75), 3.34, GOLD, 8)
        carrier.ball((x, y, 1.65), (2.99, 2.99, 2.14), gem, 8, 4)
        carrier.ball((x - .72, y + .51, 3.28), (1.05, 1.3, .65), lilac, 6, 4)
    machine.add(carrier, center, (-85, 0, 1))

    # Independently colored crystal facets keep the core bright at belt size.
    core = Model()
    core.lathe([(-6, 0), (-2, 8.8), (1, 9.36), (5, 7.2), (16, 0)], AQUA, 8)
    for i in range(8):
        tint = (0x19D9D6, 0x0CA9B5, SEA, 0x18DBEB, ICE, WHITE, AQUA, 0x0C839C)[i]
        core.inks[i] = BLUE
        core.inks[8 + i] = SEA if i % 2 else 0x0C839C
        core.inks[16 + i] = ICE if i == 5 else tint
        core.inks[24 + i] = tint
    machine.add(core, (0, 16.3, 0), (0, 10, 0))
    m.add(machine, rot=(19, -6, 0))


def build(m, index, ink):
    builders = {11: rocket, 12: station, 13: world, 14: radio, 15: engine}
    builders[index](m, ink)
