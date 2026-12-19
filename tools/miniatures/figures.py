"""The museum exhibits, two public monuments and the 400-year-old bonsai."""

from math import cos, sin, tau, hypot


def _cross(a, b):
    x, y, z = a
    i, j, k = b
    return (y*k-z*j, z*i-x*k, x*j-y*i)


def _unit(v):
    length = hypot(*v)
    return tuple(q/length for q in v)


def _carve(m, sections, color, sides=6, ref=(0, 0, 1), streak=None):
    """Join sections (x,y,z,radius) with a continuous taper around each bend."""
    rings = []
    for i, (x, y, z, r) in enumerate(sections):
        a, b = sections[max(0, i-1)], sections[min(len(sections)-1, i+1)]
        axis = _unit([b[j]-a[j] for j in range(3)])
        u = _unit(_cross(axis, ref))
        v = _cross(axis, u)
        rings.append([tuple(c + r*(u[j]*cos(tau*k/sides) + v[j]*sin(tau*k/sides))
                            for j, c in enumerate((x, y, z))) for k in range(sides)])
    m.face(rings[0][::-1], color)
    for a, b in zip(rings, rings[1:]):
        for i in range(sides):
            m.face([a[i-1], a[i], b[i], b[i-1]], streak if i == sides-1 and streak else color)
    m.face(rings[-1], color)


def _plinth(m, width, depth, trim, stone=0x48526E):
    """Stepped stone base with a recessed plaque. Top at y = -12."""
    for y, w, h, shade in [
        (-26, 6, 3.5, 0x25283F), (-24, 4.5, 1.6, stone), (-22.8, 2, 1, 0x273252),
        (-19.2, 0, 6.5, stone), (-15.4, 3, 1.5, 0x25283F),
        (-14.2, 5, 1.4, trim), (-12.9, 4, 1.8, stone)
    ]:
        m.box((0, y, 0), (width+w, h, depth+w), shade, min(h*.33, .65))
    m.box((0, -19.4, depth/2), (13, 5.5, .9), 0x191D32, .42)
    m.box((0, -19.4, depth/2+.45), (11.6, 4.3, .65), trim, .25)
    for y, w in [(-18.7, 8), (-20, 5)]:
        m.box((0, y, depth/2+.78), (w, .55, .14), 0x663638)


def dinosaur(m):
    """Tyrannosaurus on two steel supports. The skull has open fenestrae."""
    ivory, ochre, sand, white = 0xFFF1C9, 0xBB6A37, 0xF6BF68, 0xFFFFF4
    m.box((4, -23, 0), (40, 8, 22), 0x343954, 1.3)
    m.box((4, -19.5, 0), (41, 1.7, 23), 0xE88348, .42)
    m.box((4, -18.1, 0), (41, 1.8, 23), 0x515F79, .55)
    m.box((4, -23.6, 11), (16, 4.6, 1), 0x211F31, .35)
    m.box((4, -23.6, 11.5), (14, 3.5, .8), sand, .3)
    m.box((4, -23.6, 11.9), (9, .8, .2), ochre)
    for x, y in [(-7, 12), (10, 11)]:
        m.rod((x, -18, 0), (x, y, 0), .7, 0x262D48, 6)
        m.rod((x, -17.5, 0), (x, -16, 0), 1.9, 0x2E354E, 8)

    skull(m)
    spine = [(-14, 19, 1, 2.2), (-9, 13, 0, 2.1), (-2, 15, 0, 2.5),
             (6, 15, 0, 2.6), (13, 13, -1, 2), (21, 8, -2, 1.6),
             (28, 6, -2, 1.3), (33, 9, -1, 1), (36, 16, 1, .25)]
    _carve(m, spine, sand, streak=ivory)
    for a, b in zip(spine, spine[1:]):
        for t in (.22, .74):
            x, y, z, r = (p+(q-p)*t for p, q in zip(a, b))
            m.rod((x, y-r*1.15, z), (x+.5, y+r*1.9, z), r*.83, ivory, 5, r2=r*.45)

    for side in (-1, 1):
        def bone(points, color, sides=6):
            _carve(m, [(x, y, side*z, r) for x, y, z, r in points], color, sides, streak=sand)
        # Barrel-shaped rib cage, narrowest at the shoulder and hip.
        for i, x in enumerate((-7, -4, -1, 2, 5, 8)):
            h = 15 - abs(i-2.5)*.55
            length = 14 - abs(i-2.2)*1.45
            arc = 8 - abs(i-2.5)
            bone([(x, h, 1, 1.15), (x+1, h-1.7, arc*.8, 1), (x+1.5, h-5, arc, .86),
                  (x+1.5, h-length+2, arc*.82, .74), (x+1, h-length, 2, .32)], ivory, 5)
        bone([(-6, 11, 5, 1.4), (-10, 6, 6, 1), (-9, 3, 7, 1.2), (-13, 1, 7, .8)], sand)
        for k in (-1, 1):
            bone([(-13, 1, 7, .65), (-15, 0, 7+k, .55), (-16, -2, 7+k, .08)], ivory, 4)
        # One leg is striding, the other folded back.
        knee, ankle, sole = (8, 17, 16) if side == 1 else (-1, 4, -3)
        bone([(13, 12, 2, 2.4), (10, 10, 6, 3.3), (knee, 0, 7, 1.65)], sand, 7)
        m.ball((knee, 0, side*7), (2, 2.2, 2.1), ivory, 7, 4)
        bone([(knee, 0, 7, 1.6), (ankle, -10, 7, 1.1), (sole, -16, 7, 1.4)], ivory)
        for dz in (-2.4, 0, 2.4):
            bone([(sole, -16, 7, 1.2), (sole-3, -15.7, 7+dz, .98),
                  (sole-(6 if dz else 8), -17, 7+dz, .12)], ivory, 5)


