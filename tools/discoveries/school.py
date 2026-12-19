"""Workshop and desk prints, local indices 17–24 of the keepsakes2 pack."""
from math import cos, sin, tau
from mesh import Model
from showtime import arch, bulb, disc, puck, panel, feet, star
from figures import _carve as sweep

SIDES = (-1, 1)
INK, IRON, STEEL, SILVER = 0x170F28, 0x323346, 0x63718B, 0xCED9EA
PAPER, WHITE, WOOD, OAK = 0xFFF4D7, 0xFFFEFF, 0x814129, 0xCA8760
BRASS, GOLD, SUN = 0xBA6620, 0xFFBC21, 0xFFE581
RED, WINE, ROSE = 0xEF2543, 0x850D30, 0xF14298
CYAN, BLUE, LILAC = 0x55C4EF, 0x2351BA, 0x8464D3


def pencilcase(m, ink):
    # Folded yellow sheet metal with a curled lip. The open top exposes
    # individual pencils, including their hexagonal shafts and timber tips.
    m.box((0,-21,0),(25,4,23),WOOD,.74)
    for s in SIDES:
        m.box((s*11.5,-10,0),(2.4,25,23.7),0xD89425,.69)
        m.box((0,-10,s*11),(23.3,25.4,2.15),0xF6C343,.71)
        m.box((11.5*s,3,0),(3.4,3,26),BRASS,.48)
        m.box((0,3,11.5*s),(26.8,3.35,3.2),GOLD,.64)
        m.box((0,-20,11.6*s),(24,2.6,1.6),BRASS,.36)
    for x,z,h,a,c in ((-7,5,16,11,0xFF812C),(-5,-6,22,3,0x6451C6),
                      (0,6,12,-5,0x8EC036),(6,2,20,-17,ROSE),
                      (-1,-1,15,9,0x3298E7),(7,-6,16,-4,0xFFCF1F)):
        p=Model()
        puck(p,0,-5,0,2.41,19,c,6)
        p.rod((0,4,0),(0,9,0),2.53,PAPER,6,.77)
        p.rod((0,8.6,0),(0,11,0),.95,c,6,0)
        m.add(p,(x,h-8,z),(0,0,a))
    ruler=Model()
    ruler.box((0,0,0),(5,26,2),GOLD,.41)
    for j in range(10):
        panel(ruler,-1.6,1+1.15*j,1.04,1.8 if j%5==0 else 1,.44,WOOD)
    m.add(ruler,(2,9,-6),(0,0,-2))
    m.box((3,19,-5),(6,5.5,4.2),ROSE,.84)
    m.box((3,16.55,-5),(6.5,1.7,4.5),BRASS,.36)


def envelope(m, ink):
    sky, edge, fold = 0x93CEFF,0x557DBF,0x7FABEE
    # Back, bottom gusset and the raised triangular flap.
    m.box((0,-7,-4),(44,28,2.7),edge,.67)
    m.box((0,-20,0),(44,3,9),edge,.55)
    flap=Model()
    flap.poly([(-22,0),(0,19),(22,0)],-1.35,1.35,fold)
    flap.poly([(-19,1),(0,17),(19,1)],1.26,1.64,edge)
    m.add(flap,(0,6,-4),(-19,0,0))
    for j in range(3):
        paper=Model()
        paper.box((0,0,0),(36,29,1.14),0xFFECEA if j==2 else PAPER,.41)
        paper.box((0,3,.39),(34,21,.69),WHITE,.23)
        m.add(paper,(0,j*.84,-1.77+j*1.96),(0,0,6-j*3))
    for y,w in ((10,14),(6,13),(2,20)):
        panel(m,-13+w/2,y,3,w,.95,0xFAC2CD)
    for s in SIDES:
        m.box((s*21,-7,0),(2,28,8),fold,.55)
        m.poly([(s*22,7),(s*22,-20),(s*-1,-11)],3.4,5.2,edge)
        m.poly([(s*21,6),(s*21,-18),(s*2,-10)],5,5.69,sky)
    m.poly([(-22,-20),(-6,-4),(6,-4),(22,-20)],4.96,6.18,fold)
    m.poly([(-20,-20),(-5,-5),(5,-5),(20,-20)],5.8,6.51,sky)
    # Embossed heart stamp with gilt foil.
    for s in SIDES:
        disc(m,10+s*2.5,11,3.62,3.34,1.38,0xC82657,10)
    m.poly([(4.8,9.6),(10,3.2),(15.2,9.6)],3.48,4.47,RED)
    star(m,10,9.6,4.64,4)
    for s in SIDES:
        m.rod((s*21,-18,-5.3),(0,-6,-5.3),.43,sky,6)


