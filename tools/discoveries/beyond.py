"""Rare Training Combos. Spacecraft, celestial bodies and cosmic machines.

Geometry is built in the game coordinate system. The player sees +Z first.
"""
from math import cos, sin, tau, pi, atan2, degrees
from itertools import product
from mathutils import Vector
from mesh import Model, circle
from showtime import disc, puck, bulb, star

BOTH = (-1, 1)
INK, DARK, STEEL, SILVER, WHITE = 0x151124, 0x2C3454, 0x606C8D, 0xB8C7E1, 0xF5FCFF
COPPER, AMBER, GOLD, LEMON = 0x984623, 0xDB7517, 0xFFBF25, 0xFFF396
WINE, RED, ORANGE, CORAL = 0x9B1937, 0xF9274E, 0xFF6727, 0xFF85AE
NAVY, BLUE, AZURE, CYAN, ICE = 0x172F72, 0x2462CA, 0x2FB9FF, 0x20F2F6, 0xB6FFFA
TEAL, MINT, LIME = 0x087D92, 0x4DFDA6, 0xBAFF52
VIOLET, PURPLE, LILAC, PINK = 0x371276, 0x7733DA, 0xBC8BFF, 0xFF42B1


def sphere(m, center, r, color, n=16, bands=10):
    m.ball(center, (r, r, r), color, n, bands)


def qubit(m, ink):
    # Hanging cryostat. Copper wiring spans the successive cold plates.
    m.lathe([(-25, 0), (-21, 3), (-19, 2), (-17, 6), (-12, 3), (10, 5),
             (14, 9), (18, 5), (19, 5), (21, 3), (23, 3), (26, 0)],
            [GOLD, COPPER, AMBER, LEMON, AMBER, GOLD, AMBER, COPPER, GOLD, LEMON, GOLD])
    for i, (y, radius) in enumerate(((13, 17), (5, 11), (-3, 9), (-10, 7), (-16, 5))):
        puck(m, 0, y, 0, radius, 1.8, COPPER, 24)
        puck(m, 0, y+.74, 0, radius+.42, 1.17, GOLD, 24)
        if i == 4:
            break
        for x, z in circle(8):
            d = radius-.86
            h = 18 if i == 0 else 7
            a, b = (d*x, y-.65, d*z), (d*x, y-h, d*z)
            m.rod(a, b, .65, AMBER, 6)
            bulb(m, *b, 1.18, GOLD)
            if not i:
                bulb(m, d*x, y+2.5, d*z, 1.37, LEMON)
                m.rod((d*x, y-.95, d*z), (10*x, 6, 10*z), .46, COPPER, 6)


def saucer(m, ink):
    m.lathe([(-9, 8), (-7, 12), (-6.5, 17), (-3, 24), (-1, 25), (0, 25),
             (4, 17), (5, 14), (7, 13)], [CYAN, DARK, STEEL, DARK, LILAC, SILVER, WHITE, STEEL], 32)
    for x, z in circle(12):
        bulb(m, x*20, 2.7, z*20, 2, DARK)
        bulb(m, x*20.6, 3.1, z*20.6, 1.41, PINK)
        bulb(m, x*14, -6.5, z*14, 1, AZURE)
    # Open front canopy. The pilot can be seen behind the controls.
    for j in range(6):
        def rim(a):
            return [(13*cos(a)*cos(i*pi/16), 6+13*sin(a), -13*cos(a)*sin(i*pi/16))
                    for i in range(17)]
        low, high = rim(j*.245), rim((j+1)*.245)
        for i in range(16):
            pts = [low[i], low[i+1], high[i+1], high[i]]
            m.face(pts, CYAN if i in (2, 3) else TEAL)
            m.face(list(reversed(pts)), 0x53DBF8)
    m.ring((0, 6, 0), 13.5, 12, 1.5, ICE, 32)
    m.ball((0, 11, 2), (6, 5.5, 5), MINT, 14, 8)
    m.box((0, 6, 9), (11, 3, 3), DARK, .8)
    for s in BOTH:
        m.ball((s*2.6, 12, 6), (1.6, 2.1, .97), INK, 10, 6, (0, 0, -28*s))
        bulb(m, s*2.7, 12.7, 6.84, .5, ICE)
        bulb(m, s*4, 7.65, 8.52, 1.4, MINT)
    m.rod((0, 16, 0), (0, 18.78, 0), 2.12, TEAL, 12, 1.4)


