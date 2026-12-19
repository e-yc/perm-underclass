"""Wildlife collection. The front of a miniature faces +Z, and +Y is up."""

from math import cos, sin, tau
from mesh import Model
from figures import _carve as curve

BOTH = (-1, 1)
WHITE, IVORY, CREAM = 0xFFFFFC, 0xFFF8DE, 0xFFDF95
INK, OCEAN, SKY, FROST = 0x141425, 0x134780, 0x45DFFC, 0xC2F9FF
BARK, NUT, HONEY, GOLD, SUN = 0x642C19, 0x994B20, 0xD78022, 0xFFB91A, 0xFFEC54
PINE, LEAF, GRASS, LIME, LIGHT = 0x19632D, 0x309B38, 0x65CE32, 0xB5EA2C, 0xE3FF79
RED, BERRY, PINK, BLUSH = 0xEC2D32, 0xBA205B, 0xFF5CA4, 0xFFBFE2


def petal(m, base, length, width, colors, rot, bend=0, vein=False):
    """A double-curved blade with raised midrib, thin edges and tapered tip."""
    leaf = Model()
    sections = [(.00, .14), (.25, .71), (.52, 1), (.79, .68), (1, .044)]
    outline = [(1, 0), (.38, -.22), (-.38, -.22), (-1, 0), (-.4, .23), (0, .36), (.4, .23)]
    midrib = []
    for j, (t, f) in enumerate(sections):
        w, y, z = width * f, length * t, bend * t * t
        row = [(a * w, y, b * w + z) for a, b in outline]
        if j == 0:
            leaf.face(row[::-1], colors[0])
        else:
            for k in range(len(row)):
                shade = 0 if k in (1, 2, 3) else (1 if k in (4, 5) else 2)
                leaf.face([prev[k - 1], prev[k], row[k], row[k - 1]], colors[shade])
        prev = row
        midrib.append((0, y, z + .35 * w, width * (.071 - .06 * t)))
    leaf.face(row, colors[2])
    if vein:
        curve(leaf, midrib, LIGHT, 5)
    m.add(leaf, base, rot)


def bloom(m, base, count, length, width, distance, colors, tilt=0, phase=0):
    """One whorl of petals, facing +Z."""
    for i in range(count):
        a = i * tau / count + phase * tau / 360
        x, y, z = base
        petal(m, (x - distance * sin(a), y + distance * cos(a), z),
              length, width, colors, (tilt + (i % 2) * 5, 0, a * 360 / tau))


def pot(m, r, h, paint, rim, glaze):
    """Thrown terracotta, with a rolled lip, foot, and recessed soil."""
    profile = [(-1, .63), (-.94, .71), (-.83, .71), (-.4, .84), (-.28, .87),
               (-.24, .93), (-.2, .985), (.045, 1), (.094, .96), (.094, .854),
               (.04, .816), (-.095, .816)]
    m.lathe([(y * h, x * r) for y, x in profile],
            [BARK, paint, paint, NUT, BARK, rim, rim, glaze, rim, paint, 0x402327], 18)
    m.rod((0, -.102 * h, 0), (0, -.036 * h, 0), r * .815, 0x442526, 18)
    for j in range(13):
        a = tau * j / 13
        k = r * (.43 + .2 * sin(14 * j))
        c = (0x7A4340, 0x63382B, 0x995E46)[j % 3]
        m.ball((k * cos(a), -.049 * h, k * sin(a)), (.128 * r, .076 * r, .11 * r), c, 6, 3)


def sprout(m, ink):
    s = Model()
    pot(s, 15.6, 20.5, 0xA65A39, 0xDF803E, 0xFFC575)
    curve(s, [(0, -2, 0, 1.55), (.21, 2, 0, 1.25), (-.07, 7.9, 0, 1.04),
              (-1.9, 11.6, 0, .6)], 0x6D9826, 8, streak=LIME)
    petal(s, (0, 7.8, 0), 23.7, 5.97, (PINE, 0x91D22A, 0xC7F949), (14, -14, 39), -2.2, True)
    petal(s, (.24, 7.53, 0), 22.45, 5.72, (PINE, 0xBEFA4A, 0x89CF26), (15, 19, -43), -1.3, True)
    m.add(s, rot=(17, -3, 0))


def sunflower(m, ink):
    f = Model()
    pot(f, 8.9, 10.6, 0xBD6419, 0xFD940C, 0xFFE223)
    curve(f, [(0, -1, 0, 1.9), (.47, 9, -.6, 1.82), (-.5, 21, -1.66, 1.58),
              (0, 25, -2, 1.95)], 0x49BA0A, 8, streak=GRASS)
    petal(f, (-.46, 4.24, 0), 13.7, 5.64, (PINE, 0x61D605, LEAF), (28, -26, 84), 2, True)
    petal(f, (.7, 6.28, -.33), 13.32, 4.45, (PINE, GRASS, 0x4AC407), (-12, -16, -67), 1.8, True)
    face = Model()
    face.ball((0, 0, -2.5), (8.1, 8.1, 3.82), PINE, 14, 6)
    bloom(face, (0, 0, -3.6), 9, 7.6, 2.93, 4.65, (LEAF, PINE, LEAF), -16)
    bloom(face, (0, 0, -1.57), 15, 11.45, 3.81, 6.4, (HONEY, GOLD, 0xFFDB0C), -2)
    bloom(face, (0, 0, -.26), 15, 11.63, 3.16, 6.66, (0xDA8611, 0xFFF116, 0xFFD00D), 10, 12)
    face.ball((0, 0, 1.12), (10.7, 10.7, 3.95), 0x500E00, 20, 8)
    face.ball((-.12, .79, 1.94), (9.61, 9.42, 3.81), 0x893800, 18, 8)
    for j in range(19):
        a = tau * j / 19
        face.ball((7.38 * cos(a), .72 + 7.38 * sin(a), 4.19), (.82, .82, .51), 0xA14B02, 6, 3)
    face.ball((-3.82, 4.34, 5.04), (2.04, 2.58, .48), HONEY, 9, 4, (0, 0, -33))
    face.ball((-4.32, 4.64, 5.45), (.96, 1.32, .34), SUN, 8, 4, (0, 0, -33))
    f.add(face, (0, 26.62, 0), (-12, -7, 2))
    m.add(f, rot=(11, 4, 0))


def cactus(m, ink):
    potting = Model()
    pot(potting, 11.2, 15.6, 0x52CBB8, 0x226D66, 0xA4F9F0)
    for j in range(8):
        tile = Model()
        tile.poly([(-3.64, -9.2), (0, -5.44), (3.64, -9.2), (0, -12.96)], 7.23, 9.48,
                  0xFFCF53 if j % 2 == 0 else 0xE68816)
        potting.add(tile, rot=(0, 45 * j, 0))
    potting.lathe([(-1, 4.3), (7, 5.23), (21, 5.97), (26, 5.67), (29, 4.28), (31, 0)],
                  [PINE, 0x24771A, 0x339E13, GRASS, GRASS], 12)
    for j in range(8):
        rib = Model()
        curve(rib, [(0, -.5, 3.72, 1), (0, 10, 4.65, 1.68), (0, 24, 5.29, 1.71),
                    (0, 27.6, 4.66, 1.42), (0, 30, 2, 1.1)], 0x5BCB20 if j % 2 else 0x459F15,
              6, ref=(1, 0, 0))
        for y in range(6 + 3 * (j % 2), 27, 7):
            z = 5.37 + .057 * y
            rib.rod((0, y, z - .83), (0, y + 1.15, z + 1.42), .64, CREAM, 5, 0)
        potting.add(rib, rot=(0, j * 45, 0))
    for s in BOTH:
        y = 23 + s * 2
        curve(potting, [(3 * s, y - 13, 0, 2.54), (9 * s, y - 12.2, 0, 2.74),
                        (12 * s, y - 9, 0, 2.58), (12.6 * s, y - 3.2, 0, 2.81),
                        (12.6 * s, y - .86, 0, 1.18)], 0x419F0D, 8, streak=GRASS)
        for a in (0, 1):
            potting.rod((12.6 * s, y - 5, 1.7), ((13 + a * 4) * s, y - 3.9, 4.1 - a * 2.5), .57, CREAM, 5, 0)
    for x, y, r in [(-12.6, 21, 2.83), (12.6, 25, 2.52), (0, 31, 6.13)]:
        flower = Model()
        bloom(flower, (0, 0, 0), 7, r, .51 * r, .1 * r, (BERRY, PINK, BLUSH), 33)
        flower.ball((0, 0, r * .41), (.39 * r,) * 3, SUN, 8, 4)
        potting.add(flower, (x, y - .73, 0), (-62, 0, -.95 * x))
    m.add(potting, rot=(12, 7, 0))


def toadstool(m, base, scale, tilt):
    f = Model()
    f.lathe([(0, 7.5), (2, 8.33), (6, 7.48), (12, 5.36), (19, 4.66), (23, 6.8)],
            [NUT, 0xCA955D, 0xFFE9AC, IVORY, 0xCCA06C], 14)
    f.lathe([(18.82, 4.56), (17.46, 6.84), (18.22, 8.3), (19.4, 6.68), (21.1, 5.28)],
            [NUT, 0xDEAC64, CREAM, 0xC38046], 14)
    # A shaded underside, with radial gills that disappear beneath the red rim.
    f.lathe([(22, 6.4), (19.6, 16.4), (19.84, 18.07), (21, 18.65),
             (25.32, 16.38), (31.9, 11.93), (36.34, 5.76), (37.34, 0)],
            [0xA46029, 0xFFE8A5, 0x66051A, 0x99051E, 0xD31024, 0xEF0923, 0xF71939], 20)
    for j in range(18):
        rib = Model()
        rib.rod((7, 21.5, 0), (16.2, 19.53, 0), .71, 0xF6CB72, 5, .4)
        f.add(rib, rot=(0, j * 20, 0))
    for j in range(7):
        patch = Model()
        r = (4.1, 3, 2.12, 4, 3.23, 3, 4.65)[j]
        patch.ball((0, 28, 14.46), (r, r * 1.16, 1.29), WHITE, 9, 5, (-33, 0, 0))
        patch.ball((0, 23, 16.86), (r * .45, r * .45, .83), CREAM, 7, 4)
        f.add(patch, rot=(0, j * 360 / 7 - 27, 0))
    f.ball((1.43, 36.45, 3.59), (2.32, .9, 3.56), IVORY, 8, 5, (16, 0, -5))
    f.points = [p * scale for p in f.points]
    m.add(f, base, (0, 0, tilt))


