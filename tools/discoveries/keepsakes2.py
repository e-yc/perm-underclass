"""Hand-painted keepsakes from the original 17 source gaps and eight branching results."""
from math import sin, cos, tau, pi
from mesh import Model, circle
from figures import _carve
from showtime import disc, puck, bulb, feet, star
from showtime import INK, CASE, STEEL, RIM, COPPER, BRASS, GOLD, SUN, WINE, RED, PINK, CREAM
from showtime import OAK, WOOD, BARK, BLUE, CYAN, ICE

BOTH = (-1, 1)
WHITE, BLACK, PALE, SILVER = 0xFFFFFE, 0x19152B, 0xFFE190, 0xAAA5C4
GREEN, LEAF, LIME, MINT = 0x125C3C, 0x34A846, 0xA6E638, 0x69F5B1
VIOLET, LILAC, PUNCH, NAVY = 0x47207E, 0xBA87FF, 0xFE4D98, 0x1B3562


def book(m, w, h, leather, pages):
    for s in BOTH:
        m.box((0,0,s*3.9),(w,h,1.15),leather,.39)
    m.rod((-w/2,-h/2,0),(-w/2,h/2,0),4.5,leather,12)
    m.box((0,0,0),(w-1.7,h-2,7.3),pages,.39)
    for j in range(3):
        m.box((w/2-.9,0,1.82*(j-1)),(.22,h-3,.25),OAK)


def press(m, ink):
    journal = Model()
    for s in BOTH:
        page = Model()
        page.box((0,0,-2.4),(22,33,2),BARK,.56)
        page.box((0,0,.4),(21,31,3.4),PALE,.56)
        page.box((0,0,2.15),(20.6,31,.43),CREAM,.12)
        journal.add(page,(11*s,0,0),(0,-s*9,0))
    journal.box((0,-4,-1.1),(2,36,1.2),RED,.2)
    sprig=Model()
    sprig.rod((0,-14,0),(0,13,0),.57,GREEN,7,.27)
    for j in range(6):
        for s in BOTH:
            size=6.5-.61*j
            sprig.ball((s*size*.63,j*3.4-7,0),(size,.99,.94),LEAF if (s+j)%3 else GREEN,9,5,(0,0,s*31))
    sprig.ball((0,12,0),(1.31,3,1.21),LIME)
    journal.add(sprig,(0,0,4.92), (0,0,-32))
    m.add(journal,rot=(39,0,-7))


def cassettecam(m, ink):
    m.box((0,2,0),(27,24,39),STEEL,3)
    m.box((0,1,16),(24,21,12),CASE,2)
    for z,r,c in ((20,11,INK),(23,10,RIM),(25,9,INK),(26,7,NAVY),(27,4,VIOLET)):
        disc(m,1,1,z,r,2.84,c,20)
    bulb(m,-1,3,28,1.4,ICE)
    m.box((0,16,-3),(6,5,27),CASE,1.5)
    m.box((0,13,8),(6,7,5),INK,1)
    m.box((0,14,-15),(10,9,12),INK,1.5)
    for s in BOTH:
        m.box((s*13.1,1,-3),(2,17,22),RIM,.43)
        for j in range(7):
            m.box((s*14.2,5,j*1.84-10),(.47,5,1),CASE)
    m.box((0,2,-19.1),(20,17,6),INK,1.3)
    m.box((0,-9,-5),(23,8,26),INK,.82)
    disc(m,-9,9,21.62,1.9,1,RED)
    arm=Model()
    arm.box((0,0,0),(19,15,3.2),CASE,.9)
    arm.box((0,0,1.66),(16,12,.34),CYAN)
    arm.box((0,0,2),(15,11,.38),NAVY)
    disc(arm,5,3,2.4,1.22,.7,RED)
    m.add(arm,(-21,0,3),(0,-27,0))


def furhat(m, ink):
    m.ball((0,5,0),(19,15,17),BARK,20,10)
    for x,z in circle(18):
        m.ball((16*x,8,14*z),(3.4,5,3.54),WOOD,8,5)
    m.box((0,5,13.4),(29,11,8),OAK,2.6)
    for i in range(-5,6):
        m.ball((i*2.72,6,16-abs(i)*.53),(3,6-i%2,3.9),PALE,8,4)
    for s in BOTH:
        m.ball((17*s,-6,0),(5,14,10),WOOD,12,7,(15,0,0))
        m.ball((19*s,-8,0),(3.7,11,8),OAK,10,6)
        _carve(m,[(s*x,y,z,r) for x,y,z,r in ((14,6,10,4),(17,3,15,4.37),(22,5,17,3.39),
                                                  (25,11,16,2.1),(25,18,14,.15))],CREAM,10)