def probe(m, ink):
    craft = Model()
    craft.box((0, 0, 0), (20, 16, 18), AMBER, 1)
    for s in BOTH:
        disc(craft, 0, 0, s*9, 7, 2, COPPER)
        disc(craft, 0, 0, s*10, 5.6, 1.7, GOLD)
        disc(craft, 0, 0, s*11, 3.8, 1, INK)
        disc(craft, 0, 0, s*11.5, 2.4, .8, VIOLET)
        craft.rod((s*9, 0, 0), (s*15, 0, 0), 1.5, STEEL)
        panel = Model()
        panel.box((0, 0, 0), (17, 1.2, 13), SILVER, .38)
        for i in range(4):
            for j in range(3):
                panel.box(((i-1.5)*4.1, 0, (j-1)*4.12), (3.68, 1.42, 3.78), (BLUE, NAVY, AZURE)[j])
        craft.add(panel, (22*s, 0, 0), (32, 0, 0))
    dish = Model()
    dish.lathe([(-3, 1.6), (0, 1.6), (1, 4), (4, 7.5), (5, 7.5), (3, 4), (2.2, 0)],
               [DARK, STEEL, SILVER, WHITE, LILAC, WHITE], 18)
    dish.rod((0, 1.7, 0), (0, 7, 0), .65, DARK)
    bulb(dish, 0, 7.3, 0, 1.2, GOLD)
    craft.add(dish, (0, 10, 0), (46, -18, 0))
    m.add(craft, rot=(8, 0, -14))


def astronaut(m, ink):
    # Tethered suit. The pack and both boots are modeled all the way around.
    m.box((0, -4, -8.7), (20, 20, 8), ORANGE, 1.9)
    m.box((0, -4, -12.2), (13, 16, 3), STEEL, 1.3)
    m.box((0, -6, 0), (18, 17, 14), WHITE, 3)
    m.box((0, -11, 0), (19, 4, 14.6), DARK, 1)
    m.box((0, -5, 7.1), (12, 8, 2.8), ORANGE, .8)
    for i, c in enumerate((CYAN, LEMON, RED)):
        m.box(((i-1)*3, -4, 8.6), (2.2, 2, .64), c)
    puck(m, 0, 2, 0, 10.3, 3.2, STEEL)
    sphere(m, (0, 12, 0), 13, WHITE, 20, 12)
    for z, r, c in ((5, 11.7, DARK), (6.4, 10.55, COPPER), (7, 10, GOLD)):
        m.ball((0, 12, z), (r, .89*r, 7.5), c, 18, 10)
    m.ball((-3.3, 16.5, 12.72), (3.4, 1.6, .78), WHITE, 10, 6, (0, 0, 21))
    bulb(m, 1.6, 17.7, 12.58, .99, LEMON)
    for s in BOTH:
        m.rod((s*11, 12, 0), (s*14, 12, 0), 4.4, STEEL)
        m.rod((s*13, 12, 0), (s*14.4, 12, 0), 3.2, ORANGE)
        arm = Model()
        arm.lathe([(-14, 3), (-12, 4), (-10, 3.2), (-8, 3.65), (-6, 3.7), (-4, 3.4),
                   (-2, 4), (0, 4), (2, 3)], [WHITE, DARK, ORANGE, WHITE, SILVER, WHITE, ORANGE, WHITE], 12)
        m.add(arm, (s*11, -2, 0), (-30, 0, 54*s))
        leg = Model()
        leg.box((0, -4, 0), (8, 10, 9), WHITE, 1.7)
        leg.box((0, -6, 0), (8.3, 2, 9.2), ORANGE, .45)
        leg.box((0, -10, 2), (9, 6, 13), WHITE, 1.38)
        leg.box((0, -12.8, 2), (9, 2.2, 13), DARK, .6)
        m.add(leg, (s*4.8, -12, 0), (-13-21*s, -12*s, s*10))


def shuttle(m, ink):
    ship = Model()
    ship.lathe([(-21, 6), (-17, 7.5), (13, 6), (21, 4), (25, 2), (27, 0)],
               [DARK, WHITE, WHITE, SILVER, INK], 16)
    for s in BOTH:
        ship.poly([(5*s, 8), (19*s, -15), (19*s, -21), (4*s, -18)], -4, -1, WHITE)
        ship.poly([(6*s, 7), (20*s, -15), (20*s, -21), (18*s, -19), (18*s, -15)], -4.2, -.93, DARK)
        ship.box((12*s, -15.5, -.84), (6, 2, .52), RED)
        ship.box((2.57*s, 15, 5.34), (4.6, 3.1, 1.18), NAVY, .34, (-10, 20*s, -8*s))
        ship.box((s*7, -11, -1), (4.3, 16, 6), SILVER, 1.8)
    for x, z in ((-4, 1), (4, 1), (0, -4.9)):
        ship.rod((x, -21, z), (x, -25, z), 2.3, STEEL, 12, 3.5)
        puck(ship, x, -25, z, 2.5, .55, ORANGE)
    ship.box((0, -14, -9), (2, 11, 16), WHITE, .68, (-28, 0, 0))
    ship.box((0, -4, 6.7), (1.1, 21, .48), SILVER)
    m.add(ship, rot=(0, 0, -24))


