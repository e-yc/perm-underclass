"""Ceramics, keepsakes and manuscripts for the training line."""

from math import cos, pi, sin, tau


def _around(a, y, radius):
    return (radius * sin(a), y, radius * cos(a))


def vase(m):
    # A thrown foot, rounded shoulders, a narrow neck and a flared, hollow lip.
    white, blue, navy, sky = 0xFAFAF2, 0x2855C7, 0x162F76, 0x80BAEF
    profile = [
        (-30, 9), (-29, 10), (-27, 10), (-26, 9), (-24, 12),
        (-20, 16), (-18, 17), (-15, 18), (-11, 19), (-8, 19.3),
        (-5, 19), (-1, 18), (1, 17), (4, 15), (7, 11), (11, 8),
        (14, 7), (20, 6.5), (22, 7), (24, 7.5), (26, 9.5), (28, 10),
        (29, 9), (29, 7), (27, 6), (23, 5), (13, 5),
    ]
    fills = [
        navy, blue, white, navy, white, blue, navy, white, white,
        white, white, white, blue, white, white, white, white, white,
        blue, white, blue, sky, white, blue, navy, 0x102149,
    ]
    # The brushwork follows the facets all the way around the pot. The
    # triangles meet at the point of each leaf, even on the tapered shoulder.
    n = 32
    for i in range(n):
        a, b = tau * i/n, tau * (i+1)/n
        left = [_around(a, *p) for p in profile]
        right = [_around(b, *p) for p in profile]
        m.face([(0, -30, 0), right[0], left[0]], navy)
        m.face([(0, 13, 0), left[-1], right[-1]], 0x102149)
        for j, ink in enumerate(fills):
            bl, br, tr, tl = left[j], right[j], right[j+1], left[j+1]
            if j in (4, 13):
                # Blue scallops above the foot and around the shoulder.
                m.face([bl, br, tl if i % 2 else tr], navy if j == 4 else blue)
                m.face([tl, br if i % 2 else bl, tr], white)
            elif j in (7, 8, 9, 10):
                # Alternating large blossoms and small lozenges.
                pattern = ("...XX...", "X.XXXX.X", "X.XXXX.X", "...XX...")[j-7]
                ink = blue if pattern[(i+4) % 8] == "X" else white
                if j in (8, 9) and i % 8 in (0, 7):
                    ink = sky
                m.face([bl, br, tr, tl], ink)
            else:
                if 14 <= j <= 16 and i % 4 in (1, 2):
                    ink = blue
                m.face([bl, br, tr, tl], ink)


