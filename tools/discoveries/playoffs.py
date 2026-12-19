"""Scouting Report through Arcade Royale. Painted miniatures in +Z front, +Y up."""
from math import cos, sin, tau
from mesh import Model
from finish import stamp

INK, STEEL, SILVER = 0x171327, 0x484960, 0xA8B3CC
GOLD, LEMON, LIGHT = 0xFFCA0C, 0xFFEB51, 0xFFFDF4
SIDES = (-1, 1)


def replay(m, ink):
    red, ruby, blush = 0xF40540, 0xA90327, 0xFF6686
    # Curved cabinet, stepped flyback housing, cooling louvers and cable sockets.
    m.box((0, 0, 0), (46, 33, 23), ruby, 4)
    m.box((0, 0, 7), (45, 32, 11), red, 3)
    m.box((-3, 1, -11), (32, 24, 10), 0x800C28, 3)
    for x in range(-14, 10, 3):
        m.box((x, 6, -16), (1.3, 7, .6), INK)
    for x, c in zip((-10, -6, -2), (GOLD, LIGHT, red)):
        m.rod((x, -5, -15.8), (x, -5, -16.8), 1.45, c, 10)
        m.rod((x, -5, -16.6), (x, -5, -17), .8, INK, 8)
    for s in SIDES:
        m.box((s*14, -16, 0), (6, 5, 15), ruby, 1)
        for z in range(-6, 6, 3):
            m.box((s*23, 5, z), (.5, 8, 1.4), 0x570B21)

    # Successive chamfered outlines of the lip, bezel and phosphor.
    def panel(w, h, r, back, front, color):
        x = -5
        m.poly([(x-w+r,h), (x+w-r,h), (x+w,h-r), (x+w,r-h),
                (x+w-r,-h), (x-w+r,-h), (x-w,r-h), (x-w,h-r)], back, front, color)
    panel(18, 15.5, 3, 10, 14.2, ruby)
    panel(17.6, 15, 3, 14, 15, red)
    panel(15.7, 13.4, 2.7, 14.8, 15.5, blush)
    panel(15.2, 12.8, 2.6, 15.2, 16, STEEL)
    panel(14.4, 11.9, 2.4, 15.7, 16.6, INK)
    panel(13.7, 11, 2, 16.3, 17, 0x128569)
    panel(12.9, 10.25, 2, 16.9, 17.4, 0x36D9B4)
    stamp(m, ink, (-5, -.5, 17.55), 16, 13, (15, 30, 31, 43))
    m.box((-13, 7, 17.46), (2, 3, .25), LIGHT)
    m.box((-5, 14.5, 15.1), (24, .75, .45), blush)
    for y in (-5, 5):
        for z, r, c in [(13, 3.4, INK), (14.8, 2.6, STEEL), (15.7, 2.2, 0x77758D)]:
            m.rod((17.3, y, 12), (17.3, y, z), r, c, 10)
        m.box((17.3, y, 15.9), (.9, 4, .65), SILVER, .2, (0, 0, y*6))
    m.ball((0, 16, 0), (5, 3, 4), red)
    for s in SIDES:
        m.rod((s*2, 17, 0), (s*11, 27, -2), .8, STEEL, 8, .54)
        m.ball((s*11, 27, -2), (1.1,)*3, SILVER, 8, 4)