def prism(m, ink):
    # Wrap six bevelled bands around a solid triangular piece of glass.
    triangle = [(-23, -17), (23, -17), (0, 22)]
    m.poly(triangle, -12, 12, NAVY)
    colors = RED, ORANGE, GOLD, MINT, AZURE, PURPLE
    for s in BOTH:
        for i, color in enumerate(colors):
            dx = 46/6
            u, v = -23 + i*dx, -23 + (i+1)*dx
            def top(x):
                return 22 - abs(x)*39/23
            pts = [(u, -17), (v, -17)]
            if top(v) > -16.99:
                pts.append((v, top(v)))
            if top(u) > -16.99:
                pts.append((u, top(u)))
            m.poly(pts, 12.13*s-.2, 12.13*s+.2, color)
        m.path([(x,y,s*12.5) for x,y in triangle + [triangle[0]]], 1.3, ICE)
        m.path([(x,y,s*12.83) for x,y in [(-15,-13),(5,9)]], .77, WHITE)
        m.path([(x,y,s*12.83) for x,y in [(-9,-13),(7,5)]], .44, LILAC)
    for x, y in triangle:
        m.rod((x,y,-12.6), (x,y,12.6), 1.5, SILVER)
    for s in BOTH:
        for j, shade in enumerate((AZURE, CYAN, WHITE, LILAC, PURPLE)):
            m.rod((s*23,-17,-10+5*j), (0,22,-10+5*j), .62, shade, 6)


def lightning(m, points, radius, color):
    for a,b in zip(points,points[1:]):
        m.rod(a,b,radius,color,6)
    for point in points[1:-1]:
        m.ball(point, (radius,)*3, color, 6, 3)


def plasmaball(m, ink):
    m.lathe([(-27, 13), (-25, 16), (-22, 16), (-21, 13), (-20, 13), (-18, 10), (-13, 8)],
            [VIOLET, PURPLE, PINK, VIOLET, LILAC, DARK])
    # The far glass is coloured on its inside so bolts are visible from every angle.
    shell = Model()
    sphere(shell, (0, 1, 0), 19.6, PURPLE, 24, 14)
    for face in reversed(shell.faces):
        m.face([shell.points[i] for i in reversed(face)], 0x661496)
    m.rod((0,-16,0), (0,1,0), 2.4, VIOLET)
    sphere(m, (0,1,0), 5.2, PINK)
    for j, (x,z) in enumerate(circle(9)):
        a = sin(j*4.2)*1.27
        ray = Vector((x*cos(a), sin(a), z*cos(a)))
        side = Vector((-z,0,x))
        points = [ray*d + side*q + Vector((0,1,0)) for d,q in
                  [(4,0),(7,1.4),(10,-1.9),(13,.57),(15.8,-1.4),(19.35,0)]]
        lightning(m, points, .87, WHITE if j%2 else CORAL)
        lightning(m, [points[2], points[3]-side*5, points[4]-side*6], .46, LILAC)
        bulb(m, *points[-1], 1.6, PINK)
    for i in range(3):
        arc = Model()
        arc.ring((0,1,0), 19.83, 19.17, .69, LILAC, 36)
        m.add(arc, rot=(0, 60*i, 0))


def crawler(m, ink):
    tank = Model()
    tank.box((-7,-9,0), (36,7,18), DARK, 2)
    tank.box((-7,1,0), (33,19,20), AMBER, 4)
    for i in range(3):
        tank.box((-18+i*11,3,0), (9.6,17,21), GOLD, 3)
    for s in BOTH:
        z = s*11
        tank.box((-7,-11,z), (40,12,7.3), INK, 3)
        for i in range(6):
            x = -22+i*6
            disc(tank,x,-11,s*14.75,2.68,1.3,AMBER,10)
            disc(tank,x,-11,s*15.5,1.58,1.0,GOLD,10)
        for i in range(11):
            tank.box((-24.45+i*3.5,-16.38,z),(1.94,1.9,8),STEEL)
        tank.box((-17,3,s*10.56),(9,5,1.25),DARK,.54)
        tank.box((-17,3.45,s*11.27),(7.6,2.6,.34),ICE)
    tank.rod((9,2,0),(34,2,0),11,STEEL,18,0)
    for j in range(4):
        x = 10+5.6*j
        radius = 12.5-2.83*j
        tank.rod((x,2,0),(x+4.7,2,0),radius,SILVER,18,radius-3.5)
    m.add(tank,rot=(0,-24,8))