def mammoth(m):
    """A cutaway ice cube. Broken front edges leave the tusks free of the ice."""
    blue, cyan, sky, frost = 0x348DAC, 0x5DDDEA, 0x8DF4FF, 0xEBFFFF
    m.box((0, .4, -11), (49.6, 48, 8.5), cyan, 3)
    m.box((0, -21, 0), (50.5, 8, 31.5), blue, 2.5)
    m.box((0, -18.4, .1), (49, 4, 31), sky, 1.6)
    m.box((0, 22, 0), (50.5, 6, 31.5), cyan, 2.3)
    m.box((0, 21.7, 14.8), (45, 2.8, 2.1), frost, .9)
    for side in (-1, 1):
        x = side*22.7
        m.box((x, .1, 0), (4.6, 44, 29.5), cyan, 1.6)
        m.box((x, 2, 14.1), (3.8, 42, 2.8), sky, 1.15)
        m.box((x-side*.5, 15, 15.6), (1.6, 10, .7), frost, .25)
        m.poly([(24*side, -21), (23*side, -6), (19*side, -12), (13*side, -20)], 10, 15, cyan)
        m.poly([(24*side, 21), (15*side, 21), (21*side, 14)], 10, 15, sky)
        m.poly([(19*side, -21), (21*side, -13), (8*side, -21)], 14, 15.9, frost)
        # Polished facets on the two ice walls catch the light as the cube turns.
        plane = side*25.04
        for v, u in [(-17, -5), (-10, 1), (7, 6)]:
            face = [(plane, v, u+6), (plane, v+11, u-4), (plane, v+2, u+2)]
            m.face(face if side < 0 else face[::-1], sky)
    # Diagonal fracture through one back corner and glints across the sill.
    for a, b in [((3, 19), (10, 13)), ((10, 13), (7, 11)), ((7, 11), (16, 5))]:
        m.rod((*a, -6.45), (*b, -6.45), .54, sky, 4)
    m.poly([(-23, -20), (-5, -18.5), (5, -20)], 15, 15.7, frost)
    m.poly([(-16, 24), (5, 24), (-6, 22)], 13, 15.4, frost)

    # High shoulders, tapering hips, dark undercoat and a shaggy skirt.
    fur, dark, coat, teal = 0x354763, 0x22283F, 0x286378, 0x428B96
    m.ball((6, 1, 2), (13.3, 10.6, 8.8), fur, 12, 7)
    m.ball((2, 5, 2), (10.6, 9.5, 8.5), coat, 10, 6)
    m.ball((10, 3, 2), (8.8, 8.7, 8.4), coat, 9, 5)
    _carve(m, [(16, 4, 3, 1.4), (19, 1, 4, .9), (20, -6, 5, .72), (19, -9, 5, 1.2)], dark)
    for i, (x, z) in enumerate([(-6, -2), (9, -2), (1, 6), (14, 6)]):
        m.rod((x, -4, z), (x-1, -16.6, z+1), 3.6, dark if i < 2 else fur, 8, r2=2.9)
        if i >= 2:
            for dx in (-2.1, 0, 2.1):
                m.ball((x-1+dx, -16.1, z+3-.3*abs(dx)), (1.08, 1.3, 1.1), 0x72A9B2, 6, 3)
    for i, x in enumerate(range(-2, 16, 3)):
        lower = -9 if i%2 else -6
        z = 10.5 - .055*(x-5)**2
        m.rod((x, 1, z-1.5), (x+1.4, lower, z), 2.6, coat if i%2 else fur, 6, r2=.25)
    # Two ears, a domed forelock and amber eyes.
    m.ball((-9, 5, 4), (8.6, 9.2, 7.6), fur, 12, 6)
    m.ball((-10, 10, 4), (7.6, 6.2, 7.4), coat, 10, 5)
    for side in (-1, 1):
        z = 4+side*6.2
        m.ball((-3.3, 6, z), (5.2, 6.8, 2.1), dark, 8, 5, rot=(0, 0, -20))
        m.ball((-3.3, 6, z+side), (4.3, 5.7, 1.7), teal, 8, 4, rot=(0, 0, -20))
        m.ball((-13, 5, z), (1.8, 1.9, 1.3), dark, 8, 4)
        m.ball((-13.5, 5.5, z+side), (.8, .8, .65), 0xFFE181, 7, 4)
    for i in range(3):
        m.rod((-14+i*2.5, 12, 8), (-16+i*3, 8-i*.6, 11), 2.5, teal if i == 1 else coat, 6, r2=.25)
    # The trunk curls toward the body, the tusks sweep out and back up.
    _carve(m, [(-13, 3, 4, 4), (-15, -2, 4, 3.1), (-16, -10, 4, 2.6),
               (-13, -13, 5, 2.1), (-10, -13, 5, 1.7), (-8, -10, 5, 1.4)], fur, 9, streak=teal)
    for side in (-1, 1):
        _carve(m, [(-10, 1, 4+side*4, 2), (-12, -3, 4+side*6, 1.9),
                   (-15-side, -4, 4+side*7.7, 1.5), (-17.5-1.5*side, -2, 4+side*8, 1.1),
                   (-17.5-1.5*side, 2+side*1.6, 4+side*8, .14)], 0xFFF3C9, 8, streak=0xFFCC77)