def cinema(m, ink):
    granite, pewter, wine = 0x393F49, 0x7F838E, 0x682E30
    cream, paint = 0xF4DBBD, 0xE1484B
    # Setbacks of the Art Deco tower run all the way around the auditorium.
    m.box((0, -26, 0), (39, 3, 28), granite, .7)
    m.box((0, -24.7, .25), (37, 1.5, 27), pewter, .4)
    m.box((0, -7.6, -2), (33, 33, 21), granite, 1)
    m.box((0, -7.6, -1.4), (31, 31, 22), pewter, .7)
    m.box((0, -.5, .2), (21, 30, 19.6), wine, .7)
    m.box((0, 11, .5), (18, 10, 17.6), cream, .6)
    m.box((0, 11, 1), (12, 20, 17.6), wine, .7)
    for s in SIDES:
        m.box((s*8, 4, 10), (5.5, 21, 2.6), cream, .5)
        m.box((s*6.7, 10, 10), (3.5, 12.7, 2.8), cream, .45)
        m.box((s*3.6, 7, 10.5), (2.7, 25, 2.1), paint, .4)
        m.box((s*11, -18, 10), (5, 12, 3.4), wine, .4)
        m.box((s*11, -17, 11.4), (3, 9, 1.2), cream)
        m.box((s*11, -23, 11), (4, 2, 2.4), paint)
        for y in range(-23, -6, 3):
            m.box((s*14.75, y, 10), (2.5, 2, 2.3), paint if y > -13 else pewter)
        # Double glass doors, handles, side posters and rear exit.
        m.box((s*3.5, -18, 9.5), (7, 11.6, 1.9), granite)
        for y in (-20.5, -16):
            m.box((s*3.5, y, 10.4), (4, 3.4, .5), 0x8FA9C8)
        m.box((s*.95, -18.5, 10.8), (.8, 2.4, 1.1), GOLD)
        m.box((s*16.45, -10, 0), (.9, 14, 11), wine, .3)
        m.box((s*17, -10, 0), (.4, 12, 9), cream)
        for j, k in enumerate((5, 7, 4, 6)):
            m.box((s*17.3, -14 + j*2.5, 0), (.4, 1, k), paint if j % 2 else GOLD)
        m.box((s*6, -18, -12.55), (8, 12, .8), wine)
        m.box((s*6, -18, -13), (6, 1, .6), SILVER)
    m.box((0, 8, 10.6), (2, 29, 2.6), wine)
    m.box((0, 6, 12), (.9, 22, .7), GOLD)
    m.poly([(-6,17), (-6,22), (-2,24), (0,27), (2,24), (6,22), (6,17)], 2, 11.6, wine)
    m.poly([(-5,18), (-5,21), (0,25.8), (5,21), (5,18), (4,18), (4,21), (-4,21), (-4,18)], 11.45, 12.3, GOLD)
    m.box((0, 22, 12), (3.2, 4.5, 2), LEMON, .6)
    m.box((0, 22, 13), (1.7, 2.8, .5), LIGHT)
    m.box((0, -23.4, 11), (14, 1, 4), paint)
    # Projecting illuminated marquee.
    m.box((0, -9, 12), (28, 7.5, 9), wine, .6)
    m.box((0, -9, 13), (27, 5.4, 8), GOLD, .35)
    stamp(m, ink, (0, -9, 17.12), 25, 5, (20, 37, 45, 42))
    for s in SIDES:
        for x in range(-12, 13, 3):
            m.ball((x, -9 + s*2.45, 17), (.55,)*3, LIGHT, 6, 4)