def stasis(m, ink):
    pod = Model()
    pod.lathe([(-24,11),(-23,14),(-19,14),(-17,12),(-15,11),(12,11),(17,10),(21,6),(23,0)],
              [DARK,SILVER,STEEL,WHITE,SILVER,ICE,WHITE,ICE])
    for s in BOTH:
        pod.box((s*11,0,0),(4,31,9),WHITE,1.9)
        for y in (-11,0,11):
            pod.box((s*12,y,2),(2,2,6),CYAN,.75)
    for z, w, h, c in ((5,11.73,19.7,WHITE),(6,10.2,18.45,NAVY),(7,9.45,17.36,ICE)):
        pod.ball((0,1,z),(w,h,6),c,20,14)
    pod.ball((0,7.5,13),(4,5.2,2.53),TEAL,14,9)
    pod.ball((0,-2,13),(4.89,7.2,2.41),BLUE,14,8)
    for s in BOTH:
        pod.rod((s*3,-3,13),(s*2,-12,11.74),2.3,TEAL,8,1.58)
        pod.rod((s*4,2,13),(s*6,-5,12.3),1.64,TEAL,8,1.24)
    for j in range(7):
        pod.box(((j-3)*2.1,-20,13.92), (1.1,2.2,.9), DARK)
    m.add(pod,rot=(0,8,0))


def gauntlet(m, ink):
    glove = Model()
    glove.lathe([(-24,11),(-22,13),(-13,13),(-12,12),(-9,10),(-6,10)],
                [STEEL,DARK,SILVER,STEEL,INK],16)
    glove.box((0,1,0),(28,24,17),STEEL,4)
    for i in range(4):
        x = 6.94*(i-1.5)
        h = 6 + (i in (1,2))*2
        for j in range(2):
            y = 11+h*j
            glove.box((x,y,1+4*j),(6.62,h,12.6),DARK,1.42,(j*34,0,0))
            glove.box((x,y+.4,7.15+4*j),(5,h-2,2),SILVER,.75,(j*34,0,0))
        glove.box((x,-16.4,11),(5.52,7,3),STEEL,.86)
    glove.box((14,-.55,4),(9,16,10),INK,2.1,(16,0,-26))
    glove.box((16,7,8),(8.8,11,10),STEEL,2,(20,10,21))
    for z,r,c in ((8.1,12.4,INK),(10,11.3,SILVER),(11.5,10,DARK),(13,8,CYAN),(14.2,6.3,TEAL),(15,4.8,ICE)):
        disc(glove,0,1,z,r,2,c,16)
    m.add(glove,rot=(0,0,-12))


def ringstation(m, ink):
    wheel = Model()
    for r, width, d, color in [(24, 5, 4, DARK), (23.35, 3.6, 4.6, WHITE), (18.8, .9, 2.2, BLUE),
                                (8, 2, 5.3, SILVER)]:
        wheel.ring((0,0,0),r,r-width,d,color,48)
    for i in range(24):
        part = Model()
        if not i % 6:
            part.box((0,13,0),(3.5,15,2.8),STEEL,.41)
            part.box((0,14,0),(1.38,11,3),SILVER)
        part.box((0,21,0),(1.14,3.67,4.75),STEEL)
        part.box((2.42,21.31,0),(2.84,1.34,4.96),AZURE if i%3 else RED)
        if not i % 3:
            part.box((0,22,0),(3,5,6),SILVER,.43)
            part.box((0,24.4,0),(2,2,4),NAVY)
        wheel.add(part, rot=(0,0,i*15))
    for s in BOTH:
        disc(wheel,0,0,s*3,6,4,WINE)
        disc(wheel,0,0,s*5,5,1.5,RED)
        disc(wheel,0,0,s*6,3,1.2,CORAL)
    m.add(wheel,rot=(2,10,34))


def elevator(m, ink):
    for i in range(3):
        r = 23-5*i
        m.box((0,-27+i*1.8,0),(r,2.6,r),[DARK,SILVER,STEEL][i],.6)
    for x,z in circle(4):
        m.rod((9*x,-23,9*z), (0,-12,0),1.6,SILVER,8,1.25)
        bulb(m, 8*x,-23,8*z,1.52,ORANGE)
    m.lathe([(-23,9),(-20,7),(-17,4),(-13,2),(12.5,1.7),(15,5),(20,4),
             (21,3),(22,2),(28,1)], [NAVY,WHITE,SILVER,DARK,SILVER,WHITE,NAVY,SILVER,STEEL], 12)
    for y in (-21,-18,16,19):
        puck(m,0,y,0,6 if y<0 else 5,.85,BLUE)
    for s in BOTH:
        m.rod((s*3,-18,0),(s*3,17,0),.41,SILVER,6)
    m.box((0,1,2.4),(6.8,10,5.2),ORANGE,1.23)
    m.box((0,2.2,4.64),(5,4,1.45),NAVY,.32)
    m.box((0,3.2,5.38),(4.5,1.7,.36),ICE)
    bulb(m,0,28,0,1.41,RED)