def backclock(m, ink):
    case=0xDA2846
    disc(m,0,-3,0,18,12,case,24)
    m.ring((0,-3,5),18.7,15.8,5,RED,24)
    m.ring((0,-3,7.3),16.5,14.8,1.75,INK,24)
    disc(m,0,-3,6.6,15.15,1.9,0xFFFEE0,24)
    for i in range(12):
        a=tau*i/12
        m.box((13.28*sin(a),13.28*cos(a)-3,7.66),(1,2.1,.6),INK,rot=(0,0,-30*i))
    for x,y,z in [(-7,5,8.33),(8,-2,8.8)]:
        m.rod((0,-3,z),(x,y,z),.88,INK,6,.53)
    disc(m,0,-3,8.6,1.7,2,RED,10)
    disc(m,0,-3,-5.9,14.2,1.94,WINE,20)
    for x in (-6,6):
        disc(m,x,-6,-7.4,2.6,1.64,STEEL,10)
        m.box((x,-6,-8.66),(.9,4,1.4),SILVER,.24)
    for x in range(-6,7,2):
        panel(m,x,3,-6.91,1,5,INK)
    arch(m,0,14,0,13,1.25,2.5,IRON)
    puck(m,0,16,0,1.6,7,STEEL)
    puck(m,0,19,0,3.1,2,RED)
    for s in SIDES:
        m.rod((s*9,-15,0),(s*15,-22,0),1.72,IRON,8)
        bulb(m,s*15,-22,0,1.74,STEEL)
        bell=Model()
        bell.lathe([(-1,7),(0,7),(.7,6),(3,5.6),(5,4),(6,2)],
                   [INK,WINE,case,RED,0xFF6464],12)
        puck(bell,0,1,0,1.2,14,STEEL,8)
        bulb(bell,0,8,0,1.47,IRON)
        m.add(bell,(s*13,14,0),(0,0,-s*37))


def lamp(m, ink):
    yellow=0xFFD011
    m.lathe([(-26,14),(-24,15),(-22,13),(-19,11),(-18,9),(-18,4),(-15,4)],
            [IRON,BRASS,GOLD,yellow,SUN,BRASS],18)
    for z in (-2.5,2.5):
        for x,y,xx,yy in ((0,-15,11,4),(11,4,-3,18)):
            m.rod((x,y,z),(xx,yy,z),1.18,IRON,7)
    # The tension spring is a real helix between the lower struts.
    coils=[]
    for k in range(69):
        b=k/68
        a=tau*k/6
        coils.append((1+8.5*b+.89*cos(a),-14+16*b-.47*cos(a),1.14*sin(a),.28))
    sweep(m,coils,STEEL,5,ref=(1,0,0))
    for x,y in ((0,-15),(11,4),(-3,18)):
        disc(m,x,y,0,3.4,7.6,yellow,10)
        disc(m,x,y,0,1.67,8.6,INK,10)
        disc(m,x,y,0,.94,9.4,SILVER,8)
    # Brass cap and hollow bell aim down and to the left.
    hood=Model()
    hood.lathe([(-4,3),(-3,4),(3,4),(4,6),(10,9),(12,10),
                (13,10),(13,8.6),(11,8),(5,4.4),(4,3)],
               [BRASS,yellow,BRASS,yellow,yellow,GOLD,SUN,0xFFF3B1,PAPER,SILVER],16)
    hood.ball((0,10,0),(4.28,4.8,4.28),WHITE,10,6)
    m.add(hood,(-5,18,0),(30,0,129))


def spokes(m,x,y,z,r,c):
    m.ring((x,y,z),r,.76*r,2.64,c,20)
    m.ring((x,y,z),.95*r,.85*r,3.14,STEEL,20)
    for j in range(3):
        m.box((x,y,z),(1.64*r,1.65,1.6),c,rot=(0,0,60*j))
    disc(m,x,y,z,.22*r,3.7,c,10)
    disc(m,x,y,z,.14*r,4.36,STEEL,8)