def starter(m):
    # Thick glass base, golden dough, pale froth and a blue glass shoulder.
    cream, malt, toast = 0xFFF5D4, 0xFFBE59, 0xDC7735
    m.lathe([(-29, 16), (-28, 18), (-26, 19), (-24, 19), (-23, 19),
             (-20, 19), (-4, 19), (-1, 19), (5, 19), (10, 19),
             (14, 16), (17, 16)],
            [0x506D8A, 0x87BBC9, 0xC0F6FF, 0xFFF5D4, 0xEB8C42, malt,
             0xFFD17C, cream, 0xC9EBEB, 0xA9D6DF, 0x548695], n=24)
    # A few large air pockets and ridges where the foam has begun to rise.
    for a, y, r in [(-1.1, -8, 2), (-.73, -17, 2.6), (-.22, -11, 1.6),
                    (.94, -9, 1.8), (1.42, -18, 2.3), (1.9, -7, 1.1),
                    (2.5, -13, 3), (3.3, -6, 1.8), (4, -17, 1.7)]:
        m.ball(_around(a, y, 18.3), (r, r, r), cream, n=7, rings=4)
    for i, h in enumerate([4, 2, 1, 4, 1, 3, 2, 2, 4, 1, 2, 3]):
        m.ball(_around(i*pi/6, -1, 16), (3.8, h + 1, 3.8), cream, n=7, rings=4)
    # Broken specular streaks on the glass.
    for a, y, length in [(-.98, 7, 11), (-.98, -5, 7), (-.98, -16, 7),
                         (1.49, 4, 9), (1.49, -11, 13)]:
        m.box(_around(a, y, 19), (1.7, length, .7), 0xF5FFFF, rot=(0, a*180/pi, 0))

    # Gathered cloth cap, tied with a twisted cord that pinches the folds.
    def fold(k):
        a = k*pi/12
        return [_around(a, 11 + 1.8*cos(6*a), 22.5 - 2*(k % 2)),
                _around(a, 19, 16.8), _around(a, 24, 19.5 - .9*(k % 2)),
                _around(a, 26, 17)]
    for i in range(24):
        left, right = fold(i), fold(i+1)
        for j, color in enumerate((0x59829E if i % 2 else 0x8CBCD4, 0x739EB7, 0xADD5E4)):
            m.face([left[j], right[j], right[j+1], left[j+1]], color)
        m.face([left[0], (0, 15, 0), right[0]], 0x38556B)
        m.face([left[-1], right[-1], (0, 27, 0)], 0xA3C9DB)
    m.lathe([(17, 17.7), (17.6, 18.5), (19.6, 18.5), (20.2, 17.7)],
            [0x65371F, toast, 0xFFD375], n=24)
    # Paper label with a simple ear of wheat, hanging off the knot.
    m.path([(5, 19, 17), (6, 15, 20), (5, 9, 21)], 1, 0x65371F, n=6)
    m.poly([(-2, -15), (13, -15), (13, 6), (9, 10), (2, 10), (-2, 6)], 17, 21, 0x9B5428)
    m.poly([(-1, -14), (12, -14), (12, 5.5), (8.5, 9), (2.5, 9), (-1, 5.5)], 21, 21.6, cream)
    m.rod((5.5, 6, 21.5), (5.5, 6, 22), 1.6, 0x613722, n=8)
    m.box((5.5, -5, 22), (1.2, 13, .8), 0x964A28)
    for y in (-7, -2):
        for side in (-1, 1):
            m.ball((5.5 + side*2, y, 22), (1.5, 3.3, .7), toast, n=6, rings=4,
                   rot=(0, 0, -side*38))


def seeds(m):
    # Cut away the front of the cyan capsule so the silhouette of the seedling
    # stays visible with opaque vertex paint. Keep the two thick glass edges.
    brass, orange, amber = 0xFFCA62, 0xED843F, 0xB34135
    m.lathe([(-30, 12), (-29, 14), (-26, 14), (-24, 14), (-24, 12.8),
             (-22, 12.8), (-20, 11.5), (-19, 10.6)],
            [amber, orange, brass, 0xFFE4A0, 0x263651, 0x667D93, 0x243149])
    m.lathe([(22, 12.8), (24, 12.8), (24, 14), (26, 14), (29, 14), (30, 12)],
            [0x35445D, amber, orange, brass, 0xFFE4A0])
    for i in range(12):
        a = tau*i/12
        m.box(_around(a, 27, 13.9), (1.8, 3.6, .8), 0xFFDF89, rot=(0, 30*i, 0))
        m.box(_around(a, -22.9, 12.8), (2, 1.4, .7), 0x78F4FA, rot=(0, 30*i, 0))
    for i in range(12):
        a = pi/2 + i*pi/12
        b = a + pi/12
        for r, color in [(12, 0x29BCCB), (11, 0x82EFFF)]:
            face = [_around(a, -21, r), _around(b, -21, r),
                    _around(b, 23, r), _around(a, 23, r)]
            m.face(face if r == 12 else face[::-1], color)
    for x in (-11.5, 11.5):
        m.box((x, 1, 0), (1.7, 44, 2), 0xC6FBFF, bevel=.5)
        m.box((x, 10, 1), (1.2, 15, .7), 0xFFFFFF)
        m.box((x, -4, 1), (1.2, 5, .7), 0xFFFFFF)
    # Soil, the two halves of a split seed coat and a crooked green shoot.
    m.ball((0, -19, 0), (10.5, 2.2, 10.5), 0x3D3544, n=14, rings=4)
    m.ball((0, -13.5, 0), (7.3, 5.5, 5), 0x262136, rot=(0, 0, 32))
    m.ball((-2, -11, 2), (6.4, 4, 3.7), 0x55465D, rot=(0, 0, 45))
    m.ball((-4.5, -10.8, 5.1), (2, 1, .5), 0xB48E92, n=7, rings=4, rot=(0, 0, 45))
    m.path([(2, -11, 2), (2.3, -6, 1), (-.3, 3, 0), (1.2, 9, 0)], 1.22, 0x1D863D)
    # Each leaf folds along its midrib. Two different greens keep the facets
    # distinct even when the leaf is only a few pixels across.
    for side, y, length in ((-1, 2, 9), (1, 7.5, 11)):
        base, tip = (0, y, 0), (10*side, y + length, -.5)
        ridge = (5*side, y + length*.53, 4)
        rim = [base, (6*side, y + .9, 1), (9*side, y + length*.51, .6),
               tip, (4*side, y + length*.88, 0), (.4*side, y + length*.55, 1)]
        for j, p in enumerate(rim):
            tri = [p, rim[(j+1) % len(rim)], ridge]
            if side < 0:
                tri.reverse()
            m.face(tri, 0x3CC34F if j < 3 else 0xA8F45C)
            m.face(tri[::-1], 0x25974F)
        m.rod(base, ridge, .7, 0xC7F970, n=6, r2=.45)