def lunar(m, ink):
    sphere(m,(0,0,0),18,0xB3AFC1,24,16)
    for i in range(19):
        # Distributed crater rims around a sphere, radial to local gravity.
        angle = i*137.507
        tilt = degrees(atan2(i-9, 7))
        r = 2.33 + .87*(i%4)
        rim = Model()
        rim.lathe([(17.1,r),(18.61,r*.9),(19,r*.67),(18.08,r*.49)],
                  [0x978CA5,SILVER,STEEL],12)
        puck(rim,0,18,0,r*.51,.27,0x756A84,12)
        m.add(rim,rot=(90-tilt,angle,0))
    m.rod((-3,16,0),(-3,36,0),.64,GOLD,8)
    bulb(m,-3,36,0,1.2,LEMON)
    flag = Model()
    flag.poly([(-3,35),(4,35),(10,33),(15,34),(15,25),(10,24),(4,26),(-3,26)],-.66,.66,RED)
    star(flag,2,30.6,1.8,2.9,LEMON)
    m.add(flag)


def comet(m, ink):
    rock = Model()
    sphere(rock,(-10,-7,0),12,CYAN,10,6)
    for j in range(8):
        facet = Model()
        facet.poly([(-5,0),(1,7),(5,-1),(-2,-4)],10.61,11.41,ICE if j%2 else TEAL)
        rock.add(facet,(-10,-7,0),(6,j*45,-24))
    for j in range(9):
        tail = Model()
        length = (21, 24, 31, 19)[j%4]
        tail.rod((0,7,0),(length,4,0),4.3,ORANGE,7,0)
        tail.rod((-1,8,0),(length*.76,6,0),3.7,GOLD,7,0)
        tail.rod((1,9,0),(length*.45,8,0),2.8,LEMON,6,0)
        rock.add(tail,(-5,-7,0),(40*j,0,0))
    rock.rod((-3,-7,0),(35,-7,0),9,GOLD,9,0)
    m.add(rock,rot=(0,0,43))


def stellar_flare(m, angle, palette):
    # The leading face is a faceted sun. A tapered plume winds into the other star.
    tail = Model()
    a,b,c = palette
    for i in range(23):
        def sample(t):
            h = t*3.8
            d = 13 + t*10
            return (d*cos(h), d*sin(h), 2*sin(2*h))
        p,q = sample(i/23),sample((i+1)/23)
        radius = 7.6*(1-i/23)
        tail.rod(p,q,radius,a,9,radius*.96)
        if not i%3:
            v = Vector(p)
            tail.rod(p,v+Vector((p[0],p[1],0)).normalized()*radius*1.5,radius*.6,b,6,0)
    sphere(tail,(13,0,0),10.2,b)
    for s in BOTH:
        tail.ball((13,0,s*6.7),(6.8,6.8,4),c,12,6)
    for i in range(9):
        h=i*tau/9
        tail.rod((13+8*cos(h),8*sin(h),0),(13+14*cos(h),14*sin(h),0),3.1,b,7,0)
    m.add(tail,rot=(0,0,angle))


def binary(m, ink):
    stellar_flare(m,22,(BLUE,AZURE,ICE))
    stellar_flare(m,202,(RED,ORANGE,LEMON))


def starfighter(m, ink):
    hull = Model()
    hull.poly([(-6,-16),(-4,11),(0,26),(4,11),(6,-16),(0,-20)],-3,3,WINE)
    hull.poly([(-4,-15),(0,25),(4,-15)],2.9,4.2,RED)
    hull.ball((0,3,4.44),(3.85,10,2.81),NAVY,12,8)
    hull.ball((-1,6,6.4),(1.15,4,.92),AZURE,10,6)
    for s in BOTH:
        wing = Model()
        wing.poly([(2,14),(22,-14),(21,-18),(6,-12),(3,-15)],-2,1,RED)
        wing.poly([(5,8),(22,-14),(21,-16),(8,-2)],.85,1.55,GOLD)
        wing.poly([(6,-4),(17,-14),(6,-10)],.87,1.39,WINE)
        wing.box((6,-10,0),(4,14,7),DARK,1.3)
        wing.rod((6,-15,0),(6,-19,0),1.8,STEEL,8,2.8)
        wing.rod((6,-18,0),(6,-27,0),2.26,CYAN,8,0)
        wing.rod((19,-16,0),(19,-21,0),1.8,ICE,8,0)
        if s<0:
            for p in wing.points:
                p.x = -p.x
            wing.faces = [face[::-1] for face in wing.faces]
        hull.add(wing,rot=(0,-s*9,0))
    m.add(hull,rot=(13,-9,34))


