"""The inventor's bench, from mechanical keys to a working orrery.
All measurements in the same Y-up, +Z-forward space as the other prints.
"""
from math import cos, sin, tau
from mesh import Model
from finish import stamp

INK, STEEL, SILVER, WHITE = 0x181829, 0x43516a, 0xa3b7cf, 0xf4f8fc
BRASS, GOLD, LEMON, COPPER = 0xa25c21, 0xffb544, 0xffef83, 0xe97740
DARK, BLUE, CYAN, ICE = 0x112a4e, 0x237bce, 0x31e0ea, 0xb0faff
RED, PINK, PURPLE = 0xef334a, 0xf763be, 0x773dbe
WOOD, WALNUT, IVORY, TAN = 0x934329, 0x582937, 0xffebc0, 0xc29863
GREEN, MINT = 0x218359, 0x89ebac
SIDES = (-1, 1)


def disc(m, x, y, z, radius, depth, color, n=16):
    m.rod((x, y, z), (x, y, z + depth), radius, color, n)


def keys(m, center, step, count, rows, color, tilt):
    # Whole bank tilts together, with a long space bar on the last row.
    bank = Model()
    w = step * (count + .55)
    h = step * (rows + 1.5)
    bank.box((0, 0, 0), (w, h, 2), INK, .4)
    for row in range(rows):
        for i in range(count):
            x = (i - (count - 1) / 2 + .24*(row % 2)) * step
            bank.box((x, (rows/2 - row)*step, 1.3), (.83*step, .77*step, 1.7), color, .25)
    bank.box((0, -rows/2*step, 1.4), (w*.69, .7*step, 1.6), color, .27)
    m.add(bank, center, (-tilt, 0, 0))


def typewriter(m, ink):
    jade, pale = 0x4c8051, 0xa3ce8d
    m.box((0, -10, 0), (49, 7, 40), jade, 1.8)
    m.box((0, -4, -8), (48, 17, 23), pale, 3)
    m.box((0, -6.5, 10), (47, 5.6, 21), pale, 1.3, (-23, 0, 0))
    keys(m, (0, -3.2, 10.5), 3.8, 10, 3, 0x403044, 67)
    m.box((0, 4, -6), (30, 2, 7), jade, .7)
    for i in range(11):
        m.rod((0, 5, -8), ((i-5)*2.5, 5.6, -3.1), .41, STEEL, 6)
    m.rod((-23, 7, -13), (23, 7, -13), 3, INK, 16)
    m.box((0, 16.8, -12), (33, 21, .75), WHITE, .2, (-10, 0, 0))
    for i in range(4):
        m.box((-3 + i%2, 22-2.5*i, -12.3+.44*i), (18+i%2*5, .57, .3), SILVER)
    m.rod((-20, 9.9, -9.4), (20, 9.9, -9.4), .9, SILVER)
    for s in SIDES:
        m.box((19*s, 4, -12), (4, 10, 8), jade, 1)
        m.rod((s*22, 7, -13), (s*25, 7, -13), 3.9, STEEL, 12)
        disc(m, s*13, 1.5, 3.5, 1.1, .7, BRASS)
    m.path([(-22, 8, -12), (-27, 13, -9), (-27, 14, 2)], .92, SILVER)


def camera(m, ink):
    m.box((0, 0, -2), (37, 44, 18), TAN, 3)
    m.box((0, 0, 6), (36, 43, 6), IVORY, 2)
    for i, color in enumerate((RED, COPPER, GOLD, BLUE)):
        m.box((11+i*1.15, 12.6, 9.16), (1.16, 15, .65), color)
    for i, (z, radius, shade) in enumerate([(8, 11.7, WALNUT), (10, 10.7, STEEL), (12, 9.5, INK),
                                            (14, 8.4, 0x493f62), (16, 6.2, INK), (18, 4.7, DARK)]):
        disc(m, 1, -5, z, radius, 2.13, shade, 24)
    disc(m, -.6, -3.4, 20, 1.35, .42, SILVER)
    for y in (11, 16):
        m.box((-11, y, 9.5), (6, 5, 2.5), STEEL, .65)
        m.box((-11, y, 11), (4.6, 3, .92), WHITE, .2)
    disc(m, -.5, 13, 8, 2.1, 2.5, INK)
    disc(m, -11, 4.8, 9, 2.7, 1.9, RED)
    m.box((0, 22, 0), (29, 1, 2.2), INK, .3)
    for s in SIDES:
        m.box((18*s, 14, -2), (4, 10, 9), STEEL, 1.8)
    m.box((0, -1, -11.3), (29, 30, 1.5), WALNUT, .55)
    m.box((0, -1, -12.25), (26, 27, .7), TAN, .23)
    m.box((0, 16, -11), (7, 4.2, 2), INK, .4)


