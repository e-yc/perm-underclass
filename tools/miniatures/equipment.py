"""The sound, software and film collection for the printer line."""

from math import cos, sin, radians, tau

INK = 0x191E35
SLATE = 0x364666
STEEL = 0x6584A2
SILVER = 0xABCBDD
MILK = 0xFAF3DE
AMBER = 0xFFBD53


def tape(m):
    """Split blue cassette case with a pair of open drive spindles."""
    shell, lip = 0x364F99, 0x5575CE
    # Leave room between the two halves of the shell for the drive wells.
    for side in (-1, 1):
        z = 2.3 * side
        m.box((0, 13, z), (60, 12, 4.3), shell, 1)
        m.box((0, -11, z), (60, 16, 4.3), shell, 1)
        for x, w in ((-24, 12), (0, 12), (24, 12)):
            m.box((x, 2, z), (w, 12, 4.2), shell, .6)

    # The narrow dark seam continues around the short sides.
    m.box((0, 13.5, 0), (59.6, 10.5, 1.4), INK)
    m.box((0, -11.5, 0), (59.6, 14.5, 1.4), INK)
    for x in (-24, 24):
        m.box((x, 2, 0), (11.6, 13, 1.4), INK)
    for x in (-12, 12):
        for s in (-1, 1):
            m.box((x, 2+s*5.5, 0), (13, 2.5, 8.2), shell)
            m.box((x+s*5.5, 2, 0), (2.5, 10, 8.2), shell)
        m.ring((x, 2, 0), 6.4, 4.05, 9.7, INK, 16)
        m.ring((x, 2, 0), 4.1, 3, 10.3, SILVER, 12)
        for i in range(6):
            a = i * tau / 6
            m.box((x + 2.8*cos(a), 2 + 2.8*sin(a), 0),
                  (1.7, 1.55, 8.8), MILK, rot=(0, 0, 60*i))

    for side in (-1, 1):
        def stripe(x, y, w, h, color, z=4.6):
            m.box((x, y, side*z), (w, h, .6), color)

        stripe(0, 12, 49, 8.6, MILK)
        stripe(0, -6.3, 49, 3.6, lip)
        for x in (-21.4, 21.4):
            for j, color in enumerate((0x31B77B, AMBER, 0xF1664B)):
                stripe(x, j*4-2.5, 6.2, 4, color)
        stripe(0, 2, 12, 12.8, INK)
        stripe(0, 2, 9, 7.2, STEEL, 5)
        stripe(0, 2, 5, 6.8, SILVER, 5.1)
        stripe(-1, 2, .8, 6, MILK, 5.2)
        # Handwritten demo label. A different take on side B.
        for x, w in ((-15, 8), (-5.5, 8), (2, 4)):
            stripe(x, 12, w, 1.4, SLATE, 5)
        stripe(17, 12, 6, 5, 0xDB4456 if side == 1 else STEEL, 5)

    for x in (-27, 27):
        for y in (-15, 15):
            m.rod((x, y, -4.9), (x, y, 4.9), 1.5, SILVER, 8)
            m.box((x, y, 4.92), (2, .52, .16), SLATE, rot=(0, 0, -40))
    m.poly([(-20, -19), (20, -19), (16.8, -9), (-16.8, -9)], -5.35, 5.35, lip)
    for x in (-14, -7, 7, 14):
        y = -16 if abs(x) == 14 else -13.5
        m.rod((x, y, -5.5), (x, y, 5.5), 1.7, INK, 8)
    # Black capstan openings along the underside of the head guard.
    for x in (-13, 0, 13):
        m.box((x, -19, 0), (8, .35, 6), INK)


def voice(m):
    """A condenser mic in a cradle, with a weighted desk stand and pop filter."""
    # Post and adjustment knob are offset to the right of the capsule.
    def column(x, lo, hi, r, c, taper=None):
        m.rod((x, lo, 0), (x, hi, 0), r, c, 12, taper)

    column(15, -28, -25, 11, SLATE)
    column(15, -25, -23, 11, STEEL, 9)
    column(15, -23, -22, 9, SLATE)
    column(15, -22, -18, 4, INK, 3)
    column(15, -18, -13, 1.8, STEEL)
    column(15, -13, 1, 1.25, SILVER)
    m.rod((9, 0, 0), (15, 0, 0), 2.8, INK)
    m.rod((15, 0, -3), (15, 0, 3), 3.35, SLATE)
    m.rod((15, 0, 3), (15, 0, 4), 2.1, SILVER)

    capsule(m)

    # Gooseneck curves under the mic and comes forward to support the filter.
    m.path([(1, -10, 0), (0, -15, 1), (-4, -19, 3), (-12, -19, 4),
            (-17, -16, 4), (-20, -10, 4), (-20, 4, 4)], 1.15, STEEL, 6)
    m.box((-20, 3, 4), (4.1, 5, 4), INK, .8)
    m.ring((-20, 15, 4), 11.6, 9.6, 3.5, SILVER, 20)
    m.rod((-20, 15, 3.3), (-20, 15, 4.7), 9.9, 0x27324A, 20)
    for i in range(-2, 3):
        dy = 3*i
        m.box((-20, 15+dy, 4.75), (17-.9*i*i, .7, .25), SLATE,
              rot=(0, 0, 12))