def dna(m, ink):
    m.lathe([(-29,10),(-28,12),(-25,12),(-23,10),(-23,7),(-20,3)],
            [DARK,STEEL,GOLD,NAVY,AMBER],16)
    for j in range(25):
        def strand(i):
            t = i*pi/8
            return Vector((8*cos(t), -20+i*1.8, 8*sin(t)))
        p = strand(j)
        m.rod(p,(-p.x,p.y,-p.z),.79,LEMON if not j%3 else GOLD,7)
        for s in BOTH:
            start = (s*p.x,p.y,s*p.z)
            color = CYAN if s<0 else PINK
            bulb(m,*start,1.66,color)
            if j<24:
                v = strand(j+1)
                m.rod(start,(v.x*s,v.y,v.z*s),1.55,color,8)


def tesseract(m, ink):
    cube = Model()
    for sign in product(BOTH,repeat=3):
        inner, outer = [tuple(s*r for s in sign) for r in (7,17)]
        cube.rod(inner, outer, .89, LILAC, 6)
        for p,c in [(inner,PINK),(outer,ICE)]:
            cube.box(p,(3.25,)*3,c,.43)
            for j in range(3):
                if p[j] > 0:
                    end = list(p)
                    end[j] *= -1
                    cube.rod(p,end,1.24,CYAN if p==outer else PURPLE,8)
    cube.box((0,0,0),(12.3,)*3,VIOLET,.8)
    for s in BOTH:
        cube.box((s*6.2,0,0),(.5,9,9),PURPLE)
        cube.box((0,s*6.2,0),(9,.5,9),PINK)
        cube.box((0,0,s*6.2),(9,9,.5),LILAC)
    m.add(cube,rot=(16,0,-7))


def dyson(m, ink):
    sphere(m,(0,4,0),16.9,GOLD,22,14)
    m.ball((-6,12,11),(6,4,4.4),LEMON,12,8,(-22,0,18))
    # Spherical photovoltaic tiles, cut away to expose the stellar core.
    for j in range(14):
        tile = Model()
        for k in range(5):
            def vertex(lat, lon, r):
                return (r*cos(lat)*sin(lon),r*sin(lat),r*cos(lat)*cos(lon))
            lower = -1.48 + k*.365
            a = .48*tau/14
            pts = [vertex(lower+offset,lon,22) for offset,lon in [(0,-a),(0,a),(.35,a),(.35,-a)]]
            inside = [tuple(t*.914 for t in pt) for pt in pts]
            tile.face(pts, BLUE if (j+k)%4==0 else NAVY)
            tile.face(inside[::-1],DARK)
            tile.bridge(inside,pts,STEEL)
            tile.rod(pts[1],pts[2],.44,GOLD if k in (3,4) else STEEL,6)
            if k==4:
                tile.rod(pts[2],pts[3],.61,GOLD,7)
                bulb(tile,*pts[2],.98,LEMON)
            if k==3:
                tile.rod(pts[3],pts[2],.28,AZURE,6)
        m.add(tile,rot=(0,360*j/14,0))