def disk(m, ink):
    m.poly([(-22,-22),(22,-22),(22,18),(18,22),(-22,22)], -3, 3, 0x2464a3)
    for s in SIDES:
        m.box((s*18.5, 0, 3.3), (6, 42, 1.3), 0x184679, .5)
        for y in (-18, 17):
            m.box((s*18.5, y, 4), (2.65, 2.65, .4), DARK)
    m.box((0, 10, 3.4), (25, 23, 1), SILVER, .4)
    m.box((0, 10.2, 4), (21, 20, .55), IVORY, .2)
    stamp(m, ink, (0, 10.4, 4.35), 19.8, 18.7, (23, 13, 40, 30))
    m.box((0, -13, 3.2), (24, 15, 1.2), DARK, .34)
    m.box((-5, -13, 4), (14, 15, .7), SILVER, .24)
    m.box((10, -13, 4), (4, 15, .7), SILVER, .2)
    disc(m, 0, 2, -4, 8.5, 1.55, SILVER)
    m.box((0, 2, -4.2), (4, 4, .8), STEEL)
    m.box((5.2, 0, -4.34), (2, 4, .8), INK, .2, (0, 0, -30))


def console(m, ink):
    m.box((0, 0, 0), (33, 46, 10), 0xad72c8, 2.5)
    m.box((0, 0, 4), (32, 45, 4), 0xce94da, 1.7)
    m.box((0, 9.1, 6.4), (26, 21, 1.6), 0x573652, .8)
    m.box((0, 9.4, 7), (22, 17, 1.55), GREEN, .42)
    stamp(m, ink, (0, 9.4, 7.82), 21, 16.4, (23, 15, 40, 29))
    for size in [(10, 3.5, 2.4), (3.5, 10, 2.55)]:
        m.box((-9, -9, 6.9), size, INK, .42)
    for s in SIDES:
        disc(m, 9+s*2.7, -7+s*1.6, 6, 2.38, 2.1, RED)
        m.box((s*3, -15, 6.6), (4, 1.65, 1.5), STEEL, .55, (0, 0, 15))
    for i in range(4):
        m.box((7+1.98*i, -19+i*1.2, 6), (1, 4, .4), INK, .16, (0, 0, 34))
    m.box((0, 16, -5), (25, 13, 2), 0x603684, .84)
    m.box((0, 18, -5.7), (22, 12, 2.4), PURPLE, .5)
    m.box((0, -11, -5.2), (25, 17, 1), 0x8f4f97, .45)


def terminal(m, ink):
    m.box((0, -13, 0), (38, 10, 40), TAN, 2)
    m.box((0, -9, 11), (37, 4, 18), IVORY, 1.1, (-13,0,0))
    keys(m,(0, -6.8, 11.3),3.1,10,3,STEEL,77)
    m.box((0, 5, -7), (38, 27, 23), TAN, 2.6)
    m.box((0, 5.3, -13), (27, 20, 17), 0x996d42, 2.9)
    m.box((0, 5, 4), (37, 26, 6), IVORY, 2.3)
    m.box((0, 5, 7), (32, 22, 3), WALNUT, 1.48)
    m.box((0, 5, 8.2), (29.5, 20, 2.1), 0x02361b, 1)
    stamp(m, ink, (0, 5, 9.31), 27.5, 18, (18, 18, 35, 29))
    for s in SIDES:
        for i in range(6):
            m.box((s*19, 11, -13+2.6*i), (.65, 6, 1.3), WALNUT)
        m.box((s*9, -13.2, 20), (12, 1.45, .7), INK, .2)
    for x, c in [(-8, GREEN), (-5, GOLD), (9, RED)]:
        disc(m, x, -15.7, 19.9, .84, .5, c, 8)

