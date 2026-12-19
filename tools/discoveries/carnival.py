"""Training Combos tiles 20–23. Dimensions in local, Y-up model units."""

from math import cos, sin, tau
from mesh import Model
from finish import stamp

INK, SLATE, STEEL, SILVER = 0x201729, 0x44405F, 0x77849F, 0xC2D4E3
WHITE, CREAM, LEMON = 0xFFFEFB, 0xFFF3CF, 0xFFE57D
COCOA, COPPER, BRASS, GOLD = 0x683023, 0xAC5822, 0xE89921, 0xFFCE46
BOTH = (-1, 1)


def disc(m, center, radius, depth, color, n=16):
    x, y, z = center
    m.rod((x, y, z - depth / 2), (x, y, z + depth / 2), radius, color, n)


def radial(m, count, radius, y, z, size, color, angle=0):
    for j in range(count):
        a = (j / count + angle / 360) * tau
        m.box((radius * sin(a), y + radius * cos(a), z), size, color, rot=(0, 0, -a * 360 / tau))


def gear(m, center, r, teeth, enamel, phase=0):
    wheel = Model()
    wheel.ring((0, 0, 0), .87 * r, .55 * r, 1.44, enamel, teeth * 2)
    radial(wheel, teeth, .92 * r, 0, .04, (2.45 * r / teeth, .27 * r, 1.22), enamel)
    radial(wheel, 5, .36 * r, 0, 0, (.17 * r, .6 * r, .87), enamel)
    disc(wheel, (0, 0, .04), .3 * r, 1.48, GOLD, 10)
    disc(wheel, (0, 0, .75), .14 * r, .42, COCOA, 8)
    m.add(wheel, center, (0, 0, phase))


ROSE, PINK, SUGAR, BERRY = 0xD45891, 0xFFADD6, 0xFFF1FA, 0x95164D
RED, RUBY, JAM = 0xF50932, 0xB40627, 0x740626


def arch(m, x, y, z, w, h, color):
    outline = [(x - w, y), (x + w, y)]
    outline.extend((x + w * cos(i * tau / 16), y + h - w + w * sin(i * tau / 16)) for i in range(9))
    m.poly(outline, z - .85, z, color)


def turret(m, x, z, r, h, flag=True):
    t = Model()
    t.lathe([(-21, r * 1.13), (-19, r * 1.13), (-18, r), (-16.4, r), (-16, r * .91),
             (h - 4, r * .91), (h - 3.1, r), (h - 2.1, r), (h - 1, r * 1.15),
             (h, r * 1.15), (h + .7, r * 1.07), (h + 1.4, r * 1.24),
             (h + 2.4, r * 1.24), (h + 3.2, r * 1.1), (h + 5.8, r * .86),
             (h + 6.7, r * .8), (h + 9.8, r * .48), (h + 10.65, r * .4), (h + 14, 0)],
            [BERRY, ROSE, SUGAR, ROSE, PINK, ROSE, SUGAR, PINK, ROSE, BERRY, 0xFA4C8C, SUGAR,
             0xFF699E, 0xEB2979, WHITE, 0xFF599D, SUGAR, ROSE], 12)
    for a in range(0, 360, 90):
        w = Model()
        arch(w, 0, h - 13, r * .94, 1.68, 7.3, BERRY)
        arch(w, 0, h - 12.45, r * .98, 1.14, 6.26, GOLD)
        arch(w, 0, h - 11.93, r * 1.02, .72, 5.28, CREAM)
        w.box((0, h - 13.1, r * .92), (4.24, .98, 1.69), SUGAR)
        t.add(w, rot=(0, a, 0))
    t.ball((0, h + 13.8, 0), (1.36,) * 3, GOLD, 8, 4)
    if flag:
        t.rod((0, h + 14, 0), (0, h + 20.7, 0), .45, COPPER, 7)
        t.poly([(0, h + 20.6), (3, h + 19.75), (5.7, h + 18),
                (3, h + 18.1), (0, h + 17.3)], -.4, .4, 0xFB3584)
        t.ball((0, h + 20.82, 0), (.68,) * 3, LEMON, 6, 4)
    m.add(t, (x, 0, z))