def laws(m):
    # The scroll is a continuous strip. The curves at both ends turn back on
    # themselves, so the ends read as coils even from a steep side angle.
    paper, gold, edge, ink = 0xFFF3D9, 0xFFCA68, 0xC77338, 0x383554
    m.box((0, 0, -.7), (38, 39, 1.4), paper, bevel=.5)
    for x in (-18, 18):
        m.box((x, 0, .1), (1.7, 37, .6), gold)
    for sign in (-1, 1):
        def coil(k, inner):
            a = tau*k/14
            r = 5.7 - .15*k - inner*1.3
            return (sign*(19 + r*sin(a)), 4.95 - r*cos(a))
        for i in range(22):
            corners = [coil(i, 0), coil(i+1, 0), coil(i+1, 1), coil(i, 1)]
            if sign < 0:
                corners.reverse()
            # End grain on the left and right, shaded inner wall and gilt hem.
            for x in (-21, 21):
                face = [(x, y, z) for y, z in corners]
                m.face(face if x > 0 else face[::-1], edge if i > 13 else gold)
            for j in range(4):
                # Close the two cut ends, leaving no seams between segments.
                if (j == 1 and i != 21) or (j == 3 and i != 0):
                    continue
                y, z = corners[j]
                yy, zz = corners[(j+1) % 4]
                outer = j == (0 if sign > 0 else 2)
                color = gold if i in (3, 4, 10, 11) else paper
                if j in (1, 3):
                    color = gold
                elif not outer:
                    color = 0xBD6D34
                m.face([(-21, y, z), (-21, yy, zz), (21, yy, zz), (21, y, z)], color)
    m.box((0, 13, .4), (23, 2.1, .7), ink)
    for y, widths in [(8, (9, 17)), (4, (18, 7)), (0, (12, 14)), (-4, (8, 11)), (-8, (14,))]:
        x = -14
        for w in widths:
            m.box((x+w/2, y, .3), (w, 1.35, .6), 0x60647C)
            x += w + 2
    m.path([(-13, -15, .6), (-9, -11, .6), (-10, -15, .6), (-5, -13, .6), (0, -14, .6)],
           .7, ink, n=5)
    # The ribbons drape over the lower roll. A gold star stamps the wax.
    for x, dx in [(7, -3), (12, 3)]:
        m.poly([(x-3, -12), (x+3, -12), (x+dx+3, -31), (x+dx, -28),
                (x+dx-3, -31)], 10.6, 12, 0x283D84)
    for z, z2, r, color in [(3, 12.5, 7.8, 0x812339), (12.5, 14, 8.7, 0xA7213F),
                            (14, 15, 7.6, 0xF64347), (15, 15.6, 6.3, 0xB92142)]:
        m.rod((9.5, -14, z), (9.5, -14, z2), r, color, n=14)
    star = []
    for i in range(10):
        r = 2.6 if i % 2 else 5.5
        star.append((9.5 + r*sin(i*pi/5), -14 + r*cos(i*pi/5)))
    m.poly(star, 15.5, 16.1, gold)