def robot(m, ink):
    # A hinged terminal, an antenna and articulated pincers.
    m.box((0, -4, 0), (22, 17, 15), MINT, 1.9)
    m.box((0, -4, 7.35), (17, 12, 2), IVORY, .85)
    stamp(m, ink, (0, -4, 8.42), 15, 10.5, (21, 38, 34, 46))
    m.rod((0, 1, 0), (0, 8, 0), 4.7, STEEL)
    m.box((0, 14, 0), (25, 18, 18), MINT, 2.4)
    m.box((0, 14, 9.1), (21, 13, 2), WHITE, .97)
    m.box((0, 14, 10), (20, 12, 2), INK, .98)
    m.rod((9, 22, -3), (15, 32, -2), .68, STEEL)
    m.ball((15, 32, -2), (1.8,)*3, SILVER)
    for s in SIDES:
        disc(m, 5*s, 14, 10.7, 2.1, .7, CYAN)
        disc(m, 5*s, 14.6, 11.35, 1.15, .4, WHITE)
        m.rod((11*s, 14, 0), (15*s, 14, 0), 4, STEEL)
        m.rod((14*s, 14, 0), (15.7*s, 14, 0), 2, RED)
        m.rod((6*s, -10, 0), (6*s, -17, 0), 2.3, STEEL)
        m.box((6*s, -18, 2), (9, 4, 12), RED, 1)
        m.box((6*s, -17, 4), (8, 3, 8), WHITE, .95)
        m.ball((12*s, 0, 0), (3,)*3, INK)
        m.rod((12*s, 0, 0), (16*s, -6, 1), 2.7, GREEN)
        m.rod((16*s, -6, 1), (17*s, -9, 3), 2.3, MINT)
        for dx in SIDES:
            m.rod((17*s, -9, 3), (17*s+dx*2, -12, 5), .96, STEEL)
    for y in (10, 13, 16):
        m.box((0, y, -9), (12, 1.2, .58), GREEN)


def satdish(m, ink):
    m.lathe([(-25, 10), (-24, 12), (-20, 12), (-19, 8), (-14, 6), (-13, 7), (-11, 7), (-10, 5), (-6, 5)], STEEL)
    for i in range(8):
        a=i*tau/8
        m.rod((10*cos(a),-21,10*sin(a)),(10*cos(a),-19,10*sin(a)),1,SILVER,6)
    m.ball((0,-5,0), (5.3,)*3, BRASS)
    bowl = Model()
    bowl.lathe([(-4,4),(-2,11),(3,18),(8,23),(9,23),(10,22),(5,17),(1,10),(-1,3)],
               [TAN, IVORY, IVORY, TAN, WHITE, IVORY, WHITE, IVORY], 28)
    for i in range(12):
        a=i*tau/12
        bowl.rod((4*cos(a),-4,4*sin(a)),(22*cos(a),7.7,22*sin(a)),.72,TAN)
    for i in range(3):
        a=i*tau/3
        bowl.rod((11*cos(a),1,11*sin(a)),(0,17,0),.74,STEEL,8)
    bowl.rod((0,-2,0),(0,3,0),4,INK)
    bowl.rod((0,15,0),(0,19,0),3,COPPER)
    bowl.rod((0,18,0),(0,20,0),2.35,RED)
    m.add(bowl,(0,0,0),(39,0,-27))


def mainframe(m, ink):
    m.box((0,0,0),(44,35,32),STEEL,1.5)
    m.box((0,0,14),(45,36,6),SILVER,1.3)
    m.box((0,0,17),(40,31,2),INK,.93)
    m.box((0,0,18),(38,20,1.6),0x61799a,.77)
    for s in SIDES:
        x=9.5*s
        for z,r,c in [(18.6,9,INK),(19.2,8.4,LEMON),(20,6.3,BRASS),(20.5,5.4,IVORY),(21,1.4,INK)]:
            disc(m,x,1,z,r,1,c,24)
        for i in range(3):
            a=i*tau/3+s
            disc(m,x+3.45*cos(a),1+3.45*sin(a),21.4,1.85,.51,STEEL,10)
        for i in range(6):
            m.box((22*s,8,8-i*3.4),(.6,13,1.3),INK)
        for y in (-12,12):
            m.box((s*18,-18,y),(5,3,5),INK,.48)
        m.box((s*11,0,-16),(19,29,1.2),SILVER,.56)
        for j in range(4):
            m.box((s*11,-5-j*2,-16.8),(14,.9,.7),STEEL)
    for i,c in enumerate([RED, MINT, MINT, LEMON, GREEN]):
        m.box((-10+i*5,12.5,18.3),(3.4,2.5,1.6),c,.35)
    m.box((-5,-12,18.1),(22,3,1.8),STEEL,.4)
    for i in range(5):
        disc(m,-14+i*4,-12,18.9,1,.54,GOLD,8)
    m.box((11,-12,18),(8,2,1),SILVER)