def mushroom(m, ink):
    grove = Model()
    grove.ball((0, -.19, 0), (18.6, 5.02, 14.71), 0x2A781B, 16, 6)
    grove.ball((1, 1.61, 0), (16.6, 4.17, 13.51), 0x60AC28, 13, 6)
    toadstool(grove, (-2, 3.8, -2.2), 1, -3)
    toadstool(grove, (9.4, 2.47, 7), .395, -18)
    for i in range(19):
        a = i * tau / 19
        x, z = 15.84 * cos(a), 11.42 * sin(a)
        grove.rod((x * .82, .9, z * .82), (x * 1.18, 5.35 + sin(i) * 2.9, z * 1.24),
                  1.74, LIME if i % 3 == 0 else GRASS, 5, 0)
    m.add(grove, rot=(6, 4, 0))


def lotus(m, ink):
    pond = Model()
    # A notched pad made from broad radial panels. Close the two cut edges.
    center, bottom = (0, 1.9, 0), (0, -.9, 0)
    for i in range(24):
        a = tau * (.064 + .915 * i / 23)
        r = 27.7 + .69 * cos(i * tau / 3)
        rim = (r * sin(a), .46 * sin(4 * a), r * cos(a))
        low = (rim[0], rim[1] - 1.67, rim[2])
        if i:
            pond.face([center, last, rim], 0x439D1E if i % 3 else 0x2F8311)
            pond.face([last, below, low, rim], 0x275C14)
            pond.face([bottom, low, below], PINE)
        if i == 0:
            pond.face([center, bottom, low, rim], PINE)
        if i == 23:
            pond.face([center, rim, low, bottom], PINE)
        last, below = rim, low
    for x, z, r in [(-21, 4, 3.71), (-13, 18, 2.67), (20, 9, 3.13), (8, -21, 2.6)]:
        pond.ball((x, 1.16, z), (r, .67 * r, r), 0x74E6FF, 8, 5)
        pond.ball((x - .2 * r, 1.16 + .56 * r, z + .2 * r), (.27 * r,) * 3, WHITE, 6, 4)
    flower = Model()
    for i, (r, distance, tilt, count) in enumerate([(17.5, 5.8, 18, 10), (19.2, 4.5, 38, 9), (17.4, 3.97, 58, 8)]):
        bloom(flower, (0, 0, 3.06 + i * 2), count, r, r * .371, distance,
              (0xDF3370, 0xF95A9C, 0xFFAFDB), tilt, i * 28)
    flower.ball((0, 0, 12.72), (6.32, 6.32, 4.67), GOLD, 12, 7)
    for j in range(11):
        a = j * tau / 11
        flower.ball((4.5 * cos(a), 4.5 * sin(a), 16.29), (1.38, 1.38, 1.21), SUN, 6, 4)
    pond.add(flower, rot=(-90, 0, 0))
    m.add(pond, rot=(33, 4, 0))


def acorn(m, ink):
    nut = Model()
    nut.lathe([(-23.4, 0), (-21, 2.73), (-20, 5.38), (-16, 10.42), (-11, 13.69),
               (-4.5, 15.36), (1, 15.61), (7.7, 14.3), (10, 11.4)],
              [0x4E1824, 0x61211A, 0x7B2B18, 0x983C23, 0xAD4F26, 0xB7602F, NUT, BARK], 18)
    nut.ball((-5.8, -3, 13.6), (3.58, 5.48, 1.11), 0xFF9B6A, 9, 5, (-8, -23, -2))
    nut.ball((-7.04, -.6, 13.47), (1.28, 2.04, .92), CREAM, 7, 4)
    nut.lathe([(4.92, 14.52), (5.1, 16.62), (6.5, 17.66), (10, 16.75), (14.7, 12.7),
               (17.62, 7.45), (18.28, 3.01), (18.63, 0)], [BARK, 0x4B1720, BARK, NUT, NUT, BARK, NUT], 18)
    # Staggered rows of scales follow the dome of the cup.
    for k, (height, radius, count, tilt) in enumerate([(8, 16.8, 16, -14), (11.77, 15, 14, -35),
                                                        (15.13, 11.4, 11, -55), (17.35, 6.5, 7, -68)]):
        for j in range(count):
            scale = Model()
            color = (0xB87238, 0x883D24, 0xD98642)[(j + k) % 3]
            scale.ball((0, height, radius), (3.29, 2.95, 1.35), color, 6, 4, (tilt, 0, 0))
            nut.add(scale, rot=(0, (j + k * .5) * 360 / count, 0))
    curve(nut, [(0, 16, 0, 2.51), (1, 22, 0, 2.21), (4.7, 26, 0, 1.98),
                (11, 28.24, 0, 1.75), (14, 27.6, 0, 1.6)], BARK, 7, streak=HONEY)
    oak = Model()
    petal(oak, (0, 0, 0), 26, 4.32, (PINE, LEAF, 0x80AD37), (0, 0, 0), -1)
    for sign in BOTH:
        for j, w in enumerate((5.7, 7.92, 6.4)):
            oak.ball((sign * w * .52, 7.04 + 5.71 * j, -.45),
                     (w * .52, 4.82, 1.65), 0x79AE37 if sign < 0 else 0x507E29, 7, 4, (0, 0, -sign * 37))
    curve(oak, [(0, 0, 0, .62), (0, 11.77, 1.6, .72), (0, 24, .12, .24)], LIME, 6)
    nut.add(oak, (4.38, 23.5, 1), (18, -14, -125))
    m.add(nut, rot=(6, -3, -21))


def honey(m, ink):
    jar = Model()
    jar.lathe([(-21, 12.6), (-20.1, 15.1), (-18.4, 17.62), (-15.81, 18.64), (-13.45, 19),
               (1.8, 19), (6.3, 17.9), (8.44, 15.04), (10.3, 13.82), (12, 13.82), (13, 14)],
              [0xAD8972, IVORY, WHITE, 0xFFF791, 0xFFD906, 0xFFC319, 0xFFF8B5, IVORY, HONEY, IVORY], 20)
    for y, a in [(-8.4, -52), (-1.73, 56), (-8, 137), (-1, -124)]:
        glint = Model()
        glint.ball((0, y, 18.82), (1.18, 5.51, .61), WHITE, 8, 4)
        glint.ball((0, y + 7, 18.75), (.95, 1.01, .62), IVORY, 7, 4)
        jar.add(glint, rot=(0, a, 0))
    # The cloth flares and gathers into the tie around the neck.
    rows = [(9.3, 17.64, 1.64), (10.52, 16.97, 1.49), (13.45, 13.52, .21),
            (16.6, 14.73, .64), (19, 13.58, .15), (19.65, 11.77, 0)]
    for level, (y, r, fold) in enumerate(rows):
        row = []
        for j in range(32):
            a = tau * j / 32
            d = r + (j % 2) * fold
            row.append((d * cos(a), y + fold * .69 * cos(5 * a), -d * sin(a)))
        if level == 0:
            jar.face(row[::-1], 0xA38778)
        else:
            jar.bridge(prev, row, (0xAB845F, CREAM, 0xF2E4BF, 0xEDDFC4, IVORY, WHITE)[level])
        prev = row
    jar.face(row, IVORY)
    jar.lathe([(12.56, 14.76), (13.93, 14.81), (14.57, 14.72)], [BERRY, RED], 24)
    for s in BOTH:
        bow = Model()
        bow.ring((0, 0, 0), 2.43, 1.18, 1.47, RED, 9)
        jar.add(bow, (-6.18 + s * 2.3, 13.74 + .82 * s, 13.72), (0, -18, 0))
    jar.ball((-6.18, 13.73, 14.33), (1.75,) * 3, BERRY, 7, 4)
    dipper = Model()
    dipper.rod((0, -18, 0), (0, 24, 0), 1.73, NUT, 10, 1.47)
    dipper.ball((0, 23.84, 0), (2.43, 2.8, 2.45), 0xDA8F48, 9, 5)
    dipper.rod((0, -21, 0), (0, -8, 0), 4.53, NUT, 12)
    for j, r in enumerate([4.94, 6.04, 6.39, 6.06, 5.21]):
        y = -21 + 2.97 * j
        dipper.rod((0, y - 1, 0), (0, y + .98, 0), r, HONEY if j > 1 else GOLD, 14)
    # The handle clears the shoulder and rests against the cloth rim.
    jar.add(dipper, (3.18, 7, 19), (-13, 0, -42))
    m.add(jar, rot=(12, 3, 0))


def eye(m, pos, r, iris=INK, white=None, aspect=1.15):
    x, y, z = pos
    if white:
        m.ball((x, y, z - r * .35), (r * 1.34, r * (aspect + .26), r * .95), white, 12, 6)
    m.ball((x, y, z), (r, r * aspect, r * .81), iris, 12, 6)
    m.ball((x - .28 * r, y + .35 * r, z + .72 * r), (.31 * r,) * 3, WHITE, 7, 4)
    if r > 2:
        m.ball((x + .36 * r, y - .28 * r, z + .74 * r), (.13 * r,) * 3, FROST, 6, 4)