def wiretap(m, ink):
    tape=Model()
    tape.box((0,0,-4),(43,34,12),WOOD,2)
    tape.box((0,0,2),(41,32,2),SILVER,.72)
    tape.box((0,-9,3.2),(38,9,2),INK,.57)
    for s in BOTH:
        x=10.14*s
        disc(tape,x,5,5,9.55,4,BARK,22)
        disc(tape,x,5,7,9.57,1.2,RIM,22)
        disc(tape,x,5,8,2.5,2,STEEL)
        disc(tape,x,5,9,1.25,1.17,INK)
        for u,v in circle(5):
            disc(tape,x+6*u,5+6*v,7.65,2.21,.55,INK,8)
        tape.box((6*s,-9,4.17),(8.2,5,.64),PALE)
        tape.box((6*s,-9,4.55),(.46,3.9,.57),RED,0,(0,0,19*s))
        disc(tape,14*s,-9,5,2.5,2,RIM)
        tape.box((s*10,0,-10),(5,30,1.5),BARK)
    m.add(tape,rot=(36,0,0))


def recorder(m, ink):
    m.box((0,0,0),(22,45,10),STEEL,2)
    m.box((0,0,5),(21,44,2.56),RIM,.95)
    m.box((0,9,6.2),(18,21,1.26),INK,.45)
    m.box((0,4,6.98),(15,6,.48),CYAN)
    for i in range(6):
        m.box((0,9.13+i*1.59,6.89),(14,.59,.41),STEEL)
    for i,c in enumerate((INK,RED)):
        disc(m,10*i-5,-7,6.44,4.4,1.8,CASE)
        disc(m,10*i-5,-7,7.63,3.43,1.6,c)
    for j in range(4):
        m.box((0,-18+j*1.37,6.37),(13,.58,.29),STEEL)
    m.box((0,-10,-5.25),(17,20,1.2),CASE,.56)
    m.box((0,8,-6),(6,21,2.5),RIM,.8)


def bustframe(m, ink):
    cameo=Model()
    for z,c,a,b in [(0,BRASS,18,23),(1.5,GOLD,17,22),(2.4,NAVY,15,20),(3.3,BLUE,14,19)]:
        cameo.ball((0,0,z),(a,b,3.5),c,24,12)
    for x,y in circle(30):
        bulb(cameo,16*x,21*y,2.3,1.1,SUN)
    cameo.poly([(-10,-10),(-3,-7),(-3,4),(3,2),(4,-5),(8,-7),(10,-11),(0,-14)],5,9,CREAM)
    cameo.ball((-1,4,7),(8,10,4.55),CREAM,16,10)
    cameo.poly([(4,7),(10,2),(7,1),(6,-2),(2,-3)],7,10,CREAM)
    cameo.ball((-6,8,8),(5,6,3.8),PALE)
    cameo.ball((-9,5,7),(4.4,4.4,4.2),CREAM)
    for j in range(5):
        bulb(cameo,j*2.4-6,12.1-.33*j,8,2.3,PALE)
    cameo.rod((-11,0,-4),(11,0,-4),.78,GOLD)
    for s in BOTH:
        bulb(cameo,s*11,0,-3.4,1.89,BRASS)
    m.add(cameo,rot=(0,-9,0))


def passport(m, ink):
    folio=Model()
    folio.box((8,8,1),(24,42,1),WHITE,.3,(0,0,-15))
    folio.box((11,22,1.56),(23,5,.4),RED,0,(0,0,-15))
    for i in range(11):
        folio.box((7+i*1.1,15-i*.3,1.7),(.58,5,.26),INK,0,(0,0,-15))
    book(folio,31,40,NAVY,CREAM)
    folio.ring((0,2,4.75),10.5,9.1,.89,GOLD)
    for s in BOTH:
        folio.box((0,2+s*3.93,4.89),(18,.92,.94),GOLD)
        _carve(folio,[(4.55*s*sin(j*pi/10),2+9.55*cos(j*pi/10),4.95,.69) for j in range(11)],GOLD)
    folio.box((0,-12,4.8),(17,1.69,.9),GOLD)
    m.add(folio,rot=(10,0,-9))


def filmstrip(m, ink):
    puck(m,0,0,0,14,25,INK,32)
    for s in BOTH:
        puck(m,0,s*12.8,0,18,2,GOLD,32)
        puck(m,0,s*14,0,8,1.5,BRASS)
        puck(m,0,s*15,0,4.8,3,GOLD)
        puck(m,0,s*16.5,0,2.4,.4,INK)
        for u,v in circle(24):
            m.box((14*u,10.4*s,14*v),(1,.97,1),PALE)
    for j in range(14):
        a = j*.133
        x,z=14.46+13*sin(a),1+13*(1-cos(a))
        # The loose strip curls away from the spool.
        cell=Model()
        cell.box((0,0,0),(.84,24,2.1),BARK)
        cell.box((0,0,0),(1,16,2),NAVY if j%6 else GOLD)
        for s in BOTH:
            cell.box((0,s*10,0),(1.09,1.57,1.08),CREAM)
        m.add(cell,(z,0,x), (0,a*57.2958,0))