def chipboard(m, ink):
    b = Model()
    b.box((0,0,0),(46,42,3),GREEN,1)
    for i in range(12):
        x=-16.5+i*3
        b.box((x,-19,1.54),(1.9,4,.4),GOLD)
        b.box((x,-19,-1.54),(1.9,4,.4),BRASS)
        for s in SIDES:
            b.box((x*.55,s*11,1.7),(1.08,4,.62),SILVER)
            b.box((s*11,x*.55,1.7),(4,1.08,.65),SILVER)
        b.box((x,0,-1.52),(.44,29,.22),0x4baa68)
    b.box((0,0,2),(22,22,3),INK,.8)
    b.box((0,0,4),(19,19,2),BRASS,.65)
    b.box((0,0,5),(17,17,1.65),LEMON,.6)
    for s in SIDES:
        for t in SIDES:
            b.ring((s*20,t*18,1.8),1.85,.9,1,SILVER,12)
    for x in (-14,-8,13):
        disc(b,x,16,1,2.3,5,STEEL,10)
        disc(b,x,16,5.9,2,1,SILVER,10)
    for s in SIDES:
        for j in range(3):
            b.box((s*17,-9+j*7,3),(5.3,5.4,3.8),INK,.6)
        b.box((s*11,-14,1.9),(12,1,.45),MINT)
    m.add(b,rot=(-45,0,13))


def mech(m, ink):
    wine, red = 0x82133c,0xe32e54
    m.box((0,3,0),(22,17,17),wine,2.55)
    m.box((0,4,7),(23,9,8),red,2.2)
    m.box((0,3,11),(12,3,2),INK,.9)
    m.box((0,3,12),(9,1.65,1),GOLD,.45)
    m.box((0,14,1),(14,12,14),red,2.5)
    m.box((0,13,7.5),(14,6,4),INK,1.7)
    m.box((0,13.5,9.5),(10,2.7,1.45),LEMON,.6)
    for s in SIDES:
        m.box((6*s,4,-10),(8,17,6),STEEL,1)
        m.rod((6*s,10,-10),(6*s,15,-10),2.5,INK)
        m.box((17*s,9,0),(14,14,18),red,2.8,(0,0,15*s))
        m.box((17*s,9,9.2),(8,2,1),IVORY,.33)
        m.rod((17*s,6,0),(23*s,-9,2),4.5,INK)
        m.box((22*s,-3,3),(10,12,13),wine,2,(0,0,20*s))
        m.box((22*s,-3,8),(8,9,5),red,1.3,(0,0,20*s))
        for j in SIDES:
            m.path([(23*s,-9,4),(23*s+j*3,-11,6),(23*s+2*j,-15,8)],1.5,SILVER,6)
        m.rod((5*s,-3,0),(12*s,-16,0),5,INK)
        m.box((10*s,-13,1),(11,13,13),red,2,(0,0,21*s))
        disc(m,8*s,-9,6,4,2,STEEL)
        m.box((12*s,-21,4),(13,8,19),wine,1.6)
        m.box((12*s,-20,9),(12,6,10),red,1.7)
        m.box((12*s,-24,4),(14,3,19),INK,.55)

def scope(m, ink):
    for i in range(3):
        a=tau*i/3+.4
        x,z=cos(a),sin(a)
        m.rod((2*x,0,2*z),(12*x,-24,12*z),1.65,WOOD,8,1.1)
        m.rod((11.65*x,-23,11.65*z),(12.6*x,-25,12.6*z),1.65,GOLD,8)
    m.rod((0,-3,0),(0,1,0),5,BRASS,16)
    m.rod((0,-1,0),(0,8,0),2.45,GOLD)
    m.ball((0,6,0),(3.6,)*3,BRASS)
    tube=Model()
    for x1,x2,r,c in [(-23,-18,8.1,BRASS),(-21,-19,8.6,GOLD),(-19,-5,6,0xe79439),
                       (-8,-5,6.6,LEMON),(-5,8,4.4,BRASS),(6,9,5,GOLD),(9,18,3,TAN),
                       (16,19,3.8,BRASS),(19,22,2,INK),(21,23,2.5,BRASS)]:
        tube.rod((x1,0,0),(x2,0,0),r,c,18)
    tube.rod((-22,0,0),(-23.5,0,0),6.8,DARK,18)
    tube.rod((-23.25,0,0),(-23.8,0,0),5.35,BLUE,18)
    tube.ball((-23.92,2,2),(.52,1,1.9),ICE)
    m.add(tube,(0,12,0),(0,12,-23))