def hive(m, ink):
    skep = Model()
    skep.ball((0, -14.9, 0), (25.33, 5.6, 20.27), PINE, 19, 5)
    skep.ball((0, -12.6, 0), (24.73, 4.68, 20.2), GRASS, 19, 6)
    for j in range(37):
        a = j * tau / 37
        x, z = 22.47 * sin(a), 17.76 * cos(a)
        skep.rod((x * .96, -13, z * .96), (x * 1.12, -9.1 + sin(4 * j) * 1.98, z * 1.14),
                 1.64, LIME if j % 3 else LEAF, 5, 0)
    for j, (y, r) in enumerate([(-6, 19.45), (.51, 18.75), (7, 17.29), (13.31, 15.3),
                                (19.22, 12.07), (24.6, 7.96), (28.9, 3.96)]):
        scale = .71 if j > 4 else 1
        skep.lathe([(y + h * scale, r * f) for h, f in
                    [(-4.58, .81), (-3.43, .94), (-.7, 1), (1.7, .985), (3.17, .9), (4.12, .65)]],
                   [NUT, 0xC48505, 0xF8AD07, 0xFFE637, 0xF4CB13], 16)
    skep.ball((0, -3.51, 17.81), (8.3, 9.47, 3.47), 0x8A430A, 14, 8)
    skep.ball((0, -4.17, 19.28), (7.05, 8.01, 2.74), 0x39121D, 14, 8)
    flyer = Model()
    flyer.lathe([(-5.41, 0), (-3.51, 2.95), (-1.3, 3.65), (.36, 3.64), (2.69, 3), (3.4, 1.85)],
                [INK, GOLD, INK, GOLD, INK], 10)
    flyer.ball((0, 4.58, 0), (3.14, 2.95, 3.18), GOLD, 8, 5)
    eye(flyer, (-.78, 5.59, 2.65), .84)
    for s in BOTH:
        flyer.ball((4.18 * s, -1, .96 * s), (3.72, 2.21, 1.08), WHITE if s > 0 else FROST, 8, 5,
                   (0, -12, 22 * s))
    skep.add(flyer, (17.6, 12.1, 10.87), (-23, -15, -73))
    m.add(skep, rot=(12, -6, 0))


def monarch_wing(m, border, lower=False):
    """A folded fan, painted on both faces between the radiating veins."""
    onyx = 0x232120

    def surface(k, t, side):
        u, v = border[k]
        z = -(.0064 * u * u + .009 * v * v) * t * t
        z += 1.42 * sin(t * tau / 2) + side * (.33 + .28 * (1 - t))
        return (1.16 + u * t, v * t, z - (1.57 if lower else 0))

    for j in range(len(border)):
        if j:
            for a, b, ink in [(.01, .29, 0xC04A0C), (.29, .53, 0xFFAD14 if lower else 0xF07305),
                              (.53, .8, 0xFFCC53 if lower else 0xF79F0D), (.8, 1, onyx)]:
                top = [surface(j, a, 1), surface(j, b, 1), surface(j-1, b, 1), surface(j-1, a, 1)]
                back = [surface(j, a, -1), surface(j-1, a, -1), surface(j-1, b, -1), surface(j, b, -1)]
                m.face(top, ink)
                m.face(back, ink)
                if j == 1:
                    m.face([top[-1], top[-2], back[2], back[1]], onyx)
                if j == len(border) - 1:
                    m.face([top[1], top[0], back[0], back[-1]], onyx)
                if b == 1:
                    m.face([top[2], top[1], back[-1], back[2]], onyx)
            x, y, z = [(a + b) / 2 for a, b in zip(surface(j, .9, 1), surface(j - 1, .9, 1))]
            m.ball((x, y, z - .27), (.91, .89, .77), WHITE, 7, 4)
        # Edge and vein tubes crest above the enamel on both sides.
        nodes = [(*surface(j, t, 0), .43 + .21 * t) for t in (.05, .29, .53, .8, 1)]
        curve(m, nodes, onyx, 6)


def reflect(m, part):
    """Reflect in X and preserve the original face winding."""
    for face, c in zip(part.faces, part.inks):
        pts = [part.points[k] for k in reversed(face)]
        m.face([(-x, y, z) for x, y, z in pts], c)


def butterfly(m, ink):
    upper = [(8, 11.7), (15, 17), (21.7, 19.7), (25.32, 18.77), (25.06, 13.48),
             (22.83, 8.38), (19.51, 3.64), (18.33, .17), (14.99, -1.97)]
    lower = [(13.9, -.06), (17.75, -3.71), (18.33, -8.84), (16.22, -13.37),
             (12.29, -16.64), (8.12, -17.2), (4.39, -14.38), (2.22, -9.21)]
    wing = Model()
    monarch_wing(wing, upper)
    monarch_wing(wing, lower, True)
    m.add(wing)
    reflect(m, wing)
    for side in BOTH:
        curve(m, [(side, 6, 1, .36), (3 * side, 10, .96, .28), (5 * side, 14, .3, .22)], INK, 5)
        m.ball((5 * side, 14, .3), (.61, .99, .57), INK, 6, 4, (0, 0, -18 * side))
        for j in range(3):
            curve(m, [(side, 1 - 1.34 * j, -1, .47), (side * 3.25, 2 - 2.46 * j, -2, .4),
                      (4.58 * side, 3.7 - 4 * j, -4.72, .31)], INK, 5)
    m.lathe([(-10.44, 0), (-7, 1.38), (-3, 1.71), (-1, 1.57), (2.36, 2.31), (4.86, 1.77), (5.27, .46)],
            [INK, 0x343032, INK, 0x433F3A, 0x222327, INK], 10)
    m.ball((0, 5.72, .71), (1.94, 1.92, 2.04), INK, 10, 5)


def snail(m, ink):
    lime, pale, moss = 0xA5BE28, 0xCFEFA2, 0x708622
    body = Model()
    curve(body, [(-20, -11.62, 0, 1.2), (-14, -10.46, 0, 4.23), (-.6, -8.88, 0, 6.04),
                 (8.29, -8.16, 0, 6.14), (12.47, -5.28, 0, 5.8),
                 (12.36, 2.84, 0, 5.02), (14, 7.12, 0, 5.44)], pale, 12, streak=0xB1D984)
    body.ball((-1.81, -13.17, 0), (19, 2.19, 7.24), 0x85AC66, 14, 5)
    body.ball((15.58, 8.27, .84), (7.9, 6.19, 7.04), pale, 12, 7)
    for side in BOTH:
        curve(body, [(13.77, 12.46, side * 2.01, .74), (13.71 + side * 2.47, 17.91, side * 4.06, .54),
                     (14.4 + side * 3.97, 20.54, side * 4.7, .48)], moss, 7)
        body.ball((14.4 + side * 3.97, 20.54, side * 4.7), (1.52,) * 3, lime, 8, 5)
        eye(body, (15.83, 9.52, side * 7.5 + .83), .99)
        body.ball((14.03, 7.63, side * 7.4 + .83), (1.19, .74, .46), BLUSH, 7, 4)
        curve(body, [(19.48, 7, side * 5.52 + .84, .32), (20.39, 6.52, side * 4.83 + .84, .33),
                     (22.12, 7.23, side * 3.15 + .84, .31)], INK, 5)
    body.ball((-5, 1.79, 0), (13.39, 12.73, 10.97), moss, 16, 9)
    for side in BOTH:
        spiral = Model()
        line = []
        for j in range(32):
            a = -.79 + j * .34
            r = 11.98 - .341 * j
            z = 5.24 + (11.48 - r) * .66
            line.append((r * cos(a), r * sin(a), z, 3.38 - .066 * j))
        curve(spiral, line, 0x8EA523, 8, streak=0xBED045)
        spiral.ball(line[-1][:3], (1.47,) * 3, lime, 7, 4)
        body.add(spiral, (-5, 1.79, 0), (0, 0 if side > 0 else 180, 0))
    bag = Model()
    bag.box((0, 0, 0), (10.82, 18, 17.74), 0xA32A14, 1.8)
    bag.box((-3.52, 2.24, 0), (4.75, 11.73, 18.66), 0xD74921, 1.27)
    bag.box((1.6, 6.74, 0), (9.91, 5.76, 18.93), 0xF5632B, 1.56)
    for side in BOTH:
        bag.box((.23, 4.42, side * 9.32), (2.86, 6.73, 1.02), BARK, .4)
        bag.box((.17, 2.44, side * 9.77), (2.5, 2, .73), GOLD, .29)
    curve(bag, [(-2, 8, 0, .78), (-2, 11, 0, .82), (1, 11, 0, .82), (2, 8, 0, .78)], BARK, 6)
    body.add(bag, (-17.55, 4.75, 0), (0, 0, -19))
    m.add(body, rot=(4, 13, 0))