def game(m):
    """A cartridge with exposed contacts and a printed, two-colour sunset label."""
    m.box((0, 2, 0), (52, 39, 11), SILVER, 1.65)
    m.box((0, -17, 0), (45, 8.5, 10.6), SILVER, .8)
    m.box((0, -22.5, 0), (44, 7, 6), INK, .5)
    for x in range(-18, 19, 3):
        m.box((x, -23.4, 0), (1.9, 4.8, 6.55), AMBER)
    for s in (-1, 1):
        m.box((s*21.4, -22, 0), (2, 8.5, 10), STEEL, .5)
        m.rod((19*s, -13, -5.8), (19*s, -13, -5.25), 1.7, SLATE, 6)
    # Grip ribs roll onto the back. A recessed warning plaque sits beside them.
    m.box((-14, 0, 0), (10, 42, 11.45), STEEL)
    for y in range(-18, 22, 3):
        m.box((-14, y, 0), (9.7, 1.6, 12.8), 0xBDD6DE, .36)
    m.box((7, 3, -5.57), (24, 27, .7), STEEL, .3)
    for y in (9, 6, 3, 0, -3):
        m.box((7, y, -6), (17, 1.1, .25), SILVER)
    m.poly([(-3, -13), (4, -13), (.5, -17)], 5.3, 6, STEEL)

    m.box((8, 6, 5.6), (27, 30, 1), 0x722755, .45)
    m.box((8, 6.4, 6.15), (25, 29, .5), 0xD34151)
    m.box((8, 10, 6.5), (22, 15, .45), 0x55CE91)
    m.rod((12, 11, 6.7), (12, 11, 7.1), 4.7, 0xFFF280, 14)
    m.poly([(-3, 3), (4, 13.8), (13, 3)], 6.7, 7.35, 0x237777)
    m.poly([(1.5, 10), (4, 13.8), (7, 10.2), (4.5, 11)], 7.3, 7.6, MILK)
    m.poly([(5, 3), (14, 10), (19, 3)], 6.8, 7.5, 0x395385)
    for x, w in ((.5, 6), (7.5, 5)):
        m.box((x, -1.4, 6.5), (w, 1.7, .4), AMBER)
    m.rod((16, -3, 6.3), (16, -3, 7), 3.25, MILK, 10)
    m.rod((16, -3, 7), (16, -3, 7.3), 1.9, AMBER, 10)


def movies(m):
    """Opening clapper sticks pivot on the steel cheeks of a chalkboard."""
    m.box((0, -13, 0), (55, 31, 5.2), 0x161B31, 1)
    m.box((0, -13, 0), (52.4, 28.6, 5.8), SLATE, .4)
    clapper(m)
    # White rules, chalk marks and a big '01' take number.
    for y in (-7, -19):
        m.box((0, y, 0), (47, .95, 6.15), MILK)
    m.box((0, -23, 0), (1, 8, 6.15), MILK)
    for x, y, w in ((-16, -3.5, 13), (-4, -3.5, 7), (-16, -23, 7),
                    (-8, -23, 5), (10, -23, 11)):
        m.box((x, y, 3), (w, 1.6, .45), SILVER, rot=(0, 0, 6))
    m.ring((-3.5, -13, 3.05), 4.2, 2.25, .7, AMBER, 10)
    m.box((5, -13, 3.08), (2.25, 8, .7), AMBER)
    m.box((3.55, -10.7, 3.05), (3.4, 2, .57), AMBER, rot=(0, 0, 29))


def songs(m):
    """Vinyl with paired specular fans and grooves cut into both faces."""
    # Cut from the spindle to the rim. The centre label slopes down into
    # the alternating ridges of the grooves. Both highlights follow the cut.
    profile = [(1.8, 2.15), (3.1, 2), (10.7, 2), (12, 1.5), (14, 1.7),
               (14.6, 1.48), (17.7, 1.7), (18.4, 1.48), (21.4, 1.7),
               (22.1, 1.48), (25.3, 1.7), (26, 1.48), (29, 1.7), (30, 1.35)]
    for i in range(32):
        angles = (i*tau/32, (i+1)*tau/32)

        def edge(r, z):
            return [(r*cos(t), r*sin(t), z) for t in angles]

        band = min(abs(i % 16 - 11), 3)
        lip = (MILK, SILVER, STEEL, SLATE)[band]
        cut = (STEEL, SLATE, 0x293454, INK)[band]
        colors = [MILK, 0xCE3953, 0xF08050] + [cut, lip]*4 + [cut, STEEL]
        for side in (-1, 1):
            prev = edge(1.8, side*2.15)
            for (r, z), color in zip(profile[1:], colors):
                row = edge(r, side*z)
                m.face((row + prev[::-1])[::side], color)
                prev = row
        m.face(edge(30, -1.35) + edge(30, 1.35)[::-1], SLATE)
        m.face(edge(1.8, 2.15) + edge(1.8, -2.15)[::-1], INK)