def castle(m, ink):
    palace = Model()
    palace.box((0, -22.1, 0), (39.5, 3, 30), COCOA, 1.17)
    palace.box((0, -20.5, 0), (38.5, 1.6, 29), 0xBB7859, .63)
    palace.box((0, -12.1, 0), (30, 16.5, 19.2), PINK, .8)
    palace.box((0, -5.4, 0), (30.6, 1.65, 19.8), ROSE, .45)
    palace.box((0, -3.96, 0), (31, 1.45, 20), SUGAR, .56)
    for s in BOTH:
        for k in range(-2, 3):
            palace.box((5.1 * k, -2.3, s * 8.45), (3.32, 2.38, 3.1), PINK, .43)
        for k in range(-1, 2):
            palace.box((s * 13.6, -2.41, 4.9 * k), (3.1, 2.38, 3.24), PINK, .42)
    for s in BOTH:
        turret(palace, s * 14, -6, 4.7, 9 if s < 0 else 6)
    turret(palace, 0, -3, 6.15, 15)
    turret(palace, -11.4, 8, 5.16, 4, False)
    gate = Model()
    arch(gate, 0, -20.4, 2.2, 6.94, 15.8, ROSE)
    arch(gate, 0, -20.1, 2.57, 5.96, 14.3, GOLD)
    arch(gate, 0, -20.1, 2.93, 4.62, 12.94, 0x401529)
    for s in BOTH:
        gate.box((s * 5.65, -16, 2.69), (1.12, 8.8, .65), CREAM)
        gate.ball((s * 5.65, -11, 2.77), (1.1,) * 3, GOLD, 7, 4)
    gate.ball((0, -5.35, 2.55), (1.36, 1.49, .8), 0xF42A66, 8, 5)
    for j in range(3):
        gate.box((0, -19.4 - j * .82, 3.24 + 1.54 * j), (9.91 + j, 1.34, 2.15),
                 SUGAR if j == 0 else PINK, .29)
    palace.add(gate, (3.2, 0, 8))
    for x in (-7, 0, 7):
        rear = Model()
        arch(rear, 0, -15.67, .46, 1.95, 8, BERRY)
        arch(rear, 0, -15.25, .62, 1.31, 6.72, GOLD)
        palace.add(rear, (x, 0, -9.6), (0, 180, 0))
    for x, h, c in [(11.7, 1.95, 0xF84474), (14.9, 2.63, PINK), (17.4, 1.58, LEMON)]:
        palace.ball((x, -19.3, 9.43), (1.97, h, 2.1), c, 8, 5)
    m.add(palace, rot=(12, 16, 0))


def popcorn(m, ink):
    cart = Model()
    cart.box((0, -12.24, 0), (22.7, 13.7, 16.7), RUBY, .91)
    cart.box((0, -12, 8.1), (22.24, 12.17, 1.21), RED, .51)
    cart.box((0, -17.84, 0), (23, 1.72, 16.98), JAM, .34)
    cart.box((0, -5.23, 0), (23.64, 1.55, 17.75), GOLD, .38)
    for sign in BOTH:
        cart.box((-9, -21.3, 6 * sign), (1.7, 7.7, 1.86), SLATE, .35)
        cart.box((-9, -25, 6 * sign), (2.3, 1.1, 2.44), INK)
        for s in BOTH:
            cart.rod((10.6 * s, -5, 7.6 * sign), (10.6 * s, 16, 7.6 * sign), .77, GOLD, 8)
        wheel = Model()
        wheel.ring((0, 0, 0), 7.31, 5.75, 2.07, INK, 20)
        wheel.ring((0, 0, .65), 6.58, 5.39, 1.21, GOLD, 20)
        radial(wheel, 8, 3.21, 0, .45, (.65, 4.89, 1.12), BRASS)
        disc(wheel, (0, 0, .36), 1.77, 2.75, GOLD, 10)
        disc(wheel, (0, 0, 1.83), .76, .57, CREAM, 8)
        cart.add(wheel, (5.1, -18.5, sign * 10.25), (0, 0 if sign > 0 else 180, 0))
        cart.box((sign * 5.36, -11.4, -8.49), (9.6, 9.68, .65), RED, .3)
        cart.box((sign * 1.83, -10, -8.96), (1.08, 3.21, 1.16), GOLD)
    cart.rod((5.1, -18.5, -10), (5.1, -18.5, 10), 1.19, STEEL, 9)
    # A curved, striped awning and a shallow kettle suspended beneath it.
    awning = Model()
    for j in range(9):
        k = (j - 4) * 2.85
        color = CREAM if j % 2 == 0 else RED
        awning.poly([(-9.07, 14.5), (-8.7, 18.61), (-5.38, 23.29), (0, 25.61),
                     (5.38, 23.29), (8.7, 18.61), (9.07, 14.5)],
                    k - 1.42, k + 1.42, color)
        awning.box((0, 13.45, k), (18.2, 2.6, 2.81), color, .54)
    for s in BOTH:
        awning.poly([(-9.06, 14.51), (-8.68, 18.59), (-5.36, 23.27), (0, 25.57),
                     (5.36, 23.27), (8.68, 18.59), (9.06, 14.51)],
                    *sorted((s * 12.81, s * 13.22)), RUBY)
    cart.add(awning, rot=(0, 90, 0))
    cart.box((0, 12.41, 0), (23.62, 1.41, 15.87), JAM, .4)
    cart.rod((0, 9.64, 0), (0, 13, 0), 1.41, BRASS, 8)
    cart.rod((0, 8.55, 0), (0, 11, 0), 4.64, STEEL, 12, 6.4)
    cart.rod((0, 10.48, 0), (0, 11.42, 0), 6.48, SILVER, 12)
    # Alternating rows of kernels form a mound, falling away on all sides.
    cart.box((0, -3.82, 0), (20.7, 2.61, 15), 0xECAE42, .86)
    for i in range(-3, 4):
        for j in range(-2, 3):
            x = i * 2.8 + .34 * sin(13 * j + i)
            z = j * 3.07 + .4 * cos(j + i * 4)
            h = 4.74 - .79 * abs(i) - .8 * abs(j) + .62 * sin(6 * i + 3 * j)
            tint = (CREAM, LEMON, WHITE, 0xFFDA83)[(7 * i + j) % 4]
            cart.ball((x, -3.5 + h * .47, z), (2.04, 1.45 + h * .51, 2.1), tint, 6, 4)
            if (i + j) % 2:
                cart.ball((x + .87, -2.77 + h, z + .8), (1.17, 1.4, 1.3), CREAM, 5, 3)
    m.add(cart, rot=(11, 21, 0))