def frog(m, ink):
    green, lime, vanilla = 0x70C74C, 0xAEE374, 0xFBE69D
    m.ball((0, -6, 0), (13.58, 15.9, 11.49), LEAF, 15, 8)
    m.ball((0, -7.3, 4.78), (10.86, 13.73, 8.66), vanilla, 14, 8)
    for s in BOTH:
        m.ball((15 * s, -12.45, -3.5), (6.14, 8.23, 9.67), green, 10, 6, (0, 0, -18 * s))
        m.ball((14.76 * s, -19.62, -2.17), (6.04, 3.2, 9.61), LEAF, 9, 6)
        curve(m, [(s * 12, -2, 3, 3.31), (s * 12.37, -10.86, 8.13, 2.95),
                  (s * 8.03, -20.11, 12.51, 2.01)], green, 8, streak=lime)
        for k in range(-1, 2):
            for x, z, reach in [(8.1, 12, 2.93), (17, 3, 3.43)]:
                toe = (s * (x + k * reach), -21.63, z + 6.11 - abs(k))
                m.rod((s * x, -20.18, z), toe, 1.21, green, 7, .88)
                m.ball(toe, (1.34, .98, 1.87), lime, 7, 4)
    m.ball((0, 6.33, .19), (17.71, 8.43, 12.53), vanilla, 16, 8)
    m.ball((0, 9, 0), (18.26, 9.11, 13.42), green, 18, 9)
    for s in BOTH:
        x = 11.33 * s
        m.ball((x, 15.37, 1.98), (6.24, 7.76, 7.78), green, 12, 7)
        m.ball((x, 15.11, 7.6), (4.7, 5.97, 3.47), 0x811D3A, 12, 6)
        eye(m, (x, 15.42, 9.32), 3.34, aspect=1.3)
        m.ball((s * 13.73, 8.47, 8.96), (2.58, 1.34, 1.35), 0xF69582, 9, 5)
        m.ball((s * 2.39, 10, 13.17), (.57, .7, .42), PINE, 7, 4)
        for x, y, z in [(5, 9, -12.42), (11, 5, -9.75), (3, -5, -10.86), (6, -9, -9.88)]:
            m.ball((s * x, y, z), (2.05, 1.41, .95), 0x4FAB39, 7, 4)
    curve(m, [(-9.68, 6.59, 11.22, .49), (-5, 5.08, 12.33, .54), (0, 4.77, 12.23, .46),
              (5, 5.08, 12.33, .54), (9.68, 6.59, 11.22, .49)], INK, 6)
    m.lathe([(17.09, 6.19), (18.11, 6.94), (19.21, 6.73), (20, 7.21)], [HONEY, GOLD, SUN], 12)
    for j in range(5):
        a = tau * j / 5
        tip = (8.88 * sin(a), 27.63 if not j else 25.72, 8.88 * cos(a))
        m.rod((5 * sin(a), 19.35, 5 * cos(a)), tip, 2.64, GOLD, 5, .38)
        m.ball(tip, (.94,) * 3, SUN, 6, 4)
    m.ball((0, 19.8, 6.72), (1.65, 1.72, 1.09), RED, 8, 5)


def owl(m, ink):
    chestnut, cocoa, buff = 0x683036, 0x8E5953, 0xFFE5B4
    bird = Model()
    bird.ball((0, -7, -2), (17.22, 15.32, 14.73), chestnut, 16, 9)
    bird.ball((0, -8, 8), (11.92, 10.81, 6.74), buff, 15, 8)
    for row in range(3):
        for j in range(3 + row % 2):
            x = (j - 1 - .5 * (row % 2)) * 5.11
            y = -3.4 - row * 4.49
            z = 8 + 6.65 * (1 - (x / 12) ** 2 - ((y + 8) / 11) ** 2) ** .5
            bird.ball((x, y, z), (1.17, 1.44, .54), 0xD19773, 6, 4, (0, 0, x * 2.4))
    for s in BOTH:
        bird.ball((15.83 * s, -6.19, -.41), (5.83, 9.67, 8.43), cocoa, 11, 6, (13, 0, -12 * s))
        for i in range(3):
            bird.ball((s * (14.5 + 1.97 * i), -10.64 + 1.17 * i, 4.73 - i * 2.47),
                      (2.49, 5.84, 2.96), (0xAD6459, cocoa, 0x774549)[i], 8, 5, (18, 0, s * 11))
            bird.ball((s * (4.02 + 2.54 * i), -21.17, 5.39), (1.81, 2.26, 4.31),
                      HONEY if i != 1 else GOLD, 8, 5, (0, s * (i - 1) * 16, 0))
        petal(bird, (s * 2.15, -7.32, -10.16), 16, 4.8, (BARK, cocoa, chestnut), (-24, 0, s * 160))
    bird.ball((0, 8.61, 0), (17.71, 13.79, 15), cocoa, 16, 9)
    for s in BOTH:
        x = 7.06 * s
        bird.ball((x, 8.64, 9.23), (8.56, 9.21, 6.39), buff, 13, 8)
        bird.ball((x, 8.91, 14.16), (5.99, 6.43, 3.71), chestnut, 13, 7)
        bird.ball((x, 8.91, 15.06), (5.4, 5.35, 3.59), GOLD, 12, 7)
        eye(bird, (x, 9.1, 17.03), 3.84, aspect=1.03)
    bird.rod((0, 6.72, 14), (0, .69, 17.46), 3.17, HONEY, 6, .44)
    bird.rod((0, 6.81, 14.02), (0, 3, 19.44), 3.09, GOLD, 6, .18)
    cap = Model()
    cap.lathe([(-4.6, 10.7), (-3.44, 11.43), (0, 11.02), (1.84, 12.24)], [INK, 0x37364A, INK], 12)
    cap.box((0, 1.8, 0), (29.3, 2.21, 29.3), 0x252335, .59, (0, 45, 0))
    cap.ball((0, 3.31, 0), (1.79, .83, 1.79), GOLD, 8, 5)
    curve(cap, [(0, 3.4, 0, .54), (13.31, 3.69, 1.1, .54), (19.56, 2.27, 1.41, .54),
                (21.18, -.44, 1.41, .5), (21.19, -4.33, 1.41, .59)], GOLD, 6)
    cap.rod((21.19, -3.98, 1.41), (21.19, -9.22, 1.41), .86, GOLD, 8, 1.84)
    cap.ball((21.19, -3.98, 1.41), (1.16,) * 3, HONEY, 7, 4)
    bird.add(cap, (0, 22, .29), (9, 0, -3))
    m.add(bird, rot=(6, -3, 0))


def penguin(m, ink):
    charcoal, coal = 0x141F27, 0x0B131B
    bird = Model()
    bird.ball((0, -7, -1), (15.98, 17.43, 13.4), charcoal, 16, 9)
    bird.ball((0, -7.91, 4.11), (13.84, 14.23, 11.31), WHITE, 16, 9)
    bird.rod((0, -18, -9), (0, -20.61, -19.19), 5.7, coal, 8, .81)
    for s in BOTH:
        bird.ball((s * 15.38, -5, .92), (3.5, 11.53, 6.44), coal, 10, 7, (-14, 0, s * 17))
        bird.ball((s * 8.51, -23.15, 2.04), (5.77, 2.72, 6.84), HONEY, 9, 5)
        for j in range(3):
            bird.ball((s * (5.03 + j * 3.33), -24.36, 7.06),
                      (2.42, 1.96, 4.97), GOLD, 8, 4, (0, s * 11 * (j - .48), 0))
    # White cheek patches meet beneath the black forehead.
    bird.ball((0, 11.26, 0), (13.81, 13.81, 13.25), coal, 16, 9)
    for s in BOTH:
        bird.ball((s * 5.1, 9.75, 7.56), (7.44, 8.88, 6.31), WHITE, 13, 8)
        eye(bird, (s * 6.45, 11.47, 13.32), 1.96, aspect=1.28)
        bird.ball((s * 9.07, 8.34, 12.71), (1.99, 1.22, .67), 0xFF989A, 8, 5)
    bird.ball((0, 7.91, 14.18), (4.15, 1.82, 4.2), HONEY, 11, 5)
    bird.ball((0, 9.25, 14.01), (4.61, 1.8, 4.92), GOLD, 11, 5)
    bird.lathe([(-.92, 13.98), (.37, 15.6), (2.3, 15.88), (3.08, 15.37),
                (4.31, 15.8), (5.63, 14.31)], [0x81141D, RED, 0x9C0E0B, 0xF2170F, 0xDE1718], 18)
    bird.ball((10.2, 3.52, -8.63), (5.36, 5.64, 5.05), 0xB30712, 9, 5)
    scarf = Model()
    curve(scarf, [(10, 3.8, -9, 4.56), (17.6, 2.49, -13.62, 4.33),
                  (24.21, -.2, -15, 4.75), (26.61, -4.81, -16.97, 4.36)], RED, 7, streak=0xFD6250)
    for p in scarf.points:
        p[2] = -11 + (p[2] + 11) * .53
    bird.add(scarf)
    for j in range(4):
        x = 23.25 + 1.82 * j
        bird.rod((x, -4.66, -14.54), (x + 2.65, -10.46, -15.98), .94, 0xE6121F, 6)
    m.add(bird, rot=(7, -29, 0))