def itself(m):
    """A tiny working copy of the original laptop, complete with a smile."""
    m.box((0, 0, 0), (56, 4.9, 36), STEEL, 1.5)
    m.box((0, 1.45, 0), (56.4, 3.2, 36.4), SILVER, 1.15)
    m.box((0, 1.2, 18), (11, .9, .5), MILK)
    for side in (-1, 1):
        for z in (-10, -4, 3):
            m.box((28*side, .4, z), (.55, 1.4, 4.25), SLATE)
        m.rod((side*14, 3.6, -15), (side*23, 3.6, -15), 2.3, SLATE)
    # Stepped keyboard, inset trackpad and a single coral return key.
    m.box((0, 3.1, -3), (49, .5, 17), STEEL)
    for row in range(4):
        spans = [1]*12 if row < 3 else [1, 1, 1, 5, 1, 1, 1, 1]
        x = -24
        for width in spans:
            color = 0xE85947 if row == 2 and x == 20 else SLATE
            m.box((x+2*width, 3.65, -9+row*4), (4*width-.7, .88, 3.1), color)
            x += 4*width
    m.box((0, 3.09, 11), (18, .33, 8.4), STEEL)
    m.box((0, 3.25, 11), (16.5, .3, 7.1), 0xC2DBE5)

    # The screen, bezel, webcam and face tilt back around the same axle.
    def lid(x, y, z, w, h, d, color, bevel=0):
        a = radians(-11)
        m.box((x, 3.7 + y*cos(a) - z*sin(a), -15 + z*cos(a) + y*sin(a)),
              (w, h, d), color, bevel, (-11, 0, 0))

    lid(0, 18, 0, 55, 36.5, 4.2, SILVER, 1.55)
    lid(0, 18, 1.6, 53.2, 34, 1.6, 0xE5F0EA, .7)
    lid(0, 18, 2.42, 49.2, 29.8, .8, INK, .35)
    lid(0, 34, 2.5, 2, 1.1, .4, SLATE)
    for x in (-8, 8):
        lid(x, 20, 2.9, 4.5, 6.8, 1, AMBER, .48)
        lid(x, 20.5, 3.36, 4.3, 5, .35, 0xFFDD74)
    lid(0, 12, 2.93, 8, 2.5, 1, AMBER, .4)
    for x in (-4.5, 4.5):
        lid(x, 13.4, 2.93, 2, 2, 1, AMBER, .32)


def clapper(m):
    # Stick coordinates run from the hinge to the free end. Put opposing
    # stripes on both faces so they still align when the bar is closed.
    for y, angle, slope in ((5, 0, 1), (13, 16, -1)):
        a = radians(angle)

        def point(x, dy):
            return (-23 + x*cos(a) - dy*sin(a), y + x*sin(a) + dy*cos(a))

        m.box((*point(23, 0), 0), (56, 8, 8), INK, .7, (0, 0, angle))
        for x in (9, 20, 31, 42):
            corners = [point(x + dx + slope*dy*.65, dy)
                       for dx, dy in ((-3, -3.8), (3, -3.8), (3, 3.8), (-3, 3.8))]
            for side in (-1, 1):
                m.poly(corners, 4*side-.22, 4*side+.22, MILK)

    plate = [(-28, 1), (-17, 1), (-17, 6), (-22, 16), (-28, 16)]
    for z in (-4.7, 4.7):
        m.poly(plate, z-.85, z+.85, STEEL)
    for x, y in ((-24, 12.6), (-24, 4.5), (-20.2, 4.5)):
        m.rod((x, y, -5.7), (x, y, 5.7), 1.35, SILVER, 8)


def capsule(m):
    def column(x, lo, hi, r, c, taper=None):
        m.rod((x, lo, 0), (x, hi, 0), r, c, 12, taper)

    column(1, -11, -8, 2.8, INK, 6.8)
    column(1, -8, 10, 6.8, SLATE)
    column(1, 9, 12, 7.8, STEEL)
    column(1, 10.7, 11.5, 7.9, SILVER)
    column(1, 12, 23, 6.8, INK)
    m.ball((1, 23, 0), (6.8, 4, 6.8), STEEL, 12, 6)
    # The grille wraps around both sides. The uprights tie the two bands.
    for i in range(12):
        a = tau*i/12
        x, z = 1+6.65*cos(a), 6.65*sin(a)
        m.rod((x, 12, z), (x, 23, z), .66, SILVER, 5)
    column(1, 22.7, 24.2, 7.4, SILVER, 6.6)
    column(1, -2, 1.5, 9, INK)
    column(1, -.8, .6, 9.2, STEEL)
    m.rod((1, 5.5, 6), (1, 5.5, 7.7), 1.9, INK)
    m.rod((1, 5.5, 7.7), (1, 5.5, 8), 1.3, 0xFF594D)