def bonsai(m):
    """Cloud-pruned pads with shadowed undersides on an old, wind-bent trunk."""
    clay, glaze, gold = 0x482D59, 0x77538B, 0xFFBD58
    # Throw the pot in sections, with a rolled glazed lip and recessed soil.
    m.lathe([(-28, 13), (-26, 13), (-25.5, 16), (-20, 18), (-19.4, 18),
             (-19, 19.4), (-17.2, 19.4), (-16.6, 18), (-16.6, 16.7), (-18, 16.7)],
            [clay, glaze, 0x613769, gold, clay, glaze, 0xB48DB3, clay, glaze], 16)
    m.ball((0, -17.9, 0), (16.9, 3.1, 16.9), 0x236A5A, 16, 6)
    for angle in (1, 3, 5, 7, 9, 11, 13, 15):
        a = angle*tau/16
        m.ball((12*cos(a), -16.7, 12*sin(a)), (4, 1.9, 4), 0x45A55A, 6, 3)
    for x, z, r in [(-9, 5, 3.8), (-4, 8, 2.2), (8, -6, 3)]:
        m.ball((x, -14.7, z), (r, r*.75, r), 0x6F8288, 7, 4)

    wood, light, bark = 0x6C4047, 0xC48053, 0x472F45
    for x, z in [(-13, -3), (-7, 12), (12, 6), (5, -13), (-9, -9)]:
        _carve(m, [(4, -10, 0, 3), (x*.55, -14, z*.6, 2.6),
                   (x, -16.2, z, .72)], wood, streak=light)
    canopy(m)