def bee(m, ink):
    charcoal, lemon = 0x353238, 0xFFE358
    insect = Model()
    abdomen = Model()
    abdomen.lathe([(-22.2, 0), (-18.83, 2.1), (-17.3, 6.79), (-12.53, 11.95),
                   (-6.37, 15.01), (.82, 15.94), (7.24, 15.45), (12.37, 12.34), (14.72, 8.71)],
                  [INK, charcoal, charcoal, lemon, charcoal, lemon, charcoal, charcoal], 20)
    insect.add(abdomen, rot=(90, 0, 0))
    insect.ball((0, -.73, 8.53), (15.68, 15.1, 11.2), charcoal, 18, 10)
    insect.ball((0, -2.42, 13.64), (13.18, 11.16, 8.29), lemon, 18, 10)
    for s in BOTH:
        eye(insect, (8.28 * s, -2.71, 19.69), 2.58, aspect=1.45)
        insect.ball((s * 8.97, -6.22, 18.95), (2.12, .86, .74), 0xFF9091, 8, 4)
        for k in (-1, 1):
            insect.ball((s * 6.01, -14.61, k * 4.92), (2.95, 2.76, 3.68), INK, 8, 5)
        curve(insect, [(s * 3, 8.72, 14.06, .88), (s * 6.43, 16.71, 15.24, .85),
                       (s * 11.93, 19.97, 17.42, .83), (s * 15.5, 18.64, 18.26, .85)], INK, 7)
        insect.ball((s * 15.57, 18.53, 18.26), (1.27,) * 3, charcoal, 8, 5)
        wing = Model()
        wing.ball((0, 9.61, 0), (8.33, 13.39, 3.43), 0x93BBCB, 12, 7)
        wing.ball((0, 10.42, .12), (7.72, 12.36, 3.68), FROST, 12, 7)
        wing.ball((-1.35, 15.41, 3.44), (1.68, 2.73, .61), WHITE, 8, 5)
        insect.add(wing, (s * 9, 11.13, -2.11), (-21, s * 22, -s * 39))
    curve(insect, [(-2.58, -5.4, 21.39, .56), (-1, -7.27, 21.13, .54),
                   (1.11, -7.27, 21.13, .54), (2.58, -5.4, 21.39, .56)], INK, 6)
    insect.ball((0, -7.41, 21.41), (1.1, .69, .49), 0xFF7785, 7, 4)
    m.add(insect, rot=(13, -30, 0))


def turtle(m, ink):
    green, sea, mint = 0x30BA7A, 0x296E5A, 0xBAF8D8
    t = Model()
    t.ball((0, -1, 0), (14.81, 8.11, 17.12), 0xFFDCA1, 14, 7)
    t.ball((0, 2.09, 0), (15.27, 10.71, 17.8), 0x602A39, 18, 9)
    # A domed central scute, with twelve separate bevelled shields around it.
    for j in range(12):
        a = j * tau / 12
        x, z = 12.81 * sin(a), 14.84 * cos(a)
        t.ball((x, 3.55, z), (3.89, 3.77, 3.91), 0xC07B48, 6, 5)
    t.ball((0, 11.67, 0), (7.58, 2.77, 8.87), 0xD58B4C, 6, 4)
    for j in range(6):
        a = tau * j / 6
        shield = Model()
        shield.ball((0, 0, 0), (5.32, 2.89, 5.63), 0xB57040 if j % 2 else 0xCA8449, 6, 4)
        t.add(shield, (9.72 * sin(a), 9.42, 11 * cos(a)), (40, j * 60, 0))
    t.rod((0, -2, -13), (0, -4, -23), 2.92, green, 8, 0)
    fins = Model()
    for k in BOTH:
        flipper = Model()
        length = 15 if k > 0 else 10
        curve(flipper, [(0, 0, 0, 2.41), (4, 0, 0, 4.93), (length * .76, -1.41, -2.1, 4.13),
                        (length, -2.75, -6, 1.13)], green, 9, streak=mint)
        for p in flipper.points:
            p[1] *= .51
        flipper.ball((6.6, 1.96, -.28), (1.62, .55, 1.26), sea, 7, 4)
        flipper.ball((10.6, 1.04, -2.49), (1.27, .62, 1.17), sea, 7, 4)
        fins.add(flipper, (10.33, -3.48, 9.43 * k), (0, 0, -31))
    t.add(fins)
    reflect(t, fins)
    t.ball((0, 1, 15), (6.39, 6.42, 8.1), sea, 11, 6)
    t.ball((0, 3.43, 22.81), (11.71, 8.22, 9.55), mint, 14, 8)
    t.ball((0, 6.11, 22.81), (12.01, 10.49, 10.37), green, 15, 9)
    for s in BOTH:
        eye(t, (8.12 * s, 6.62, 30), 2.95, 0x400E30)
        t.ball((2 * s, 5, 32.93), (.47, .65, .64), sea, 6, 4)
        t.ball((7.91 * s, 10.53, 28.8), (1.67, .97, .77), mint, 7, 4)
    curve(t, [(-5.6, 3.15, 31.24, .42), (0, 1.93, 32.47, .46), (5.62, 3.15, 31.24, .42)], INK, 5)
    m.add(t, rot=(9, -36, 0))


def whale(m, ink):
    blue, sea, sky = 0x537FC7, 0x494D99, 0x76AAEA
    body = Model()
    # Cross-sections running from the broad jaw out to the narrow tail stock.
    stations = [(-24.1, 3, 2.51, 4), (-22, 3, 6.8, 9.32), (-17.41, 3, 10.83, 12.33),
                (-9.52, 2.66, 12.76, 13.65), (-1, 1, 11.86, 12.73), (7, .48, 8.66, 8.84),
                (12.8, .21, 5.1, 4.75), (16.9, 1.71, 3.27, 3.44), (21.62, 5.69, 2.18, 2.3)]
    for j, (x, y, h, w) in enumerate(stations):
        ring = [(x, y + h * cos(i * tau / 16), w * sin(i * tau / 16)) for i in range(16)]
        if j:
            for k in range(16):
                side = min(k - 1, 16 - k) if k != 0 else 0
                color = sky if side == 0 and j < 6 else blue if side < 4 else sea
                if side >= 6 and j in range(2, 7):
                    color = 0xD6D3DD
                body.face([previous[k - 1], previous[k], ring[k], ring[k - 1]], color)
        else:
            body.face(ring[::-1], sky)
        previous = ring
    body.face(ring, sea)
    body.ball((-10.32, -4.46, 0), (13.72, 6.43, 11.77), IVORY, 16, 8, (0, 0, -13))
    for side in BOTH:
        for j in range(4):
            x = -20 + 3.16 * j
            curve(body, [(x, -2.18 - j * 1.04, (8.31 + j * .86) * side, .39),
                          (x + .74, -6.3 - .8 * j, (8.32 + j * .65) * side, .42),
                          (x + 2.17, -8.7 - .81 * j, side * 4.23, .29)], 0x9C96AD, 6)
        curve(body, [(-23.22, -.33, 0, .71), (-22.51, -.14, side * 8.24, .73),
                      (-17.46, -1.21, side * 11.78, .65), (-10.71, -3.03, side * 12.83, .38)], INK, 6,
              ref=(0, 1, 0))
        pupil = Model()
        eye(pupil, (0, 0, 0), 1.41, white=WHITE)
        body.add(pupil, (-8.27, 3.28, side * 13.44), (0, 0 if side > 0 else 180, 0))
        body.ball((-2.72, -4.56, 13.16 * side), (3.66, 8.75, 2.56), sea, 10, 6,
                   (-39 * side, 0, 37))
        lobe = Model()
        curve(lobe, [(0, 0, 0, 1.81), (3, 2.84, 1, 4.1), (6, 5.59, 2.24, 3.3),
                     (9.7, 9.43, 2.74, .26)], blue, 7, streak=sky)
        for p in lobe.points:
            p[2] *= .51
        body.add(lobe, (20.82, 5.22, 0), (0, 6, -46 if side > 0 else 61))
    body.ball((-10, 15.08, 0), (3.52, .82, 2.81), sea, 9, 5)
    for x, y, z in [(-5, 9, 2), (3, 13, 0), (6, 7, -1)]:
        curve(body, [(-10, 15, 0, .92), (-10 + x * .31, 15 + y * .56, z * .44, .79),
                      (-10 + x * .82, 15 + y * .87, z, .44)], 0x87CEFF, 6)
        body.ball((-10 + x, 15 + y, z), (1.42, 2.06, 1.27), 0x74BDFD, 8, 4, (0, 0, -5.4 * x))
    m.add(body, rot=(7, 9, 0))


def jelly(m, ink):
    bell = Model()
    purple, blue, violet = 0x7A45F0, 0x1174FD, 0x5401CF
    # The fringed bell has an open lip, with the tentacles emerging within it.
    rows = [(0, 13.36, 0), (-3.1, 16.7, 1), (-2.21, 18.3, 1), (0, 19.01, 1),
            (2.47, 18.13, .55), (5.52, 16.52, .1), (10.3, 14.84, 0),
            (15.4, 10.15, 0), (17.8, 4.72, 0), (18.29, 1.18, 0)]
    for j, (h, r, fold) in enumerate(rows):
        row = []
        for i in range(32):
            a = tau * i / 32
            d = r - fold * 1.78 * sin(8 * a)
            row.append((d * cos(a), h - 1.13 * fold * sin(8 * a), -d * sin(a)))
        if j:
            tint = (0, 0x131068, 0x2520AD, violet, 0xB83DFF, violet, purple, purple, 0xA271FA, 0xAF91FF)[j]
            bell.bridge(prev, row, tint)
        else:
            bell.face(row[::-1], 0x24137E)
        prev = row
    bell.face(row, 0xDCA6FF)
    for i in range(7):
        spot = Model()
        spot.ball((0, 10, 14.28), (3.12, 3.92, 1.17), 0xF880FE, 9, 5, (-31, 0, 0))
        spot.ball((-4.53, 6.91, 15.14), (1.32, 1.32, .61), 0xFC50FF, 7, 4)
        if i in (0, 3):
            spot.ball((-.79, 11.22, 14.82), (1.88, 2.41, .81), WHITE, 8, 5, (-32, 0, 0))
        bell.add(spot, rot=(0, 360 * i / 7 - 26, 0))
    for j in range(8):
        a = j * tau / 8
        r = 8.9 if j % 2 else 5.31
        length = (32.78, 29, 22.71, 26.38, 28.58, 25.49, 34.18, 23.71)[j]
        path = []
        for k in range(10):
            t = k / 9
            x = r * cos(a) + (3.7 + 1.46 * sin(a)) * sin(7.1 * t + a * .34)
            z = r * sin(a) + 3.2 * cos(7 * t - a)
            path.append((x, .78 - length * t, z, (2.47 if j % 2 == 0 else 1.54) * (1.04 - .95 * t)))
        curve(bell, path, blue if j % 2 else 0x31C4FF, 7, streak=FROST if j % 2 == 0 else SKY)
    m.add(bell, rot=(-10, 4, -5))