def microscope(m, ink):
    pearl, shadow=0xf0e5f4,0x968daf
    m.box((0,-21,2),(25,6,30),STEEL,1)
    m.box((0,-19,2),(26,5,30),pearl,1.6)
    m.box((0,-10,-9),(10,19,9),shadow,1.6)
    m.box((0,2,-10),(10,16,10),pearl,1.7)
    m.box((0,9,-5),(10,8,17),pearl,1.6)
    m.box((0,-7,5),(24,3,18),INK,.9)
    m.box((0,-5.3,6),(15,.5,7),ICE,.2)
    m.rod((0,-18,6),(0,-15,6),6,STEEL,16)
    m.rod((0,-16,6),(0,-14,6),4.4,ICE,16)
    for s in SIDES:
        m.rod((4*s,7,-8),(8*s,7,-8),4.4,INK,16)
        m.rod((7*s,7,-8),(9*s,7,-8),3.4,SILVER,16)
        m.box((s*8,-4.8,3),(1.1,1,9),SILVER,.27)
    tube=Model()
    for y,h,r,c in [(-4,5,2.9,INK),(0,3,6.5,STEEL),(2,14,4.5,pearl),(15,7,3,INK),(20,3,4.2,STEEL)]:
        tube.rod((0,y,0),(0,y+h,0),r,c,14)
    for s in SIDES:
        tube.rod((4*s,1,0),(6*s,-3,0),1.7,BRASS)
    m.add(tube,(0,1,6),(0,0,13))


def potion(m, ink):
    lilac=0xce9af9
    m.lathe([(-19,10),(-17,14),(-8,19),(0,19),(7,16),(13,7),(18,7),(19,9),
             (22,9),(23,7)], [0x6131ab,PURPLE,0x924cef,PURPLE,lilac,ICE,BLUE,ICE,WHITE],24)
    m.rod((0,22,0),(0,28,0),6.4,WOOD,14,7.6)
    m.rod((0,27.8,0),(0,28.8,0),7.5,TAN,14)
    for y,c in [(13,BRASS),(15,GOLD)]:
        m.rod((0,y,0),(0,y+2.1,0),8,c,18)
    heart=[(-12,4),(-9,8),(-5,8),(0,4),(5,8),(9,8),(12,4),(12,0),(0,-12),(-12,0)]
    for scale,z,c in [(1,19.4,BRASS),(.95,20.35,GOLD),(.80,21,PINK)]:
        m.poly([(x*scale,y*scale+1) for x,y in heart],12,z,c)
    m.ball((-5,4.7,21),(2,1.3,.6),WHITE)
    for i in range(3):
        m.ball((-13-i*.74,4-i*3,11.35), (1.23,1.97,1.45),ICE)
    m.path([(6,14,3),(12,13,3),(14,8,6)],1.15,BRASS)
    m.ball((14,8,6),(2.63,)*3,GOLD)


def quartz(m, center, w, h, rot, c, shine):
    part=Model()
    part.rod((0,0,0),(0,h*.74,0),w,c,6)
    part.rod((0,h*.74,0),(0,h,0),w,shine,6,0)
    part.box((-.26*w,h*.49,.87*w),(.20*w,h*.38,.11*w),WHITE)
    m.add(part,center,rot)