def sewing(m, ink):
    jade, green, mint = 0x45B7B8,0x2E7474,0x9DECEF
    m.box((0,-15,0),(50,10,21),WOOD,1.2)
    m.box((0,-10.5,0),(51,2.6,22),OAK,.63)
    feet(m,20,-20,7,4,2,WOOD)
    for s in SIDES:
        panel(m,0,-15,10.55*s,44,5,0xAC745C)
        for j in (-15,1,15):
            disc(m,j,-15,10.85*s,.7,1.3,WOOD,6)
    m.box((10,-8.5,0),(15,3,14),green,.92)
    m.box((10,2,0),(12,21,11),jade,2)
    m.box((0,11,0),(34,9,11),jade,2.5)
    m.box((-13,9,0),(8,17,11.7),jade,2.47)
    panel(m,-14,10,5.81,1.3,10,mint)
    for s in SIDES:
        panel(m,4,12,s*5.5,17,.95,mint)
        disc(m,10,1,5.6*s,2.88,1.24,green,12)
        disc(m,10,1,6.19*s,1.76,1.27,SILVER,8)
    # Flywheel on the shaft, needle, presser foot, bobbin and thread guide.
    wheel=Model()
    spokes(wheel,0,0,0,7.4,green)
    m.add(wheel,(19,11,0),(0,90,0))
    m.rod((14,11,0),(22,11,0),1.91,STEEL,8)
    puck(m,-13,-2,0,1.14,9,IRON,8)
    puck(m,-13,-5,0,.46,8,SILVER,8)
    m.box((-13,-8,0),(6,.88,5),SILVER,.28)
    m.box((-14,-9.2,0),(12,.44,9),STEEL)
    m.box((-18,-8.87,0),(6,.35,8),GOLD)
    puck(m,7,19,0,3,8,ROSE,12)
    for y in (15.7,22.7):
        puck(m,7,y,0,3.64,1.38,GOLD,12)
    puck(m,-13,18,0,.77,6,STEEL,7)
    bulb(m,-13,21,0,1.52,SILVER)
    m.path([(7,21,2),(-13,21,0),(-16,16,4),(-16,8,5.8)],.25,ROSE,5)


def printer3d(m, ink):
    # A gantry with depth on all four sides and visible lift screws.
    m.box((0,-19,0),(38,6,33),IRON,1.24)
    m.box((0,-16,0),(37,3,32),STEEL,.78)
    m.box((0,-14,0),(30,2,25),BLUE,.44)
    m.box((0,-12.9,0),(28,.65,23),CYAN)
    for s in SIDES:
        for t in SIDES:
            m.box((17*s,0,14*t),(3.2,36,3.4),IRON,.52)
            m.box((17*s,18,14*t),(4.62,4.44,4.71),STEEL,.55)
            panel(m,17*s,0,15.7*t,1.12,32,0x5689BE)
        m.box((0,18,14*s),(34,3,3.4),IRON,.46)
        m.box((17*s,18,0),(3.1,3,30),IRON,.42)
        puck(m,s*13,1,-13,.8,34,SILVER,8)
        m.box((s*15,8,0),(3.6,3.3,31),STEEL,.57)
    panel(m,-4,-19,16.53,11,3.6,INK)
    panel(m,-4,-19,16.95,8,2.35,CYAN)
    for x in (6,10):
        disc(m,x,-19,16.7,1.16,1.32,SILVER,8)
    m.rod((-16,8,0),(16,8,0),1.31,SILVER,8)
    m.box((0,7,0),(7,8,7),IRON,.71)
    disc(m,0,7,3.46,2.65,1.4,INK,12)
    disc(m,0,7,4,1.43,.84,STEEL,8)
    m.rod((0,3,0),(0,.7,0),2,BRASS,8,.46)
    # Filament feeds from the side reel through a guide and into the head.
    spool=Model()
    for s in SIDES:
        spool.ring((0,0,s*3.3),7.5,1.6,1.32,BLUE,16)
    spool.ring((0,0,0),6.4,1.5,6,CYAN,16)
    m.add(spool,(20,12,1),(0,90,0))
    m.rod((15,12,1),(25,12,1),1.2,INK)
    sweep(m,[(20,18,1,.43),(18,23,0,.42),(12,25,0,.37),
             (5,23,0,.43),(0,17,0,.37),(0,11,0,.4)],BLUE,6)
    # Tiny red tugboat with a hollow wheelhouse.
    m.poly([(-11,-8),(-7,-12.7),(7,-12.7),(11,-8)],-4.5,4.5,WINE)
    m.box((0,-8,0),(22,2,9.6),RED,.56)
    for s in SIDES:
        m.box((s*3,-5,0),(2,7,6),RED,.38)
        disc(m,s*6,-10,4.51,.85,.54,SILVER,8)
    m.box((0,-2,0),(10,2,7),0xFA4C42,.37)
    puck(m,0,-.23,0,1.64,2.5,RED,8)