def crab(m, ink):
    wine, red, peach = 0x771D32, 0xC02F49, 0xFE9377
    c = Model()
    c.ball((0, -5.1, 0), (14.99, 10.86, 12.04), wine, 16, 9)
    c.ball((0, -3.42, 0), (15.26, 9.24, 12.29), red, 16, 8)
    c.ball((0, -3.27, 7), (11.4, 8.85, 6.57), 0xDC4053, 14, 7)
    c.ball((-5.46, 2.54, 10.1), (3.71, 1.67, .91), peach, 8, 5, (-31, -21, 14))
    for s in BOTH:
        c.rod((s * 5.66, 2.3, 1.73), (s * 6.88, 9.84, 1.57), 1.26, wine, 7)
        c.ball((s * 6.88, 9.84, 1.57), (2.46, 2.79, 2.54), red, 9, 6)
        eye(c, (s * 6.69, 10.03, 3.27), 1.76)
        for j in range(3):
            h, z = -7.05 - j * 2, -7.74 + j * 7.11
            x = 21.72 - j * 1.62
            curve(c, [(10 * s, h, z * .78, 1.74), ((x - 2) * s, h + 3.22, z, 1.64),
                      ((x + 2.2) * s, h + 1.16, z * 1.19, 1.26), ((x + 5) * s, h - 5.28, z * 1.52, 1.1),
                      ((x + 4) * s, -19.06, z * 1.81, .15)], red if j != 1 else wine, 7, streak=peach)
        c.ball((s * 19.44, 1.98, -.41), (3.34, 3.05, 3.28), wine, 9, 5)
        curve(c, [(11 * s, -1, 0, 2.41), (19.54 * s, 2, -.41, 2.08),
                  (19 * s, 10.54, 3.26, 2.38)], red, 8, streak=peach)
        c.ball((20.54 * s, 12.05, 3.38), (6.44, 5.24, 5.77), wine, 12, 6)
        curve(c, [(21 * s, 11, 3.24, 4.96), (23.31 * s, 16.2, 3.44, 5.12),
                  (21 * s, 21, 3.48, 4.45), (16.95 * s, 25.14, 3.41, 3.12),
                  (11.71 * s, 27.48, 3.06, .22)], red, 9, streak=peach)
        curve(c, [(19.57 * s, 12, 4, 3.24), (15.5 * s, 14.59, 4.44, 2.79),
                  (13.95 * s, 18.73, 4.54, 1.68), (14.2 * s, 21.63, 4.91, .17)], red, 8, streak=peach)
        c.ball((s * 22.81, 17.66, 7.59), (2, 3.71, .89), peach, 8, 5, (0, 0, s * 24))
    m.add(c, rot=(9, -4, -2))


def seahorse(m, ink):
    orange, yellow, rust = 0xEE8727, 0xFFD227, 0xBE421A
    pony = Model()
    curve(pony, [(-1, 20, 0, 4.66), (4, 16.48, 0, 5.05), (5.41, 10, 0, 4.35),
                 (1.69, 5, 0, 5.21), (0, -2.17, 0, 7.08), (2.17, -7.34, 0, 6.46),
                 (6, -12.39, 0, 4.43), (7.31, -18.19, 0, 3.74),
                 (5.48, -23.34, 0, 3.29), (1, -26.48, 0, 3.08),
                 (-5.65, -26.76, 0, 2.46), (-9.11, -24.42, 0, 2.13), (-10.46, -20, 0, 1.97),
                 (-8.13, -16.51, 0, 1.78), (-4.74, -16.1, 0, 1.37), (-3.01, -18.38, 0, 1.12),
                 (-4.31, -21, 0, .54)], orange, 11, streak=yellow)
    # Each belly plate overlaps the next. The pectoral fin sits behind them.
    for i, (x, y, w) in enumerate([(-1, 4.64, 3.72), (-3.14, 1, 4.67), (-3.42, -2.89, 5.01),
                                   (-2.44, -6.35, 4.78), (-.33, -9.21, 3.94)]):
        pony.ball((x, y, 0), (w, 3.4, w * 1.19), yellow if i % 2 else GOLD, 10, 5, (0, 0, 11))
    for j in range(5):
        a = 53 + j * 18
        petal(pony, (4.74, .52, 0), 13.17 + 2.51 * cos(j), 3.37,
              (OCEAN, 0x4788EA, 0x89C8FE), (0, 0, -a), 1.27)
    pony.ball((-4.44, 16.57, 0), (9.2, 9.68, 8.29), yellow, 15, 9)
    pony.rod((-9.54, 14.81, 0), (-16.45, 9.46, 0), 5.73, GOLD, 10, 3.17)
    pony.rod((-15.3, 10.17, 0), (-17.02, 9.11, 0), 3.01, yellow, 10, 3.59)
    pony.rod((-16.68, 9.29, 0), (-17.33, 8.92, 0), 2.11, rust, 10)
    for x, y, dx, dy in [(-5.88, 24.87, -1.6, 5.64), (.47, 23.1, 2.41, 5.01), (5.1, 19.16, 4.3, 3.18),
                         (8.62, 15, 3.75, 1.84), (9.16, 10.31, 3.89, .08)]:
        pony.rod((x, y, 0), (x + dx, y + dy, 0), 2.87, rust, 7, .31)
        pony.ball((x + dx * .42, y + dy * .42, 0), (1.86, 2.07, 2.73), orange, 7, 4)
    for s in BOTH:
        cheek = Model()
        cheek.ball((0, 0, 0), (4.23, 5.1, 1.76), WHITE, 12, 6)
        cheek.ball((-.53, .17, .85), (3.3, 4.12, 1.89), 0x428FD8, 11, 6)
        eye(cheek, (-.89, .69, 1.72), 2.38, 0x0C2151, aspect=1.34)
        cheek.ball((-2.84, 6.04, -2.19), (1.34, 1.95, 1.21), IVORY, 7, 4)
        pony.add(cheek, (-6.14, 16.1, s * 7.39), (0, 0 if s > 0 else 180, 0))
    m.add(pony, rot=(3, 5, 0))


def shell(m, ink):
    # Two individually fluted valves sharing one hinge. The scallops run
    # through the full depth of the shell and curl back into its inner edge.
    rose, plum, pearl = 0xFD87DA, 0x8C246C, 0xFFEADC
    valve = Model()
    steps = (0, .2, .44, .69, .89, 1)
    for j in range(29):
        t = j / 14 - 1
        angle = t * 1.26
        flute = (.5 + .5 * cos((j - 2) * tau / 4)) ** .61
        length = (35.32 - 15.3 * t * t) * (.92 + .067 * flute)
        outer, inner = [], []
        for a in steps:
            radius = length * a
            x, y = radius * sin(angle) + 2.73 * t, radius * cos(angle)
            bulge = (8.17 + flute * 3.51) * sin(a * tau / 2) * (1 - t * t)
            outer.append((x, y, bulge + 2.37 * flute * a + 1.16))
            inner.append((x, y, bulge * .84 + flute * a - 1.37))
        if j:
            for i in range(1, len(steps)):
                tint = (plum, 0xD653AC, rose, 0xEB68BE)[j % 4]
                valve.face([o[i-1], outer[i-1], outer[i], o[i]], tint)
                valve.face([p[i-1], p[i], inner[i], inner[i-1]], 0xB63390 if i < 5 else plum)
            valve.face([o[-1], outer[-1], inner[-1], p[-1]], BLUSH)
            valve.face([o[0], p[0], inner[0], outer[0]], plum)
        if j in (0, 28):
            for i in range(1, len(steps)):
                cap = [outer[i-1], outer[i], inner[i], inner[i-1]]
                valve.face(cap if j == 28 else cap[::-1], rose)
        if j % 4 == 2:
            curve(valve, [(x, y, z, .47 + .96 * a) for (x, y, z), a in zip(outer, steps)], BLUSH, 6)
            curve(valve, [(x, y, z, .39 + .56 * a) for (x, y, z), a in zip(inner[1:], steps[1:])], rose, 5)
        o, p = outer, inner
    jewel = Model()
    jewel.add(valve, rot=(90, 0, 0))
    top = Model()
    top.add(valve, rot=(0, 180, 0))
    jewel.add(top, rot=(21, 0, 0))
    jewel.rod((-8.73, 0, 0), (8.73, 0, 0), 3.12, plum, 12)
    jewel.rod((-5.32, 0, 0), (5.32, 0, 0), 3.36, rose, 12)
    jewel.ball((0, -.38, 19), (8.43,) * 3, 0xEDA28D, 16, 9)
    jewel.ball((0, .51, 19.1), (8.17,) * 3, pearl, 16, 9)
    jewel.ball((-2.32, 5.88, 24.23), (2.11, 2.34, 1.23), WHITE, 8, 5, (-21, -8, 0))
    jewel.ball((1.37, 4.8, 26.01), (1.08,) * 3, WHITE, 7, 4)
    m.add(jewel, rot=(23, -4, 0))