def arcade(m, ink):
    violet, purple, neon = 0x410374, 0x72199F, 0xC36BE3
    cyan, red = 0x37CED0, 0xEB2343
    # Cut the same raked silhouette on each side of the coin-op.
    profile = [(-13, -26), (-13, 21), (8, 21), (11, 19), (11, 14),
               (7, 11), (9, -2), (15, -5), (15, -9), (11, -12), (11, -26)]
    m.box((0, -3, -5), (25.5, 44, 15), violet, 1)
    m.box((0, -17, 2), (25.4, 17, 17), 0x280649, 1)
    for s in SIDES:
        panel = Model()
        panel.poly(profile, -1, 1, violet)
        panel.poly([(-11, -8), (-11, 18), (-8, 18), (-8, -6), (8, -14), (8, -17)],
                   -1.2, 1.2, purple)
        m.add(panel, (13*s, 0, 0), (0, -90, 0))
        for z in (-9, 8):
            m.box((11*s, -26, z), (5, 3, 5), INK, .45)
        for y, z, h in [(17, 10.5, 6), (5, 7.9, 9), (-18, 11, 10)]:
            m.box((s*13, y, z), (1.65, h, 1.5), purple)
    # Sloping glass and heart, under a checkerboard lightbox.
    screen = Model()
    screen.box((0, 0, 0), (25, 18, 7), INK, .8)
    screen.box((0, 0, 3.4), (21, 16, 1.5), 0x0B647D, .65)
    screen.box((0, 0, 4), (19, 14, .8), cyan, .35)
    stamp(screen, ink, (0, 0, 4.53), 18, 13.6, (26, 19, 39, 32))
    m.add(screen, (0, 5, 3), (-8, 0, 0))
    m.box((0, 17, 4), (25.7, 7.8, 14), violet, .6)
    m.box((0, 17, 11), (22, 5, 1), INK, .25)
    stamp(m, ink, (0, 16.8, 11.62), 21, 3, (21, 12, 38, 15))
    m.poly([(-6,20), (-7,25), (-3,23), (0,27), (3,23), (7,25), (6,20)], 1, 7, GOLD)
    for x, y in ((-6, 25), (0, 27), (6, 25)):
        m.box((x, y, 4), (2, 2, 6.5), LEMON, .36)
    # Projecting control shelf and a recessed coin door.
    m.box((0, -7, 8), (29, 5, 15.85), violet, .8)
    m.box((0, -4.5, 10), (28, 1.5, 12.35), purple, .4)
    m.box((0, -4.1, 11), (25, 1, 10), neon, .3)
    m.rod((-9, -4, 12), (-9, 0, 12), .8, INK, 8)
    m.ball((-9, .4, 12), (1.85,)*3, red, 10, 6)
    for x in (0, 6):
        m.rod((x, -4, 12), (x, -3, 12), 2.2, INK)
        m.rod((x, -3.1, 12), (x, -2, 12), 1.7, red if x else 0xFF3292)
    m.box((0, -17, 10.7), (14, 11, 1.6), purple, .7)
    m.box((0, -17, 11.5), (12, 9, 1), INK, .3)
    m.box((0, -16, 12), (4, 3, 1.2), STEEL, .3)
    m.box((0, -16, 12.6), (2.8, .9, .4), INK)
    m.box((0, -7, -12.5), (20, 31, .9), 0x2C094E, .4)
    for y in range(-2, 5, 2):
        m.box((0, y, -13), (14, 1, .45), INK)


def scout(m, ink):
    leather, wood, paper = 0x6B2F35, 0x905443, 0xFFF7DC
    m.box((0, 0, 0), (39, 49, 4.5), leather, 1.3)
    m.box((0, .35, 2), (38, 47, 1.6), wood, .65)
    m.box((0, 0, 3), (32, 41, 1.4), 0x4D2925, .4)
    m.box((0, 0, 3.8), (30, 39, 1.2), 0xCBB391, .45)
    m.box((0, .5, 4.4), (29, 38, .55), paper, .2)
    stamp(m, ink, (0, -1.5, 4.8), 29, 34, (16, 19, 45, 53))
    m.poly([(10,-19), (14.6,-14.4), (14.6,-19)], 4.45, 5, 0xB69C7D)
    m.poly([(10,-18.8), (10,-14.4), (14.5,-14.4)], 4.71, 5.3, LIGHT)
    # Steel clip with open hanger, hinge and two rivets through the back.
    metal = 0xBED0D8
    m.ring((0, 26, 1.1), 3.85, 1.8, 2.5, metal, 14)
    m.box((0, 23, 1), (14, 4, 6.5), 0x738990, .7)
    m.box((0, 21, 4), (18, 5, 4), metal, .85)
    m.box((0, 20, 5.6), (23, 4.5, 3.4), metal, .8)
    m.box((0, 18.5, 6.7), (21, 2.5, 2), 0x82989F, .6)
    m.rod((-9, 22.5, 6), (9, 22.5, 6), 1.1, 0xDAE9E9, 10)
    m.box((0, 20, -2), (18, 5, 2), STEEL, .6)
    for s in SIDES:
        m.rod((6*s, 20, -2.8), (6*s, 20, -3.7), 1.2, metal, 8)
        m.box((-19, 15*s, .3), (1.4, 7, 4.8), 0xC8961F, .35)
        m.box((19, s*8-7, 0), (6, 3.5, 4.4), leather, .5)
    m.box((0, -2, -2.35), (16, 16, .45), wood, rot=(0, 0, 45))
    m.box((0, -2, -2.7), (13, 13, .5), leather, rot=(0, 0, 45))
    for x, y in [(0, 5), (-7, -2), (7, -2), (0, -9)]:
        m.box((x, y, -3), (2, 2, .6), paper, rot=(0, 0, 45))
    # Sharpened octagonal pencil with a crimped silver ferrule.
    for bottom, top, r, r2, c in [(-19, 5, 2.5, 2.5, 0xF6B714), (5, 8, 2.6, 2.6, metal),
                                  (-24, -19, .6, 2.5, 0xE19D76), (-25, -23, 0, 1, 0x268F32)]:
        m.rod((21.6, bottom, 1), (21.6, top, 1), max(.08, r), c, 8, r2)