def gamepad(m, ink):
    m.box((0,3,0),(42,18,12),LEAF,5)
    for s in BOTH:
        m.ball((s*17,-2,0),(9,16,8),GREEN,14,9,(0,0,s*15))
        disc(m,s*15,4,3,9.6,8,LEAF)
        disc(m,s*15,4,7,7.5,1,GREEN)
        m.box((s*6.5,1,6.23),(6,1.87,1.15),INK,.44,(0,0,21))
    for size in ((10,3.5,2),(3.5,10,2.04)):
        m.box((-15,4,8),size,WHITE,.45)
    for j,(x,y) in enumerate(circle(4)):
        disc(m,15+4.43*x,4+4.43*y,8.31,1.84,1.97,[RED,GOLD,WHITE,LIME][j],10)
    _carve(m,[(0,10,0,1.19),(0,16,0,1.12),(5,22,0,.72)],GREEN,8)
    for s in BOTH:
        m.ball((2+s*6,19,0),(7,3.1,3.1),LIME if s>0 else MINT,10,6,(0,0,29*s))


def driftwood(m, ink):
    m.ball((0,-9,0),(24,4,17),PALE,18,6)
    _carve(m,[(-19,-6,3,5.7),(-7,-3,1,5.5),(7,-5,-2,5),(20,-2,-4,4.7)],WOOD,11)
    m.rod((-18,-6,3),(-19.8,-6,3),4.5,OAK)
    m.rod((-19,-6,3),(-19.97,-6,3),2.2,BARK)
    _carve(m,[(-3,-3,1,3.2),(1,5,0,2.48),(-4,10,-1,2),(-2,15,0,1)],BARK,9)
    for i,(x,y,z) in enumerate([(-8,10,1),(5,8,0),(-3,16,-1)]):
        m.rod((0,3,0),(x,y,z),1.74,BARK,8,1.04)
        m.ball((x,y,z),(9,4,6.4),[GREEN,LEAF,LIME][i],11,6)
    for i in range(7):
        m.ball((9, -4, 9),(1.15,1.86,5),PINK if i%2 else CREAM,8,5,(0,(i-3)*18,0))


def trident(m, ink):
    m.rod((0,-26,0),(0,14,0),1.56,BRASS)
    m.rod((0,-26.5,0),(0,-22,0),2.4,GOLD)
    for s in BOTH:
        _carve(m,[(0,4,0,2),(s*8,7,0,2),(s*11,10,0,1.91),(s*11,19,0,1.4)],GOLD)
    for i in (-1,0,1):
        h=18 if i else 23
        m.rod((i*11,10,0),(i*11,h+1,0),1.52,GOLD)
        m.poly([(i*11,h+7),(i*11+4,h-2),(i*11,h),(i*11-4,h-2)],-1.8,1.8,GOLD)
    m.ball((0,4,0),(5.7,7.2,3.86),GOLD)
    for s in BOTH:
        m.ball((0,4,s*3),(4,5.5,2.2),CYAN,12,6)
    _carve(m,[(2.36*sin(i*.44),i-21,2.36*cos(i*.44),.92) for i in range(25)],GREEN)
    for s in BOTH:
        m.ball((s*4,-11+4*s,0),(1.63,6.4,1.37),LEAF,8,5,(0,0,-40*s))


def sprinkler(m, ink):
    m.lathe([(-14,8),(-13,12),(7,12),(12,10),(13,9),(11,8),(6,8.4)],
            [GREEN,LEAF,MINT,GREEN,LEAF,GREEN],20)
    m.rod((-8,-7,0),(-27,12,0),3.67,GREEN,10,1.93)
    m.rod((-26,11,0),(-31,16,0),2.2,LEAF,12,5.7)
    m.rod((-31,16,0),(-32,17,0),5.74,MINT,12)
    _carve(m,[(9,-10,0,1.64),(18,-9,0,1.64),(21,-5,0,1.64),(21,4,0,1.64),(17,7,0,1.64),(10,7,0,1.64)],GREEN,9)
    m.box((0,1,10.9),(16,10,5),CASE,1.98)
    for s in BOTH:
        disc(m,3.8*s,1,13.58,1.65,.9,MINT,10)
    m.box((0,-7,12),(4,1.16,1),WHITE)