def crystal(m, ink):
    m.ball((0,-14,0),(23,7,15),STEEL,11,5)
    for i in range(11):
        a=tau*i/11
        m.ball((19*cos(a),-12+sin(a*4),12*sin(a)),(5,5,4),[STEEL,0x615978,0x8e82a6][i%3],6,4)
    for x,z,w,h,angle in [(0,-6,6,39,0),(-10,-1,5,28,19),(9,0,4.8,25,-22),(-2,5,4,19,6)]:
        quartz(m,(x,-12,z),w,h,(-9,0,angle),0x308af4,0x79edff)
    for x,h,z in [(-14,12,6),(-6,15,9),(5,13,11),(12,9,7)]:
        quartz(m,(x,-11,z),4.1,h,(16,0,-x),PURPLE,0xef86fa)


def magnet(m, ink):
    # Horseshoe has a continuous rectangular cross section.
    for side in SIDES:
        m.box((side*16,-7,0),(10,18,11),0xb32641,.5)
        m.box((side*16,-18,0),(11,8,12),SILVER,.9)
        for i in range(2):
            disc(m,side*16+i*3.8-1.9,-18,5.92,1.34,.55,STEEL,8)
    rows=[]
    for i in range(21):
        a=i*tau/40
        rows.append([(r*cos(a),2+r*sin(a),z) for r,z in [(11,5.5),(21,5.5),(21,-5.5),(11,-5.5)]])
    for i in range(20):
        m.bridge(rows[i], rows[i+1], 0xb52644 if i<10 else 0xd43f57)
    for i in range(9):
        a=tau*i/16
        x,y=16*cos(a),2+16*sin(a)
        disc(m,x,y,5.41,2,1,BRASS,10)
        disc(m,x,y,6.38,1.45,.47,LEMON,10)


def battery(m, ink):
    m.box((0,-3,0),(38,36,23),INK,2)
    m.box((0,-3,0),(38.5,27,23.5),COPPER,1.3)
    m.box((0,13,0),(39,7,24),0x443854,1.6)
    for s in SIDES:
        m.rod((s*10,16,0),(s*10,18.5,0),4.7,STEEL,12)
        m.rod((s*10,18,0),(s*10,21,0),3.2,SILVER,14)
        m.box((s*10,18,6),(5,1.3,1.2),WHITE)
    m.box((10,18,6),(1.25,4.7,1.45),WHITE)
    m.box((0,-3,12),(12,19,1.5),INK,.7)
    m.box((0,7,12),(5,2,1.2),INK)
    for i,c in enumerate([GREEN,0x5af55c,LEMON,0x61445f]):
        m.box((0,-9+i*4,12.9),(9,3,1),c,.25)
    m.poly([(2,6),(-5,-5),(-1,-5),(-3,-13),(5,-1),(1,-1)],-12.4,-11.6,LEMON)


def coil(m, ink):
    m.box((0,-18,0),(29,12,25),INK,1.2)
    m.box((0,-12,0),(31,2,26),STEEL,.64)
    for i in range(4):
        disc(m, -10+i*4,-17,12.3,1.05,1,[GREEN,GREEN,GOLD,RED][i])
    m.rod((0,-12,0),(0,17,0),5.8,BRASS,20)
    for i in range(14):
        m.rod((0,-10.8+i*1.9,0),(0,-9.4+i*1.9,0),6.5,COPPER,16)
    m.lathe([(15,6),(16,9),(18,11),(20,11),(22,9),(22,5),(20,4)], [STEEL,STEEL,SILVER,WHITE,SILVER,STEEL],24)
    for s in SIDES:
        arc=[(s*10,18),(s*19,9),(s*16,8),(s*20,-2),(s*12,9),(s*15,10)]
        m.poly(arc,-1,1,0xbe65ff)
        m.rod((s*9,18,0),(s*16,10,.94),.48,0xffc0fe)


def reactor(m, ink):
    m.box((0,-18,0),(34,11,32),STEEL,1.5)
    for s in SIDES:
        for i in range(-2,3):
            m.box((s*17,-18,6*i),(.65,8,3),GOLD,0,(-18,0,0))
            m.box((i*6,-18,s*16),(3,8,.62),GOLD,0,(0,0,-18))
    m.lathe([(-13,16),(-11,16),(-10,12),(-8,12),(-7,9),(14,9),(15,12),(17,12),(18,9),(21,9),(22,7)],
            [INK,STEEL,SILVER,BLUE,CYAN,BLUE,SILVER,STEEL,CYAN,ICE],12)
    m.rod((0,21,0),(0,23,0),4.2,WHITE,12)
    for i in range(6):
        a=i*tau/6
        x,z=10*cos(a),10*sin(a)
        m.rod((x,-10,z),(x,16,z),1.35,DARK,8)
        m.rod((x,-8,z),(x,14,z),1.53,STEEL,8)
    m.rod((-2,-6,9),(-2,13,9),.72,ICE,8)