def highlights(m, ink):
    bronze, film, teal = 0x894012, 0x241921, 0x11665F
    # A flange is four pierced quadrants. Each ring around a window runs from
    # the axle to the outer rim, with actual depth through the cutout.
    def flange(z):
        for j in range(4):
            a = j * tau / 4
            dx, dy = cos(a), sin(a)
            contour = [(r*cos(t*tau/32), r*sin(t*tau/32))
                       for r, span in [(17, range(-4, 5)), (4, range(4, -5, -1))]
                       for t in span]
            def point(x, y, depth):
                return (dx*x - dy*y, dy*x + dx*y, depth)
            def loops(depth):
                outer, inner = [], []
                for x, y in contour:
                    u = 4.2 / ((x-10.6)**2 + y*y)**.5
                    outer.append(point(x, y, depth))
                    inner.append(point(10.6 + (x-10.6)*u, y*u, depth))
                return outer, inner
            back, low = loops(z-1.05)
            front, high = loops(z+1.05)
            m.bridge(front, high, GOLD)
            m.bridge(low, back, 0xE79D06 if z > 0 else GOLD)
            m.bridge(high, low, bronze)
            for k in range(8):
                m.face([back[k], back[k+1], front[k+1], front[k]], 0xE49D08)
    for s in SIDES:
        flange(s*5)
        m.ring((0, 0, s*5), 17.9, 16.8, 2.6, GOLD, 32)
        m.ring((0, 0, s*6.3), 17.45, 16.9, .35, LEMON, 32)
        m.ring((0, 0, s*6.1), 5, 2.2, 1.3, 0xE8950E, 16)
        m.ring((0, 0, s*6.8), 4.35, 2.3, .45, LEMON, 16)
    m.ring((0, 0, 0), 4.4, 2, 13.25, bronze, 16)
    m.ring((0, 0, 0), 2.1, 1.6, 13.6, teal, 16)
    m.ring((0, 0, 0), 16.3, 14.6, 8.5, film, 32)
    m.ring((0, 0, 0), 6.3, 4.1, 8.3, bronze, 20)
    # The film peels off the rim, turns to face the viewer, then curls over.
    strip = Model()
    for i, angle in enumerate((-24, -9, 9, 25)):
        section = Model()
        section.box((0, 0, 0), (13, 5.6, .94), film, .18)
        section.box((0, 0, 0), (9, 5.52, 1.12), teal)
        for x in (-5.6, 5.6):
            for y in (-1.3, 1.3):
                section.box((x, y, 0), (1.25, 1.25, 1.1), GOLD)
        stamp(section, ink, (0, 0, .67), 8.8, 5.4, (46, 41 + i, 51, 45 + i))
        strip.add(section, (0, -i*5.16, (0, 1.5, 1.5, 0)[i]), (angle, 0, 0))
    m.add(strip, (15, -6, 7.5), (0, -7, 35))


def build(m, index, ink):
    (scout, replay, highlights, cinema, arcade)[index](m, ink)