def vortex(m, ink):
    discworld = Model()
    discworld.ball((0,0,0),(19,3.4,19),VIOLET,30,8)
    for j in range(4):
        def point(i):
            angle = i*.142 + j*pi/2
            radius = 4+i*.633
            return (cos(angle)*radius, .89*sin(2*angle)+1.2, sin(angle)*radius)
        for i in range(31):
            p = point(i)
            color = (PINK,PURPLE,BLUE,AZURE)[(i//8+j)%4]
            radius = 2.35 - .056*i
            discworld.rod(p,point(i+1),radius,color,7,radius*.97)
            if not i%3:
                bulb(discworld,p[0],p[1]+radius,p[2],1.25 if i%2 else .68,ICE)
        x,y,z=point(31)
        spark = Model()
        star(spark,0,0,0,3.32,CYAN)
        discworld.add(spark,(x,y,z),(-72,0,0))
    sphere(discworld,(0,2,0),6.26,GOLD)
    sphere(discworld,(0,3.1,0),5.69,LEMON)
    for arm in range(4):
        for j in range(10):
            a = arm*pi/2 + j*.36
            d = 5 + j*1.36
            y = -3.41*(1-(d/19)**2)**.5
            discworld.ball((d*cos(a),y,d*sin(a)), (1.37,.94,1.14),
                           (LILAC,CYAN,PINK,WHITE)[(arm+j)%4], 6, 3)
    discworld.ball((0,-3.2,0),(5,2.84,5),LEMON,14,6)
    m.add(discworld,rot=(42,12,14))


def sundial(m, ink):
    m.lathe([(-16,12),(-14.5,14),(-12.5,14),(-11,10),(-10,8),(-9,7),(-6,6),
             (-3,11),(-1,16),(1,18),(3,18),(4,16),(4.2,14)],
            [COPPER,GOLD,NAVY,AMBER,LEMON,BLUE,NAVY,COPPER,AMBER,GOLD,LEMON,NAVY],12)
    for i, (x,z) in enumerate(circle(24)):
        a = i*15
        m.box((x*12.7,4.61,z*12.7), (3.7 if not i%3 else 2.1, .84, .97),
              LEMON if not i%3 else GOLD,.18,(0,-a,0))
        if not i%3:
            bulb(m,9*x,4.7,9*z,.76,LEMON)
    puck(m,0,5,0,6,2,GOLD)
    m.poly([(-11,5),(-3,6),(1,23),(5,8),(11,5)],-1.46,1.46,GOLD)
    m.poly([(-2,6),(1,20),(3,6)],-1.65,1.65,COPPER)
    m.rod((1,19,0),(1,24,0),.97,GOLD)
    bulb(m,1,24.2,0,1.88,LEMON)


def seedstar(m, ink):
    m.lathe([(-21,10),(-19,13),(-16,14),(-12,14),(-9,12),(-6,12)],
            [DARK,STEEL,WHITE,TEAL,ICE],12)
    m.lathe([(-14,0),(-11,8),(-4,12),(2,11),(8,8),(14,2.5),(16,0)],
            [TEAL,0x179A5F,0x48CA62,0x89F664,LIME,MINT],16)
    for i in range(6):
        leaf = Model()
        leaf.ball((0,-11,11),(6.2,10,2.7),WHITE,10,6,(31,0,0))
        leaf.box((0,-11,14.2),(2,6,.75),TEAL,.2,(31,0,0))
        m.add(leaf,rot=(0,i*60,0))
    lightning(m,[(1,12,0),(4,18,0),(9,22,0)],1.24,0x3EAE34)
    for s in BOTH:
        m.ball((5+s*7.4,21.6,0),(8.7,3.8,4),LIME if s<0 else 0x42CF55,12,6,(0,0,28*s))
    m.ball((-3,3,9),(2.89,4,2),MINT)


def angel(m, ink):
    # Three articulated pairs of pinions around a concentric, clockwork eye.
    body = Model()
    for i in range(3):
        for s in BOTH:
            wing = Model()
            for j in range(5):
                feather = Model()
                length = 16.2 - j*1.44
                feather.poly([(-2,0),(-1.9,length*.54),(.4,length*.82),(3.4,length),
                              (2.2,length*.5),(2.4,1)],-1.36,1.4,WHITE if not j%2 else ICE)
                feather.rod((0,0,1.5),(.85,length*.65,1.49),.58,GOLD,6,.12)
                wing.add(feather, (0,0,.86*j),(0,0,19-j*15))
            wing.ball((0,1,1),(4.2,6,3.4),GOLD)
            if s < 0:
                for p in wing.points:
                    p.x = -p.x
                wing.faces = [f[::-1] for f in wing.faces]
            body.add(wing,(s*11,6-7*i,-2), (0,0,s*(-5-39*i)))
    m.add(body)
    for z,r,d,c in [(0,14,7,COPPER),(3,13.6,4,GOLD),(6,11.75,3,NAVY),
                    (7,10.65,2,AMBER),(9,9.4,1,LEMON),(10,8.7,1.72,INK)]:
        disc(m,0,0,z,r,d,c,28)
    for j,(x,y) in enumerate(circle(16)):
        m.box((x*11.8,y*11.8,5.6),(3.2,1.7,1.9),LEMON if not j%4 else RED,.22,(0,0,j*22.5))
    m.ball((0,0,11),(9,6,3.35),WHITE,20,8)
    disc(m,0,0,13.5,5.1,2.8,AMBER)
    disc(m,0,0,15,3.3,2,INK)
    bulb(m,-1,1.3,16.23,1.1,WHITE)
    seal = Model()
    seal.ring((0,0,0),12.7,11,2.1,GOLD,24)
    disc(seal,0,0,0,11,1.5,VIOLET,24)
    star(seal,0,0,2.28,9.7,LEMON)
    disc(seal,0,0,3.4,3.28,2.3,RED)
    for x,y in circle(10):
        bulb(seal,9*x,9*y,1.31,.64,ICE)
    m.add(seal,(0,0,-3.6),(0,180,0))
    nimbus = Model()
    nimbus.ring((0,0,0),11,9.7,1.6,GOLD,28)
    nimbus.ring((0,0,.82),10.7,10,.36,LEMON,28)
    m.add(nimbus,(0,21,0),(-75,0,0))


def cosmicegg(m, ink):
    m.lathe([(-26,9),(-25,11),(-23,10),(-21,7),(-18,8),(-16,11),(-14,15),(-12,15),(-11,14)],
            [COPPER,GOLD,AMBER,COPPER,VIOLET,AMBER,GOLD,LEMON])
    egg = Model()
    egg.lathe([(-15,1),(-13,10),(-8,14),(0,14.5),(7,13.1),(15,10.4),(20,7.36),(23,4),(24,0)],
              [VIOLET,VIOLET,PURPLE,0x9D44D5,0xAD48D5,0xC557ED,0xE372D9,CORAL],24)
    for i in range(12):
        part = Model()
        # Claw feet taper away from the lower band. A crown of stars circles the shell.
        part.rod((0,-13,13),(0,-6.2,15),2,GOLD,8,0)
        part.rod((0,-14,13),(0,-23,16),1.49,AMBER,8,.68)
        bulb(part,0,-22.7,16,1.53,GOLD)
        if not i%2:
            star(part,0,3.2,15.1,2.94,LEMON)
            star(part,0,15,10.94,1.73,WHITE)
        else:
            bulb(part,0,9,12.34,1.12,ICE)
            bulb(part,0,0,14.43,.74,WHITE)
        egg.add(part,rot=(0,i*30,0))
    for i in range(2):
        band = Model()
        band.ring((0,0,0),15.25,13.42,.86,LEMON,36)
        egg.add(band,(0,-2,0),(-90,0,16-32*i))
    m.add(egg)


def infinity(m, ink):
    # A continuous, twisting square-section lemniscate. The branches
    # pass in front of and behind one another at the crossing.
    def frame(t):
        p = Vector((24*sin(t),11.8*sin(2*t),6.25*cos(t)))
        tangent = Vector((24*cos(t),23.6*cos(2*t),-6.25*sin(t))).normalized()
        side = Vector((0,0,1)).cross(tangent).normalized()
        normal = tangent.cross(side)
        a = t-.22
        return p, side*cos(a)+normal*sin(a), normal*cos(a)-side*sin(a)
    def section(t):
        p, u, v = frame(t)
        return [p+u*x+v*y for x,y in ((-2.8,-2),(-2,-2.8),(2,-2.8),(2.8,-2),
                                      (2.8,2),(2,2.8),(-2,2.8),(-2.8,2))]
    count = 80
    prev = section(0)
    for i in range(1,count+1):
        t=i*tau/count
        row=section(t)
        for j in range(8):
            shade = (GOLD,LEMON,VIOLET,GOLD,AMBER,LEMON,TEAL,GOLD)[j]
            if i>count//2 and j in (0,2,4,6):
                shade=(CYAN,NAVY,AZURE,PURPLE)[j//2]
            m.face([prev[j-1],prev[j],row[j],row[j-1]],shade)
        prev=row
        if i%4==0:
            p,u,v=frame(t)
            bulb(m,*(p+2.84*v),.73,WHITE)
            bulb(m,*(p-2.84*v),.75,LEMON)
    for j in (7,24,47,64):
        p,_,_=frame(j*tau/count)
        star(m,p.x,p.y,p.z+4.1,2.34,WHITE)
    m.lathe([(-27,15),(-26,18),(-24,19),(-22,19),(-21,18),(-19,15),(-18,13),(-18,10),(-19,8)],
            [INK,VIOLET,PURPLE,LILAC,DARK,VIOLET,CYAN,NAVY],24)
    for x,z in circle(12):
        bulb(m,18*x,-22,18*z,1.08,GOLD)
    puck(m,0,-18.8,0,8,.56,LILAC)
    for i in range(5):
        bulb(m,(i-2)*3,-17+(i%2)*3,0,.79,CYAN)


MODELS = (
    qubit, probe, astronaut, saucer, shuttle,
    prism, plasmaball, crawler, stasis, gauntlet,
    ringstation, elevator, lunar, comet, binary,
    starfighter, dna, tesseract, dyson, vortex,
    sundial, seedstar, angel, cosmicegg, infinity,
)


def build(m, index, ink):
    MODELS[index](m, ink)