def atom(m, ink):
    for i,c in enumerate((RED,COPPER,LEMON,COPPER,RED,LEMON)):
        a=i*tau/6
        m.ball((5*cos(a),5*sin(a),(-1)**i*2.6),(4.45,)*3,c)
    for s in SIDES:
        m.ball((0,0,4.6*s),(5,)*3,RED)
    for i in range(3):
        part=Model()
        part.ring((0,0,0),23,21.5,1.65,[STEEL,SILVER,BLUE][i],40)
        a=.25+i*2.2
        part.ball((22*cos(a),22*sin(a),0),(3.1,)*3,[GOLD,ICE,LEMON][i])
        m.add(part,rot=(66,0,34+i*61))


def blackhole(m, ink):
    m.ball((0,0,0),(13,)*3,0x0d0617,28,16)
    disk=Model()
    for i, (r,w,c) in enumerate([(14.6,1.4,WHITE),(16,1.3,LEMON),(19,2.8,GOLD),(20,1,COPPER),
                                (21,1,LEMON),(24,2.8,0xfa7231),(25,.8,0xfd4730)]):
        disk.ring((0,0,.08*i),r,r-w,1.32,c,48)
    for i in range(39):
        a=i*tau/39
        radius=21+2.3*sin(i*5.1)
        disk.box((radius*cos(a),radius*sin(a),1.15),(2.2,.56,.45),IVORY,0,(0,0,90+i*360/39))
    m.add(disk,rot=(48,0,33))
    # Thin photon ring, raised from the ecliptic.
    halo=Model()
    halo.ring((0,0,0),14.3,13.1,1.12,0xffc148,40)
    m.add(halo,rot=(10,0,30))


def hourglass(m, ink):
    for s in SIDES:
        m.box((0,22*s,0),(29,4,27),WALNUT,.83)
        m.box((0,24*s,0),(24,1.3,22),WOOD,.4)
        m.box((0,24.7*s,0),(18,.37,16),WALNUT)
        m.box((0,24.92*s,0),(14,.3,12),WOOD)
        for t in SIDES:
            x,z=11*s,10*t
            m.rod((x,-21,z),(x,21,z),1.26,WOOD)
            for y in (-18,0,18):
                m.rod((x,y-1.4,z),(x,y+1.4,z),1.86,BRASS)
    m.lathe([(-20,8),(-17,10),(-13,10),(-10,9),(-8,8),(-6,6),(-1,1.46),(1,1.46),
             (7,7),(11,9),(12,9.2),(16,9.4),(20,7.6)],
            [BRASS,GOLD,LEMON,IVORY,WHITE,ICE,GOLD,LEMON,GOLD,IVORY,WHITE,ICE],18)
    for s in SIDES:
        m.rod((-5,13*s,8),(-5,16*s,8),.74,WHITE)


def observatory(m, ink):
    m.lathe([(-22,21),(-20,22),(-18,20),(-17,16),(-3,16),(-3,18),(-1,18),(0,17)],
            [TAN,IVORY,WHITE,0xc6afcf,STEEL,WHITE,BLUE],24)
    m.lathe([(0,16),(4,15.5),(8,14),(12,11),(15,6),(16,1.7)],BLUE,24)
    for i in range(8):
        a=i*tau/8
        m.box((16*cos(a),-10,16*sin(a)),(2,14,2),SILVER,.35,(0,-45*i,0))
        m.rod((16*cos(a),0,16*sin(a)),(14.4*cos(a),8,14.4*sin(a)),.6,ICE,6)
        m.rod((14.4*cos(a),8,14.4*sin(a)),(3*cos(a),16,3*sin(a)),.55,ICE,6)
    m.box((0,-11.9,16),(8,12,2.6),DARK,.7)
    m.box((0,-12,17),(6,11,2),WOOD,.45)
    disc(m,1.8,-12,18,.76,.7,GOLD)
    m.box((0,-18.4,18),(11,2.2,7),TAN,.45)
    tube=Model()
    tube.rod((0,0,0),(0,0,24),4.36,SILVER,16)
    tube.rod((0,0,20),(0,0,25),5.64,BLUE,16)
    disc(tube,0,0,24.6,4.36,1,DARK)
    disc(tube,0,0,25.3,3.45,.55,CYAN)
    m.add(tube,(0,6,0),(-19,-27,0))