def dancepad(m, ink):
    pad = Model()
    pad.box((0,0,0),(40,6,40),VIOLET,1.37)
    for i in range(4):
        plate = Model()
        plate.box((0,3.15,12),(12.4,.9,12.5),LILAC)
        arrow=Model()
        arrow.poly([(-5,0),(-2,0),(-2,-4),(2,-4),(2,0),(5,0),(0,5)],0,.9,GOLD if i%2 else PINK)
        plate.add(arrow,(0,4,12),(-90,0,0))
        plate.box((12.65,3.16,12.69),(11.94,.97,11.9),CASE)
        pad.add(plate,rot=(0,i*90,0))
    pad.path([(-14,1,-18),(-14,19,-18),(14,19,-18),(14,1,-18)],1.34,PUNCH)
    for x in range(-2,3):
        disc(pad,x*5,0,20,.98,.7,GOLD)
    m.add(pad,rot=(26,0,0))


def gavel(m, ink):
    m.lathe([(-17,18),(-16,21),(-12,21),(-10,19),(-8,19),(-7,17)],
            [BARK,WOOD,BRASS,BARK,OAK],24)
    hammer=Model()
    hammer.lathe([(-12,9),(-10,10),(-8,10),(-7,8),(-5,7),(-4,8),(4,8),(5,7),(7,8),(8,10),(10,10),(12,9)],
                 [WOOD,BARK,OAK,BARK,WOOD,GOLD,WOOD,BARK,OAK,BARK,WOOD],18)
    hammer.rod((6,0,0),(26,0,0),2.91,BARK,10,2)
    hammer.rod((25,0,0),(36,0,0),2.4,WOOD,12,3.56)
    hammer.rod((32,0,0),(34,0,0),3.6,GOLD)
    m.add(hammer,(-6,8,0),rot=(0,0,-19))


def subtitles(m, ink):
    screen=Model()
    screen.box((0,0,0),(36,26,6),WINE,2)
    screen.box((0,0,2),(34,24,4),PUNCH,1.51)
    screen.box((0,0,4.21),(30,20,.78),INK)
    for s in BOTH:
        x,y=4*s,4*s
        screen.box((x,y,5),(16.42,6.3,1),MINT if s>0 else PINK,.48)
        for j in range(-1,2):
            disc(screen,x+j*3.2,y,5.57,.73,.34,CASE,7)
        screen.box((x+5*s,y-3,5),(3,3,.77),MINT if s>0 else PINK,0,(0,0,45))
    screen.box((0,0,-3),(15,12,1),PINK,.32)
    m.add(screen,(0,12,-10),(-8,0,0))
    m.box((0,-1,1),(36,6,26),PINK,1.6)
    m.box((0,2,1),(32,.86,22),WINE,.38)
    for i in range(8):
        for j in range(4):
            m.box(((i-3.5)*3.69,3.2,(j-1.5)*4.73),(3,1.74,3.59),ICE if i<6 else LILAC,.28)


def maraca(m, ink):
    for s in BOTH:
        rattle=Model()
        rattle.lathe([(-22,2),(-21,3),(-18,2.9),(-8,1.7),(-4,3),(-1,6),
                      (3,9),(6,9.9),(9,10),(12,9.7),(16,8),(19,5),(21,0)],
                     [BARK,WOOD,OAK,BRASS,RED,WINE,GREEN,LIME,GOLD,RED,WINE,RED],16)
        for x,z in circle(10):
            bulb(rattle,9.9*x,7.3,9.9*z,.85,CREAM)
        m.add(rattle,(s*6,0,s*3.1), (0,0,-s*37))


def synth(m, ink):
    deck=Model()
    deck.box((0,0,0),(47,9,28),VIOLET,1.48)
    deck.box((0,4,0),(44,2,26),LILAC,.7)
    deck.box((0,5.2,4),(41,2,16),INK,.4)
    for i in range(14):
        x=(i-6.5)*2.79
        deck.box((x,6.1,4.31),(2.6,2.4,14.21),WHITE,.22)
        if i%7 not in (2,6):
            deck.box((x+1.36,7.4,1),(1.66,2.1,7.5),BLACK,.15)
    for i,c in enumerate((RED,GOLD,LIME,CYAN,BLUE,VIOLET,PINK)):
        puck(deck,(i-3)*5.73,6,-8,1.93,3.94,CASE,10)
        puck(deck,(i-3)*5.73,8,-8,1.74,1.13,c,10)
    for i in range(-3,4):
        deck.box((i*4,0,14.11),(2.6,1.87,.68),CYAN if i%2 else PINK)
    m.add(deck,rot=(27,0,0))


def build(m, index, ink):
    from school import pencilcase, envelope, backclock, lamp, sewing, printer3d, jewelbox, vinylpress
    builders = (
        press, cassettecam, furhat, wiretap, recorder, bustframe, passport, filmstrip, gamepad,
        driftwood, trident, sprinkler, dancepad, gavel, subtitles, maraca, synth,
        pencilcase, envelope, backclock, lamp, sewing, printer3d, jewelbox, vinylpress,
    )
    builders[index](m, ink)