def canopy(m):
    wood, light, bark = 0x6C4047, 0xC48053, 0x472F45
    _carve(m, [(0, -16, 0, 6.2), (6, -10, 1, 5.5), (4, -7, 1.8, 4),
               (-4, -3, 1, 4.3), (-6, 1, 0, 3.7), (-1, 7, -2, 3.4),
               (3, 10, -1, 2.8), (0, 15, 0, 2), (-2, 22, 0, 1.2)], wood, 9, streak=light)
    _carve(m, [(-4, -15, 4, 1.8), (3, -10, 6, 1.2), (1, -7, 5, .9),
               (-6, -3, 3, .4)], 0xA25C46, 5, streak=light)
    _carve(m, [(-6, -.5, 2, 1), (-3, 5, 2, 1.3), (1, 7, 0, .38)], bark, 5)
    for points in [
        [(-4, 3, -1, 2.5), (-11, 7, 1, 2), (-16, 4, 3, 1.4), (-21, 6, 4, 1)],
        [(1, 8, -2, 2.8), (9, 6, -1, 2), (14, 2, 3, 1.6), (20, 4, 5, 1)],
        [(3, 10, 0, 2), (11, 12, -4, 1.7), (15, 18, -2, 1)],
        [(1, 11, 0, 2), (-6, 14, -1, 1.7), (-13, 18, -3, 1)],
        [(-4, 4, -1, 2), (-7, 8, -8, 1.8), (-9, 11, -14, 1.3)],
    ]:
        _carve(m, points, wood, streak=light)

    def pad(x, y, z, w, shade):
        for dx, dy, dz, scale in [(-.41, 0, -.1, .64), (.42, .4, .1, .68),
                                  (0, 1.6, 0, .73), (-.15, -.7, .42, .56)]:
            r = w*scale
            # Flat pruned skirt and an asymmetric crown, lighter on top.
            cx, cy, cz = x+w*dx, y+dy, z+w*dz
            def ring(h, reach):
                return [(cx + r*reach*cos(i*tau/7+dx), cy+r*h,
                         cz - r*reach*.88*sin(i*tau/7+dx)) for i in range(7)]
            base, middle, top = ring(-.45, .68), ring(-.14, 1), ring(.3, .73)
            m.face(base[::-1], 0x165B58)
            m.bridge(base, middle, 0x177065)
            m.bridge(middle, top, shade)
            for j in range(7):
                m.face([top[j-1], top[j], (cx+.14*r, cy+.57*r, cz)], shade)
        for dx, dy, dz in [(-.55, .25, .28), (-.17, .49, .21), (.43, .35, .23)]:
            m.ball((x+w*dx, y+w*dy, z+w*dz), (w*.27, w*.16, w*.27), 0x86D958, 6, 3)
    pad(-9, 10, -14, 9, 0x239867)
    pad(-21, 5, 4, 9.6, 0x39B761)
    pad(20, 4, 5, 10.7, 0x3CC56A)
    pad(-13, 17, -3, 10, 0x36AB59)
    pad(14, 18, -2, 9, 0x40BB59)
    pad(0, 23, 0, 12.7, 0x43C363)