def orb(m, ink):
    m.lathe([(-19,5),(-17,10),(-14,14),(-13,16),(-11,16),(-10,14)],
            [BRASS,GOLD,BRASS,LEMON,GOLD],22)
    for i in range(4):
        x,z=cos(i*tau/4+.65),sin(i*tau/4+.65)
        m.path([(12*x,-14,12*z),(15*x,-21,15*z),(18*x,-22,18*z)],1.53,GOLD)
        m.ball((14*x,-14,14*z),(2.67,)*3,BRASS)
    m.ball((0,3.5,0),(17.5,)*3,0x7d19e4,22,14)
    star=[]
    for i in range(12):
        r=11 if i%2==0 else 4.2
        a=i*tau/12
        star.append((r*sin(a),r*cos(a)+3.5))
    m.poly(star,15,18,BRASS)
    for i,p in enumerate(star):
        m.face([(*star[i-1],18), (*p,18), (0,3.5,21.2)][::-1], [GOLD,LEMON][i%2])
    for x,y,z,r in [(-8,14,11,3.4),(7,-5,13,2),(10,-2,13,1.2)]:
        m.ball((x,y,z),(r,r,.92),0xe6cdff,10,4)


def portal(m, ink):
    m.box((0,-20,0),(47,5,30),0x433749,1)
    m.box((0,-16,0),(38,4.4,25),0x695672,1)
    m.box((0,-13,0),(29,3,19),0x978698,.65)
    disc(m,0,5,-2,15,4,0x058e92,36)
    m.ring((0,5,0),16,13,8,0x62fadd,32)
    m.ring((0,5,0),21,14,7,0x44364b,32)
    for i in range(16):
        a=i*tau/16
        m.box((18*sin(a),5+18*cos(a),0),(6.72,7.62,9),GOLD if i%2==0 else 0x817383,.76,(0,0,-i*22.5))
        if i%2==0:
            for s in SIDES:
                m.box((18*sin(a),5+18*cos(a),4.61*s),(3.1,3.1,.85),LEMON,.23,(0,0,45-i*22.5))
    for i in range(66):
        a=i*.236
        r=1+.18*i
        for s in SIDES:
            m.box((r*sin(a),5+r*cos(a),s*2.31),(r*.24+1.1,1.9,.73),CYAN if i>35 else ICE,
                  .12,(0,0,-a*360/tau))


def orrery(m, ink):
    m.box((0,-24,0),(24,4,23),WALNUT,.93)
    m.box((0,-22,0),(22,2,21),WOOD,.6)
    m.box((0,-20.8,0),(20,.72,19),GOLD,.29)
    m.lathe([(-21,7),(-18,7),(-16,3),(-14,2.4),(-13,4),(-11,4),(-10,2),(-3,2)],
            [BRASS,GOLD,BRASS,LEMON,BRASS,GOLD,BRASS],16)
    m.ball((0,5,0),(6.5,)*3,LEMON,16,9)
    for r,rot in [(18,(8,10,0)),(24,(73,0,30)),(16,(58,0,-24))]:
        o=Model()
        o.ring((0,0,0),r,r-1,1.1,GOLD,48)
        m.add(o,(0,5,0),rot)
    for x,y,z,r,c in [(-22,11,5,3.8,BLUE),(21,2,-1,3.4,COPPER),(12,-8,6,2.38,PINK),(-11,0,-6,1.8,ICE)]:
        m.rod((0,4,0),(x,y,z),.47,BRASS)
        m.ball((x,y,z),(r,)*3,c,12,7)
        m.ball((x-r*.35,y+r*.49,z+r*.72),(r*.26,)*3,WHITE)
    for y in (21,23):
        m.rod((0,y,0),(0,y+2,0),2.36 if y==21 else 1.44,GOLD,12)


def build(m, index, ink):
    builders = (typewriter, camera, disk, console, terminal,
                robot, satdish, mainframe, chipboard, mech,
                scope, microscope, potion, crystal, magnet,
                battery, coil, reactor, atom, blackhole,
                hourglass, observatory, orb, portal, orrery)
    builders[index](m, ink)