def pinball(m, ink):
    teal, dark, mint = 0x04ABBC, 0x09616C, 0x33FFFF
    coral, cherry, sun = 0xFB619F, 0xFF321C, 0xFFEF10
    game = Model()
    game.box((0, -.5, 0), (22.8, 10.7, 34.6), INK, .51)
    game.box((0, -.62, 0), (23.09, 8.5, 35.13), teal, .36)
    game.box((0, -.75, 17.5), (21.32, 7.74, .85), dark)
    game.box((-1.6, -.41, 18), (8.36, 6.12, .95), INK, .4)
    for a in (-3, .06):
        game.box((a, .46, 18.43), (1.82, 2.8, .68), STEEL)
        game.box((a, 1, 18.81), (.95, .44, .11), INK)
    disc(game, (8, .76, 18.25), 1.25, 1.7, BRASS, 10)
    disc(game, (8, .76, 19.63), .57, 2, SILVER, 8)
    game.ball((8, .76, 20.88), (1.19,) * 3, cherry, 8, 4)
    for s in BOTH:
        for t in BOTH:
            game.rod((10 * s, -21, 16 * t), (9.51 * s, -3.7, 15 * t), .92, COCOA, 6, 1.46)
            game.rod((10 * s, -21, 16 * t), (10 * s, -20, 16 * t), 1.24, BRASS, 8)
        game.rod((11 * s, 1, 11), (12.49 * s, 1, 11), 1.16, cherry, 9)
        game.box((10.72 * s, 5.4, 0), (1.59, 2, 34.4), INK, .48)
        game.box((10.72 * s, 6.28, 0), (.77, .47, 33.3), mint)
        game.box((11.55 * s, -.53, 0), (.21, .61, 29.3), dark)
        for z in (-13, 14):
            game.box((11.55 * s, -.36, z), (.32, 7.26, 1.57), INK)
    # Raised backbox with a framed marquee and the tile's star field.
    game.box((0, 13.8, -14.4), (23.6, 20.15, 6.87), teal, .8)
    game.box((0, 13.8, -11), (22.5, 18.36, 1.51), INK, .5)
    game.box((0, 14.43, -10.33), (19.75, 14.27, .94), cherry)
    marquee = {(x, y): ink.get((34 + x, 19 + y + x // 2), cherry) for x in range(8) for y in range(7)}
    stamp(game, marquee, (0, 14.43, -9.77), 18.21, 12.98)
    for k in range(5):
        game.box((0, 17.5 - k * 1.66, -17.89), (13.41, .84, .55), dark)
    game.box((0, 4.87, 2.59), (19.91, .57, 27.65), coral)
    for s in BOTH:
        game.box((s * 8.65, 5.53, 3.21), (.74, .87, 23.33), GOLD)
        game.box((s * 5.65, 5.61, 6.33), (1.12, 1.08, 7.42), INK, rot=(0, s * -28, 0))
        game.box((s * 4.52, 5.98, 12.09), (6.94, 1.69, 1.9), cherry, .51, (0, s * 24, 0))
        game.rod((s * 7, 6, 10.94), (s * 7, 7.31, 10.94), .92, WHITE, 8)
    for x, z in [(-4, -5.65), (4, -5.65), (0, .07)]:
        for h, radius, color in [(5.24, 2.62, INK), (6.24, 2.25, cherry), (7.11, 1.57, sun)]:
            game.rod((x, h - .26, z), (x, h + .87, z), radius, color, 10)
    game.ball((-1.47, 6.64, 7.36), (1.81,) * 3, SILVER, 10, 6)
    game.ball((-1.5, 7.81, 8.39), (.73,) * 3, WHITE, 7, 4)
    m.add(game, rot=(25, -37, 0))


def clock(m, ink):
    navy, teal, aqua = 0x072635, 0x0D8989, 0x74FFD3
    watch = Model()
    disc(watch, (0, 0, 0), 23.7, 8, COCOA, 40)
    for z, r, w, d, color in [
        (-3.92, 23.8, 3.1, 1.46, BRASS), (-2.4, 24.4, 2.3, 2, COPPER),
        (0, 24.9, 2.5, 2.17, GOLD), (2.33, 24.5, 2.8, 2.4, BRASS),
        (3.92, 23.7, 3.3, 2.2, GOLD), (4.95, 21.72, 1.8, 1.19, LEMON),
        (5.05, 20.15, 1.37, 1.4, COCOA), (5.19, 19.03, .9, 1.48, navy),
    ]:
        watch.ring((0, 0, z), r, r - w, d, color, 40)
    disc(watch, (0, 0, 4.5), 18.5, 1.46, WHITE, 40)
    radial(watch, 12, 15.85, 0, 5.42, (1.33, 3.41, .52), teal)
    radial(watch, 4, 15.88, 0, 5.63, (2.18, 4.14, .59), navy)
    for a in (10, 20):
        radial(watch, 12, 17.01, 0, 5.39, (.48, 1.32, .51), teal, a)
    disc(watch, (0, 0, 5.28), 12.36, .69, COPPER, 32)
    disc(watch, (0, 0, 5.66), 11.62, .56, teal, 32)
    disc(watch, (0, 0, 5.89), 10.75, .43, aqua, 32)
    for a, length, z in [(49, 12.81, 6.56), (-43, 15.69, 7.12)]:
        hand = Model()
        hand.poly([(-.73, -2.24), (1, -2.24), (.92, length - 3.5), (1.84, length - 3.61),
                   (0, length), (-1.8, length - 3.61), (-.73, length - 3.52)], z - .39, z + .13, COCOA)
        hand.box((0, length * .45, z + .17), (.58, length * .73, .21), GOLD)
        watch.add(hand, rot=(0, 0, a))
    disc(watch, (0, 0, 7.45), 2.55, 1.27, BRASS, 12)
    disc(watch, (0, 0, 8.18), 1.3, .54, LEMON, 10)
    # Visible movement through a second bezel on the reverse.
    back = Model()
    disc(back, (0, 0, 4), 21, 1, navy, 32)
    back.ring((0, 0, 4.86), 22.38, 18.6, 1.53, COPPER, 32)
    back.ring((0, 0, 5.51), 21.13, 19.12, 1.29, GOLD, 32)
    for level, (x, y, r, n, c, a) in enumerate([
        (-5.63, 5.83, 9.35, 16, BRASS, 8), (8.42, 4.83, 5.79, 10, GOLD, 24),
        (4, -7.05, 7.47, 13, 0xE97134, 14), (-8.35, -7.56, 5.17, 9, LEMON, 11),
    ]):
        gear(back, (x, y, 5.39 + .09 * level), r, n, c, a)
    watch.add(back, rot=(0, 180, 0))
    watch.rod((0, 22, 0), (0, 30, 0), 2.49, COPPER, 12)
    watch.rod((0, 26.7, 0), (0, 30.61, 0), 4.47, BRASS, 12)
    for j in range(12):
        x, z = 4.38 * cos(j * tau / 12), 4.38 * sin(j * tau / 12)
        watch.rod((x, 26.89, z), (x, 30.39, z), .59, GOLD, 6)
    watch.ball((0, 30.23, 0), (3.96, 1.81, 3.96), GOLD, 10, 5)
    watch.ring((0, 32.13, 0), 8.67, 6.24, 2.62, COPPER, 24)
    watch.ring((0, 32.13, .86), 8.52, 6.58, 1.46, GOLD, 24)
    m.add(watch, rot=(1, 9, -2))


def build(m, index, ink):
    builders = {20: castle, 21: popcorn, 22: pinball, 23: clock}
    builders[index](m, ink)