def statue(m):
    """Bronze founding father. Pose, frock coat, wig and boots are cast in the round."""
    _plinth(m, 23, 15, 0xF69257)
    shadow, patina = 0x5B2940, 0x963C43
    copper, bronze, gold = 0xD65F3E, 0xEF844B, 0xFFCA68
    # Turned-out riding boots with rolled tops and a crease in each knee.
    for s in (-1, 1):
        z = -1.6*s
        m.box((6*s, -11.1, z+1), (4.4, 2.2, 7.7), copper, .85, rot=(0, 26*s, 0))
        _carve(m, [(5*s, -11, z, 1.45), (5*s, -6, z-1, 1.8),
                   (4*s, -3, z, 1.97)], patina, streak=copper)
        m.rod((4*s, -4, z), (4*s, -2.5, z), 2.26, bronze, 8)
        _carve(m, [(4*s, -2.5, z, 1.65), (4*s, -.5, z+.9, 2.1),
                   (2.6*s, 6, 0, 2.8)], copper, 7, streak=bronze)
        # Split coat tails fall either side of the knees.
        _carve(m, [(3*s, 10, -1, 3.3), (4.4*s, 3, -2.2, 3.6),
                   (6.2*s, -5, -3, 3)], patina, 7, streak=copper)
        _carve(m, [(4*s, 8, 1.4, 1.2), (6*s, 1, 1, 1.1),
                   (8*s, -5, -1.5, .85)], copper, 5, streak=gold)

    m.rod((0, 4, 0), (0, 11, 0), 5, shadow, 8, r2=4.5)
    m.rod((0, 9, 0), (0, 17, 0), 4.6, copper, 8, r2=6.5)
    m.ball((0, 17, -.5), (7.6, 3, 5), copper, 10, 4)
    m.poly([(-4.5, 18.1), (4.5, 18.1), (1.9, 7.4), (0, 5), (-1.9, 7.4)], 3, 5.4, patina)
    for s in (-1, 1):
        m.poly([(s*6, 17), (s*3.3, 20), (s*1.8, 9), (s*4.9, 15), (s*3.8, 16)], 4.2, 5.8, bronze)
        # Triangular negative space between sleeve and waist.
        _carve(m, [(5*s, 17, 0, 2.8), (8*s, 15.8, 0, 2.4), (11.8*s, 11, -.8, 1.85),
                   (8*s, 8, 1.8, 1.8)], copper, 7, streak=bronze)
        m.rod((9.6*s, 9.2, .7), (8*s, 8, 1.8), 2.25, bronze, 7, r2=2.5)
        m.ball((6.2*s, 7.7, 2.4), (2.1, 1.8, 2.2), 0xEE9158, 7, 4)
        m.ball((5.6*s, 8.3, 4), (1.35, .64, .63), gold, 6, 3)
    for y in (7.7, 10, 12.3):
        m.rod((0, y, 5.3), (0, y, 5.96), .65, gold, 6)
    # Knotted cravat, prominent chin, sculpted hair and ribbon.
    m.rod((0, 17.2, 0), (0, 22, .65), 3.35, patina, 9, r2=2.6)
    m.poly([(-2.5, 17.1), (2.5, 17.1), (0, 13)], 4, 6, 0xFFA857)
    m.ball((0, 18, 3.65), (3, 1.8, 2.5), gold, 8, 4)
    m.ball((0, 24, -.7), (5.4, 6, 4.8), patina, 10, 6)
    m.box((0, 23.8, 1.9), (7.9, 8.8, 7.2), bronze, 1.9, rot=(-6, 0, 0))
    m.ball((0, 27.8, 1), (5.9, 3.1, 5.4), copper, 10, 5, rot=(0, 0, 12))
    for s in (-1, 1):
        for y in (23.5, 26.2):
            m.ball((4.5*s, y, .55), (1.8, 1.8, 3.1), copper, 7, 4)
        m.box((1.9*s, 25.1, 5.8), (3.55, .85, .82), copper, .22, rot=(0, 0, s*8))
        m.box((1.8*s, 24.1, 5.8), (1.6, 1.1, .51), shadow)
    m.box((0, 22.9, 5.65), (1.6, 2.4, 1.8), bronze, .42)
    m.box((0, 21, 5.4), (2.8, .49, .35), patina)
    m.ball((0, 20, -4), (2.9, 2.4, 2), shadow, 8, 4)
    m.ball((0, 16, -5.4), (2.6, 3.8, 2.1), patina, 8, 4)