def coral(m, ink):
    reef = Model()
    coral_red, rose, cyan = 0xDE455C, 0xFF8BA1, 0x72E3DB
    reef.ball((0, -16.46, 0), (19.8, 5.13, 14.92), 0x27675E, 14, 6)
    reef.ball((0, -14.15, 0), (19.56, 4.63, 14.62), 0x40B3A9, 14, 6)
    for j in range(13):
        a = j * tau / 13
        reef.ball((13.7 * cos(a), -11.61 + sin(4 * a), 9.93 * sin(a)),
                  (4.1, 2.19 + 1.09 * cos(3 * a), 3.99), cyan if j % 3 else 0x4ECBC2, 7, 4)

    def arm(points, thickness, tip):
        sections = [(*p, thickness + (tip - thickness) * k / (len(points) - 1)) for k, p in enumerate(points)]
        curve(reef, sections, 0xAD3443 if thickness > 2.45 else coral_red, 7, streak=0xFE737D)
        reef.ball(points[-1], (tip,) * 3, coral_red, 6, 4)

    arm([(-1, -14, -1), (-1, -3, 1), (2, 6, 2), (3, 17, 1), (7, 24, -1), (8, 32, -1)], 4.36, 1.47)
    arm([(-1, -4, 1), (-5, 1, 0), (-12, 5, 1), (-13, 15, -1), (-15, 24, 1)], 2.69, 1.23)
    arm([(-12, 5, 1), (-17, 7, 1), (-20, 11, 3)], 1.99, 1.28)
    arm([(-13, 14, -1), (-16, 16, -2), (-18, 20, -4)], 1.64, .96)
    arm([(2, 6, 2), (6, 9, 4), (14, 10, 3), (21, 16, 1)], 2.76, 1.24)
    arm([(8, 9, 4), (10, 14, 7), (10.3, 17, 7)], 1.64, .87)
    arm([(12.7, 10, 3), (16, 8, 3), (18.31, 5, 2)], 1.44, .96)
    arm([(3, 16, 1), (.38, 19, 3), (-1, 26, 3)], 2.41, 1.04)
    arm([(1, 19, 3), (-3.9, 20, 5), (-5, 23, 6)], 1.58, .87)
    arm([(6.5, 22.6, -1), (10, 21, -2), (11.34, 19, -2.65)], 1.87, .95)
    arm([(-1, -6, 0), (-3, 1, -6), (-5, 6.11, -9), (-4, 11, -11)], 2.44, 1.09)
    arm([(-4, 3.6, -7.44), (1, 6, -9), (2, 9, -10.6)], 1.63, .86)
    for x, z, h, tilt in [(-7, 2, 12.7, 29), (-4.61, 8.34, 9, 14), (10.64, 2, 10.74, -22),
                          (5.63, -6.32, 7.81, 8), (-7.91, -6, 6.61, 14)]:
        tube = Model()
        r = h * .41
        tube.lathe([(0, .69 * r), (.65 * h, r), (.89 * h, .86 * r), (.96 * h, r),
                    (h, r * .79), (.96 * h, .54 * r), (.59 * h, .46 * r)],
                   [0xD73A57, 0xFB618A, rose, BLUSH, 0xE34265, 0x971831], 10)
        reef.add(tube, (x, -12.6, z), (19 if z > 0 else -29, 0, tilt))
    m.add(reef, rot=(12, 1, 0))


def terrarium(m, ink):
    tank = Model()
    teal, pale, steel = 0x2A696F, 0xD9F6F2, 0x83A6AF
    tank.lathe([(-18.44, 7.7), (-17.59, 10.83), (-15, 13.6), (-11.73, 15.38),
                (-9, 15.99), (-7.41, 15.51), (-6.5, 14.57)],
               [teal, steel, 0x6D4731, 0xBB875C, 0x67432F, 0x73AC26], 20)
    # The game's enamel is opaque. A single inward-facing wall shows the
    # tinted far side of the bottle as the player turns it in the viewer.
    glass = Model()
    sections = [(-10, 15.68), (-5.48, 16.09), (0, 15.27), (5.47, 12.65),
                (10.62, 7.19), (12.27, 5.61)]
    glass.lathe(sections, [steel, 0xB3D5DB, pale, pale, 0xBEE3E9], 24)
    for face, color in zip(glass.faces[1:-1], glass.inks[1:-1]):
        tank.face([glass.points[k] for k in reversed(face)], color)
    for angle in (19, -161):
        outline = Model()
        curve(outline, [(r, h, 0, .83 if h < 6 else .66) for h, r in sections], steel, 6, streak=WHITE)
        curve(outline, [(16, -7, 1, .65), (15.9, -1, 2, .97), (14.1, 3.74, 1.4, .55)], WHITE, 6)
        tank.add(outline, rot=(0, angle, 0))
    tank.lathe([(11.61, 6.11), (13, 5.73), (19, 5.73), (19.72, 7.49), (21, 7.68),
                (22.62, 7.51), (23.64, 6.55), (23.64, 5.13)],
               [teal, 0x936141, teal, steel, pale, WHITE, teal], 16)
    for s in BOTH:
        tank.box((s * 5.57, 16, 0), (1.12, 7.46, 2.33), pale, .49)
    tank.lathe([(21.42, 4.84), (24.6, 5.22), (29, 5.9), (30, 5.41)],
               [BARK, 0x95613F, 0xC78B5A], 14)
    for i in range(11):
        a = i * tau / 11
        tank.ball((5.36 * cos(a), 26.3 + sin(3 * a), 5.36 * sin(a)),
                  (.55, .39, .55), NUT if i % 3 else CREAM, 5, 3)
    for i in range(19):
        a = tau * i / 19
        r = 12.66 + .61 * sin(i * 4.73)
        tank.ball((r * cos(a), -6.21, r * sin(a)), (2.58, 1.71, 2.47),
                  (0x936045, 0xB4A492, 0x826B66, HONEY, GRASS)[i % 5], 7, 4)
    for x, z, height, cap in [(-7.73, 3.2, 5.64, 3.27), (1.3, 3.12, 9.63, 4.88), (8.51, 1, 7.73, 3.61)]:
        shroom = Model()
        shroom.lathe([(0, .4 * cap), (height * .66, .27 * cap), (height * .72, cap),
                      (height * .86, .84 * cap), (height, .33 * cap), (height * 1.04, 0)],
                     [IVORY, CREAM, 0xB30E16, RED, RED], 10)
        for j in range(6):
            a = tau * j / 6
            shroom.ball((cap * .77 * sin(a), height * .86, cap * .77 * cos(a)), (cap * .21,) * 3, WHITE, 6, 3)
        tank.add(shroom, (x, -6.67, z), (7, 0, x))
    for j, angle in enumerate(range(-38, 45, 18)):
        petal(tank, (1, -5.63, -3.7), 14.37 - .091 * abs(angle), 2.37,
              (PINE, LEAF, GRASS if j % 2 else LIME), (j * 4 - 10, 0, angle))
    m.add(tank, rot=(8, -9, 0))


def volcano(m, ink):
    cone = Model()
    basalt = (0x271A28, 0x443345, 0x372738, 0x4E384A, 0x302332, 0x402D3D)
    red, fire, glow = 0xEC3822, 0xFF8024, 0xFFD853
    # Irregular nested ridges. Each lava channel follows the same vertices
    # as the flanks, so its branching streams cling to the sloping rock.
    levels = [(-18, 15.86), (-15.2, 20.9), (-11, 17.2), (-5.3, 13.7), (3.51, 10.3),
              (10.47, 8.4), (14.39, 7.18), (15.94, 6.5), (15.42, 4.5), (11.59, 3.86)]
    rows = []
    n = 28
    for k, (y, radius) in enumerate(levels):
        ring = []
        for j in range(n):
            a = tau * j / n
            d = radius * (1 + .063 * cos(5 * a) + .09 * sin(11 * a) + .055 * sin(2.83 * j + k))
            h = y + (1.05 * sin(j + 1.53 * k) if k else 0)
            ring.append((d * sin(a), h, d * cos(a)))
        if not k:
            cone.face(ring[::-1], basalt[0])
        else:
            for j in range(n):
                a, b = rows[-1][j - 1], rows[-1][j]
                c, d = ring[j], ring[j - 1]
                tint = basalt[(j * 5 + k) % 6]
                trim = basalt[(j + k * 2) % 6]
                if k in (5, 6):
                    tint, trim = (0x703438, 0x803633) if j % 3 else (0x852624, 0xCA3522)
                if k > 6:
                    tint, trim = (0xFF4616, fire) if k < 8 else (glow, GOLD)
                cone.face([a, b, c], tint)
                cone.face([a, c, d], trim)
        rows.append(ring)
    cone.face(rows[-1], fire)
    for j, reach in enumerate([2, 4, 3, 1, 4, 2, 3, 4]):
        stream = []
        for k in range(8, reach - 1, -1):
            x, y, z = rows[k][(int(j * n / 8) + (1 if k in (3, 6) else 0)) % n]
            stream.append((x, y, z, .29 + 1.87 * (k - reach) / (8 - reach)))
        curve(cone, stream, red, 8, ref=(1, 0, 0))
        curve(cone, [(x * (1 + r * .048), y + .42 * r, z * (1 + r * .048), r * .64) for x, y, z, r in stream],
              fire, 6, ref=(1, 0, 0), streak=glow)
    for j in range(11):
        a = j * tau / 11 + .44
        x, z = sin(a), cos(a)
        curve(cone, [(18 * x, -15.91, 18 * z, 4.71), (13.65 * x, -7.9, 13.65 * z, 2.74),
                     (9.6 * x, .93 + 3 * sin(2 * a), 9.6 * z, .41)],
              basalt[j % 6], 5, streak=0x57425A)
    for j, (x, h, z) in enumerate([(5, 11, -3), (-6, 9, 0), (2, 15, 1), (8, 5, 0), (-3, 6.4, 4)]):
        curve(cone, [(0, 13.43, 0, 2.53), (.37 * x, 15 + h * .42, .46 * z, 1.83),
                     (.74 * x, 15 + h * .78, z, 1.12), (x, 15 + h, z, .24)],
              fire if j != 1 else GOLD, 7, streak=glow)
        cone.ball((1.22 * x, 17.06 + h, z), (1.12, 1.48, 1.1), glow if j % 2 else RED, 6, 4)
        cone.ball((1.65 * x, 10.36 + h, z + 1), (1.05, .89, 1.4), red, 6, 4)
    m.add(cone, rot=(11, -11, 0))