def languages(m):
    # Two interlocking speech bubbles with cast rims, offset in depth like
    # a pair of enamel pins. Both glyphs have their own solid strokes.
    navy, china, blue = 0x172348, 0xFFF9E8, 0x395CC8
    def bubble(x, y, z, side, enamel, rim):
        m.box((x, y, z), (39, 32, 9), rim, bevel=4)
        m.box((x, y, z+2), (37, 30, 7), enamel, bevel=3.3)
        m.poly([(x+side*4, y-13), (x+side*15, y-11), (x+side*16, y-24)],
               z-2, z+3, rim)
        m.poly([(x+side*5, y-12), (x+side*13, y-11), (x+side*14, y-21)],
               z+2, z+5, enamel)
    bubble(-11, 10, -5, -1, blue, navy)
    bubble(11, -7, 5, 1, china, 0x7CA7C4)
    # Latin A on the raised blue tile, shifted left of the overlap.
    for sign in (-1, 1):
        m.rod((-16.5, 20, 1.5), (-16.5 + sign*7.2, 1, 1.5), 2.3, china, n=8)
    m.box((-16.5, 8, 1.5), (10.5, 3.8, 3.8), china, bevel=.6)
    # 文 on the cream tile.
    m.box((11, 3, 11), (4, 5, 2.3), navy, bevel=.6, rot=(0, 0, 20))
    m.box((11, -.4, 11), (23, 3.5, 2.5), navy, bevel=.6)
    m.poly([(3, -1), (7, -1), (10, -7), (16, -12), (23, -15),
            (20, -18.5), (13, -14.5), (7, -9)], 10.4, 12.3, navy)
    m.poly([(15, -1), (19.5, -1), (16, -8), (10, -14), (2, -18.5),
            (-.5, -15), (7, -11.5), (12, -7)], 10.4, 12.5, navy)


def novel(m):
    # Six packets of manuscript, not quite squared up, with alternating
    # deckled page edges. The binding runs around all four sides.
    paper, cord, ribbon = 0xFFFDF4, 0x44244B, 0x9B3657
    for i, (x, y, tone) in enumerate([
        (-.3, 0, 0xD3E2EE), (.3, .5, 0xFCFBF3), (-.4, -.5, 0xEDF1F5),
        (.4, .2, 0xD4E3EA), (0, .6, 0xF2F3F0), (0, 0, paper),
    ]):
        z = -9 + 3.6*i
        m.box((x, y, z), (41, 55, 3.2), tone, bevel=.45)
        m.box((x, y, z-1.78), (40.6, 54.6, .5), 0x7392AD)
    # Title, paragraph indents and a red editor's line.
    m.box((-11.5, 21.5, 10.8), (10, 2.3, .6), 0x2E3553)
    m.box((9, 21.5, 10.8), (13.5, 2.3, .6), 0x2E3553)
    for j, w in enumerate((27, 32, 22, 26, 32, 21, 31, 32, 15)):
        y = 16 - 4.7*j
        x = -11 if j in (0, 3) else -16
        m.box((x+w/2, y, 10.8), (w, 1.35, .55), 0x66859C)
    m.box((14, -23, 10.8), (4, 1.6, .6), 0xA93855)
    for z in (-11.6, 11.6):
        m.box((0, 0, z), (3.8, 57.5, 1.85), cord, bevel=.5)
        m.box((0, 1.8, z*1.06), (43, 3.9, 1.85), cord, bevel=.5)
    for side in (-1, 1):
        m.box((21.2*side, 1.8, 0), (1.6, 3.9, 25.6), cord, bevel=.5)
        m.box((0, 28.1*side, 0), (3.8, 1.7, 24.6), cord, bevel=.5)
        # Raised bow with visible space inside each loop.
        loop = [(0, 2, 14), (side*6, 9, 17), (side*11, 10, 17),
                (side*13, 6, 16), (side*10, 3, 15), (0, 2, 14)]
        m.path(loop, 1.65, ribbon, n=7)
        m.poly([(0, 3), (side*12, -9), (side*8, -9), (side*8, -13),
                (-side*2, 0)], 12.6, 14.2, ribbon)
    m.box((0, 2, 15), (6, 6, 6), 0xC24459, bevel=1.4, rot=(0, 0, 18))