def seagod(m):
    """Verdigris colossus astride a wave, holding the fork in his right fist."""
    slate, teal, mint = 0x203951, 0x247579, 0x78C5BE
    steel, silver, gold = 0x547F99, 0xB4E1DE, 0xFFD26B
    _plinth(m, 24, 17, gold, 0x36677C)
    for s in (-1, 1):
        m.box((s*9, -19.2, 8.5), (3.1, 6.2, 2), teal, .6)
        m.box((s*9, -19.2, 9.6), (1.2, 6, .6), gold)
    # Curling surf and two whitecaps between and behind the legs.
    for x, z, k in [(8, -4, 1), (3, -3, .67)]:
        _carve(m, [(x+3, -12, z, 5*k), (x, -6, z, 4*k), (x-2, 0, z, 3*k),
                   (x+2, 5, z, 2*k), (x+6, 4, z, 1.5*k), (x+6, 1, z, .2)],
               teal, 7, streak=mint)
        m.ball((x+4, 5, z), (2.7*k, 1.7*k, 2.2*k), silver, 7, 4)

    for s in (-1, 1):
        z = -s*2
        knee = 7 if s<0 else 5
        _carve(m, [(8*s, -11, z, 1.6), (7*s, -6, z-.5, 2.5), (knee*s, -2, z+2, 1.9),
                   (s*3, 6, 0, 3.7)], steel, 8, streak=mint)
        m.ball((8*s, -11, z+1.7), (2.5, 1.5, 4), mint, 7, 4, rot=(0, 23*s, 0))
        m.rod((7.8*s, -10, z), (7.6*s, -8.8, z-.2), 2.2, gold, 8)
        m.ball((knee*s, -2, z+3), (2.1, 2.5, 1.7), mint, 7, 4)
    # Draped, fluted wrap crossing the thighs. Gilt girdle and clasp.
    m.rod((0, 2, 0), (0, 8, 0), 6.9, teal, 10, r2=5)
    for i in range(11):
        a = tau*i/11
        m.rod((4.7*cos(a), 7, 4.7*sin(a)), (7.6*cos(a+.2), 1.2+1.8*cos(a), 6.6*sin(a+.2)),
              1.1, steel if i%2 else 0x3A9699, 5, r2=1.8)
    m.rod((0, 6.8, 0), (0, 8.4, 0), 5.7, gold, 10)
    m.box((0, 7.6, 5.9), (3, 3, 1.2), 0xD98638, .3, rot=(0, 0, 45))
    m.box((0, 7.6, 6.5), (1.6, 1.6, .6), mint, rot=(0, 0, 45))

    m.rod((0, 7.6, 0), (0, 17, 0), 4.7, steel, 10, r2=6.7)
    m.ball((0, 17, -.3), (8.6, 3.5, 5.3), teal, 10, 5)
    for s in (-1, 1):
        m.ball((3.5*s, 15.2, 3), (3.9, 2.6, 3.3), mint, 8, 4)
        for y in (9.6, 12):
            m.ball((1.7*s, y, 4.4), (1.8, 1.6, 1.6), 0x68ABB2, 7, 3)
        m.ball((s*8, 16.8, 0), (3.3, 3.5, 3.7), mint, 8, 4)

    # Gilded trident, tilted away from the body. Each tine has its own barb.
    _carve(m, [(-8, 16.7, 0, 2.9), (-10.7, 14.7, .4, 2.45), (-13, 10, 1.5, 2),
               (-16, 12, 3, 2.3), (-18, 14, 4, 1.6)], steel, 7, streak=mint)
    m.rod((-16.3, 12.2, 3), (-17.5, 13.4, 3.8), 2.5, gold, 8)
    m.ball((-18.7, 14.7, 4), (2.6, 2.9, 2.6), mint, 8, 5)
    m.rod((-13, -11.8, 4), (-20.5, 23, 4), 1, gold, 8)
    m.rod((-13, -12, 4), (-13.5, -9.5, 4), 1.4, teal, 8)
    m.rod((-19.9, 20.3, 4), (-20.5, 23, 4), 1.75, 0xE99338, 8)
    _carve(m, [(-26.7, 26.6, 4, 1.1), (-25.5, 24, 4, 1.2), (-20.5, 22.7, 4, 1.5),
               (-16.4, 25, 4, 1.2), (-16, 28.6, 4, 1.1)], gold)
    m.rod((-20.5, 22, 4), (-22, 30, 4), 1.2, gold, 7)
    for x, y in [(-26.7, 26.4), (-22, 29.4), (-16, 28.4)]:
        m.rod((x, y, 4), (x-.9, y+4.9, 4), 2.1, gold, 5, r2=.08)

    # Other hand rests low against the hip.
    _carve(m, [(8, 16.5, 0, 2.8), (11.8, 10.5, -.5, 2.25), (11.8, 8, 2, 2.1),
               (9.5, 6, 4, 1.6)], steel, 7, streak=mint)
    m.rod((11.3, 7.5, 2.5), (10, 6, 4), 2.4, gold, 7)
    m.ball((9, 5.6, 4), (2.4, 2.1, 2.5), mint, 8, 4)

    # Brushed-back crest, salt-white curling beard and a ray crown.
    m.ball((0, 22.6, -1.7), (6.9, 7.3, 5.9), teal, 10, 6)
    m.box((0, 23.1, 1.8), (9.9, 10, 8.4), mint, 2.65)
    for s in (-1, 1):
        m.box((s*2.4, 23.9, 6.1), (2.25, 1, .6), slate, rot=(0, 0, s*9))
        m.box((s*2.5, 24.8, 6.28), (4.9, 1.25, 1.2), silver, .32, rot=(0, 0, s*14))
        _carve(m, [(s*4.2, 23.8, 3.2, 1.9), (s*4.4, 20, 4.2, 2),
                   (s*2.8, 17, 5.5, 1.75), (s*3.6, 15.4, 6, .17)], steel, 7, streak=silver)
        m.ball((s*5.4, 24, .4), (2.25, 3.4, 3), 0x439596, 8, 4)
        m.ball((s*2.3, 20.7, 6.2), (2.7, 1.2, 1.4), silver, 7, 4, rot=(0, 0, -21*s))
    m.box((0, 22.6, 6.4), (1.9, 2.9, 2.6), mint, .6)
    _carve(m, [(0, 20, 5.6, 3.3), (0, 17.5, 6, 2.5), (0, 14, 7.2, .45)], silver, 8)
    m.rod((0, 26, 0), (0, 27.8, 0), 6.5, gold, 12)
    for i in range(7):
        a = i*tau/7
        m.rod((5.1*sin(a), 27, 5.1*cos(a)), (7.1*sin(a), 30.6+cos(a), 7.1*cos(a)), 1.95, gold, 5, r2=.1)