def fossil(m, ink):
    slate = Model()
    purple, grey, light = 0x403955, 0x68617C, 0xA39FB9

    def stone(x, y, z, w, h, d, turn):
        lump = Model()
        for j, (s, t, tint) in enumerate([(-.94, .58, purple), (-.59, .91, 0x302945),
                                          (.22, 1, purple), (.81, .76, grey), (.98, .43, light)]):
            row = []
            for k in range(7):
                a = tau * k / 7 + .16 * sin(j + k)
                r = t * (1 + .12 * cos(k * 2))
                row.append((r * w * sin(a), s * h + .068 * h * sin(k * j), r * d * cos(a)))
            if j:
                for k in range(7):
                    lump.face([prev[k - 1], prev[k], row[k]], grey if (j + k) % 4 == 0 else tint)
                    lump.face([row[k], row[k - 1], prev[k - 1]], tint)
            else:
                lump.face(row[::-1], purple)
            prev = row
        lump.face(row, light)
        slate.add(lump, (x, y, z), (-8, turn / 2, turn))

    stone(0, -12, -1, 26, 11, 16, -5)
    stone(-4, 3, -6, 18, 18, 11, 5)
    stone(-9, 16, -6, 9, 12, 8, 14)
    stone(-19, 5, 0, 9.34, 11.54, 9.21, -25)
    stone(-18, -9.45, 3.7, 9.38, 11.45, 8.5, 24)
    stone(17.46, -9.48, 3.49, 10.42, 10.53, 10.1, -18)
    stone(4.31, -16.46, 10.73, 12, 7.67, 6.04, -7)
    stone(12, -1.51, -7.11, 9.48, 11.67, 8.5, -26)

    # The ammonite winds around an expanding spiral. Amber
    # chambers swell between the narrow bronze sutures, even at the aperture.
    coil = Model()
    for j in range(97):
        t = j / 96
        a = (t - 1) * tau * 2.21 - .47
        r = 1.24 + 14.7 * t ** 1.31
        thickness = (.91 + 4.82 * t ** .9) * (1 - .11 * cos(j * tau / 4))
        x, y = r * cos(a), r * sin(a)
        row = []
        for k in range(12):
            b = tau * k / 12
            d = thickness * cos(b)
            row.append((x + d * cos(a - .186), y + d * sin(a - .186), -.94 * thickness * sin(b)))
        if j:
            for k in range(12):
                color = (0xA04E19, 0xDF8529, 0xFFC048, 0xFFC048, 0xFFEB9F, 0xFFC048,
                         0xD58429, 0xA54820, 0xCB692A, GOLD, 0xFFE189, GOLD)[k]
                if j % 4 == 0:
                    color = 0xB25527
                coil.face([prev[k-1], prev[k], row[k], row[k-1]], color)
        else:
            coil.face(row[::-1], NUT)
        prev = row
    core = [(x + .73 * (u - x), y + .73 * (v - y), .72 * z) for u, v, z in row]
    coil.bridge(row, core, CREAM)
    coil.face(core, 0x682915)
    # Lift the inner whorls proud of the slate, with a broad bronze seat.
    slate.ball((0, 3, 6.4), (17.51, 16.28, 6.48), 0x80391B, 16, 8)
    for p in coil.points:
        p[1] *= 1.16
    slate.add(coil, (-1.28, 7.91, 13.24), (0, -8, 27))
    m.add(slate, rot=(8, -4, 0))


def dragon(m, ink):
    pink, shade, pale, green = 0xFB6A95, 0xBD3E65, 0xFFD0DD, 0x57B65C
    scales = (0x214F29, 0x338844, green)
    wyrm = Model()
    # A curved tail ends in a spray of green dragon-fruit bracts.
    curve(wyrm, [(0, -15, -5, 7.58), (2.54, -19.46, -11.3, 6.13),
                 (9.33, -19.91, -16.5, 4.86), (15, -17.1, -19, 3.61),
                 (17.4, -12, -19.7, 2.21)], shade, 10, ref=(0, 1, 0), streak=pink)
    for j in range(5):
        petal(wyrm, (17.3, -13.61, -19.44), 11.3 + 2.37 * cos(j * 3), 3.04, scales,
              (17 * cos(j * 4), j * 23 - 46, 51 - j * 36), -1.41)
    wyrm.ball((0, -10.76, -.7), (11.34, 14.59, 10.34), pink, 16, 9)
    wyrm.ball((0, -11.47, 4.85), (8.34, 11.57, 6.61), 0xFFEDCA, 15, 9)
    for j in range(12):
        angle = j * 2.4
        x = 5.66 * sin(angle) * (1 - .43 * sin(j))
        y = -8.7 + 1.63 * j
        z = 4.85 + 6.51 * max(.01, 1 - (x / 8.34) ** 2 - (y / 11.57) ** 2) ** .5
        wyrm.ball((x, y - 11.47, z), (.54, .88, .47), 0x6B3646, 6, 4, (0, 0, 16 * x))
    for s in BOTH:
        wyrm.ball((s * 7.88, -18.71, 1.88), (6.28, 7.61, 6.32), shade, 10, 6)
        wyrm.ball((s * 7.48, -23.94, 5.8), (5.1, 3.68, 7.26), pink, 11, 6)
        for j in range(-1, 2):
            x = 7.56 + j * 2.66
            wyrm.rod((s * x, -24.68, 10.73), (s * (x + .38 * j), -25.59, 14.04 - abs(j)),
                     1.26, IVORY, 7, .16)
        curve(wyrm, [(s * 8.11, -3.61, 2.64, 3.42), (s * 9.62, -7.94, 5.43, 3.31),
                     (s * 7.18, -11.27, 10.91, 2.81)], pink, 9, ref=(0, 1, 0), streak=pale)
        for j in range(3):
            wyrm.ball((s * (5.56 + j * 1.46), -12.91, 11.54 + .56 * sin(j)),
                      (.97, 1.5, 1.6), pale if j == 1 else pink, 7, 4)
        # Leaf-like wings wrap behind the shoulders.
        for j in range(3):
            petal(wyrm, (s * 5.58, -4.7, -6.72), 11.17 + j * 1.44, 3.05,
                  scales, (-48 - j * 19, 0, -s * 34), 1.76)
    wyrm.ball((0, 13.52, -.63), (15.61, 14.63, 14.29), pink, 18, 11)
    wyrm.ball((0, 7.97, 9.78), (9.38, 6.13, 6.47), shade, 15, 8)
    wyrm.ball((0, 10.78, 11.31), (10.12, 6.31, 7.06), pink, 16, 8)
    curve(wyrm, [(-6.23, 7.55, 15.16, .43), (-3.53, 6.45, 15.78, .39), (0, 6.13, 16.21, .36),
                 (3.53, 6.45, 15.78, .39), (6.23, 7.55, 15.16, .43)], 0x682038, 6)
    for s in BOTH:
        wyrm.ball((s * 3.82, 12.09, 17.52), (.67, .94, .78), 0x652038, 7, 4)
        pupil = Model()
        pupil.ball((0, 0, 0), (4.87, 6.33, 3.16), 0x5F2034, 12, 8)
        pupil.ball((0, -.51, .83), (4.56, 5.71, 3.19), WHITE, 12, 7)
        pupil.ball((-.21, -.22, 1.54), (4.11, 5.29, 3.14), 0x34AF80, 14, 8)
        eye(pupil, (-.43, .49, 3.19), 3.07, aspect=1.39)
        for p in pupil.points:
            p[2] *= .64
        wyrm.add(pupil, (s * 10.47, 14.84, 9.01), (0, s * 40, 0))
        wyrm.ball((s * 11.58, 8.35, 7.87), (2.62, 1.32, 1.49), pale, 9, 5)
        wyrm.rod((s * 10.32, 20.74, -2.1), (s * 16.31, 27.83, -6.18), 4.45, shade, 8, .15)
        wyrm.ball((s * 12.73, 24.53, -2.86), (2.09, 4.1, 1.94), pale, 8, 5, (0, 0, -s * 27))
        curve(wyrm, [(s * 6.84, 24.36, .84, 3.4), (s * 8.17, 29.11, -.67, 2.9),
                     (s * 10.19, 34.11, -4.42, .38)], green, 7, streak=0x90D580)
    for y, z, angle, length in [(24, -7, -35, 11.12), (19, -12, -73, 11.84),
                                 (11, -13, -97, 10.31), (3, -9.6, -108, 8.7)]:
        crest = Model()
        petal(crest, (0, 0, 0), length, 4.63, scales, (0, 63, 0), -1.2)
        wyrm.add(crest, (0, y, z), (angle, 0, 0))
    petal(wyrm, (0, 26.17, 6.4), 8.12, 3.67, scales, (121, 0, 0), -.3)
    m.add(wyrm, rot=(6, -53, -2))


def build(m, index, ink):
    builders = (
        sprout, sunflower, cactus, mushroom, lotus,
        acorn, honey, hive, bee, butterfly,
        snail, frog, owl, penguin, turtle,
        whale, jelly, crab, seahorse, shell,
        coral, terrarium, volcano, fossil, dragon,
    )
    builders[index](m, ink)