def jewelbox(out, ink):
    m=Model()
    velvet, lining=0xB52772,0xFC66C5
    m.box((0,-14,0),(35,5,26),WOOD,.77)
    feet(m,14,-17,10,4,4,WOOD)
    m.box((0,-10,0),(32,5,24),velvet,.87)
    for s in SIDES:
        m.box((16*s,-9,0),(4,13,27),WOOD,.64)
        m.box((16*s,-2.5,0),(4.65,1.55,27.5),OAK,.52)
        m.box((0,-9,12*s),(31,13,3.75),WOOD,.65)
        m.box((0,-2.5,12*s),(31,1.47,4.25),OAK,.36)
        panel(m,0,-10,s*13.81,25,6,0xA9613B)
        m.box((13.8*s,-5,0),(2,5,20),lining,.62)
        m.rod((s*11,-2,-12),(s*15,-2,-12),1.8,GOLD)
    m.box((0,-4,14),(6,7,2.4),GOLD,.51)
    disc(m,0,-4,15.1,1.23,1.25,BRASS,10)
    lid=Model()
    lid.box((0,12,0),(36,25,4),WOOD,.8)
    lid.box((0,12,2),(32,21,2.3),velvet,.96)
    lid.box((0,12,-2),(30,19,1.4),OAK,.67)
    lid.box((0,12,-2.8),(26,16,.66),WOOD)
    lid.box((0,25,0),(5,3,4.4),GOLD,.63)
    m.add(lid,(0,-2,-12),(-17,0,0))
    m.rod((-13,-1,-7),(13,-1,-7),3.4,lining,12)
    # Gold dancer pirouetting on a turned music-box spindle.
    puck(m,0,-6,1,7.2,4,0x7E2453)
    puck(m,0,-3,1,6.5,2,GOLD)
    m.rod((0,-3,1),(0,5,1),.74,GOLD)
    m.rod((0,3,1),(5,0,1),.98,BRASS,8,.52)
    m.rod((5,0,1),(8,1,1),.54,BRASS,8,.22)
    m.rod((0,2,1),(0,5,1),5.6,GOLD,12,1.45)
    m.rod((0,5,1),(0,9,1),1.28,BRASS,10,2.22)
    bulb(m,0,11,1,2.38,GOLD)
    bulb(m,-1,13,1,1.39,BRASS)
    sweep(m,[(-1,9,1,.83),(-5,12,1,.61),(-3,16,1,.53),(0,17,1,.3)],SUN)
    sweep(m,[(1,9,1,.85),(5,8,1,.62),(9,11,1,.28)],SUN)
    out.add(m,rot=(9,0,0))


def vinylpress(out, ink):
    m=Model()
    timber=0x69361B
    feet(m,14,-20,12,4.8,7,timber)
    m.box((0,-17,0),(35,4,30),WOOD,.77)
    m.box((0,-14.8,0),(33,1.74,28),OAK,.51)
    for s in SIDES:
        for z in (-11,11):
            m.box((14*s,-3,z),(3.35,27,4),timber,.57)
            m.box((14*s,10,z),(4.5,3,4.8),OAK,.56)
        m.box((14*s,2,0),(4,5,26),WOOD,.54)
        m.box((14*s,-11,0),(4,3,23),WOOD,.4)
    m.box((0,-7,2),(25,2,27),BRASS,.46)
    m.box((0,-6,2),(22,1.4,26),PAPER,.47)
    for j in range(4):
        m.box((0,-5.23,12-2*j),(14-1.5*j,.32,.65),timber)
    # Working rollers, curved stock and a six spoke handwheel on the right.
    for z in (-6,3):
        m.rod((-13,0,z),(13,0,z),4,IRON,16)
    m.rod((-14,10,0),(14,10,0),8,WOOD,16)
    m.rod((-12,10,0),(12,10,0),8.55,PAPER,18)
    m.rod((-16,10,0),(20,10,0),1.67,INK,10)
    for s in SIDES:
        m.rod((12*s,10,0),(16*s,10,0),3,STEEL,12)
    m.box((0,5.5,8.7),(23,10,.88),PAPER,.24,(-5,0,0))
    wheel=Model()
    spokes(wheel,0,0,0,12.5,IRON)
    disc(wheel,9,0,3,1.34,6,WOOD,8)
    m.add(wheel,(18,10,0),(0,90,0))
    out.add(m,rot=(0,-14,0))