def skull(m):
    ivory, ochre, sand, white = 0xFFF1C9, 0xBB6A37, 0xF6BF68, 0xFFFFF4
    # The nose and orbit run all the way through the skull.
    for x, y, rx, ry, thick in [(-30, 15, 3.8, 4, 3.4), (-18.5, 20, 6.5, 6.8, 4.8)]:
        def rim(scale, z):
            return [(x+rx*scale*cos(i*tau/8), y+ry*scale*sin(i*tau/8), z) for i in range(8)]
        outer, inner = rim(1, 2+thick), rim(.49, 2+thick)
        rear, inset = rim(1, 2-thick), rim(.49, 2-thick)
        for i in range(8):
            m.face([outer[i-1], outer[i], inner[i], inner[i-1]], ivory if i < 5 else sand)
            m.face([outer[i], outer[i-1], rear[i-1], rear[i]], sand if i < 5 else ochre)
            m.face([inner[i-1], inner[i], inset[i], inset[i-1]], ochre)
            m.face([rear[i], rear[i-1], inset[i-1], inset[i]], ivory)
    m.poly([(-32, 18), (-21, 26), (-21, 23), (-28, 16.5)], -1.6, 5.6, ivory)
    m.poly([(-33, 13), (-20, 16.5), (-16, 14), (-31, 10.8)], -1.6, 5.6, sand)
    m.rod((-28, 14, 2), (-26, 21, 2), 1.3, white, 6)
    m.ball((-14, 16, 2), (3.7, 3.3, 4), ivory, 8, 4)
    for side in (-1, 1):
        z = 2 + side * 2.6
        _carve(m, [(-14, 16, z, 2.2), (-19, 9, z, 1.6), (-27, 3, z, 1.3),
                   (-30, 3, z, 1.5)], ivory, streak=sand)
        for i in range(6):
            x = -32+i*2
            y = 11.8+.24*(x+32)
            m.rod((x, y, z), (x+.4, y-2.4+i*.15, z), .92, white, 4, r2=.09)
        for i in range(4):
            x, y = -29+i*2.2, 3+i*1.3
            m.rod((x, y, z), (x-.5, y+2.5, z), .9, sand, 4, r2=.08)
    m.rod((-29, 3, -.6), (-29, 3, 4.6), 1.4, sand, 6)
