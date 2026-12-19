"""Showtime. Twenty-five original painted miniatures, front +Z, up +Y."""
from math import cos, sin, tau
from mesh import Model
from figures import _carve
from finish import stamp

BOTH = (-1, 1)
INK, CASE, STEEL, RIM = 0x161327, 0x333251, 0x747998, 0xCEDBE8
COPPER, BRASS, GOLD, SUN = 0x934019, 0xDF7814, 0xFFBA19, 0xFFED72
WINE, RED, PINK, CREAM = 0x701D39, 0xEF2849, 0xFF799C, 0xFFF5D9
OAK, WOOD, BARK = 0xE59942, 0x934930, 0x492328
BLUE, CYAN, ICE = 0x1761CC, 0x2FD7ED, 0xC2FFF9


def disc(m, x, y, z, r, d, c, n=16):
    m.rod((x, y, z-d/2), (x, y, z+d/2), r, c, n)


def puck(m, x, y, z, r, h, c, n=16):
    m.rod((x, y-h/2, z), (x, y+h/2, z), r, c, n)


def bulb(m, x, y, z, r, c):
    m.ball((x,y,z), (r,)*3, c, 8, 4)


def feet(m, x, y, z, w, h, c=INK):
    for s in BOTH:
        for t in BOTH:
            m.box((s*x,y,t*z), (w,h,w), c, min(w,h)*.21)


def panel(m, x, y, z, w, h, c):
    m.box((x,y,z), (w,h,.6), c)


def driver(m, x, y, z, r, edge=STEEL):
    # Rolled surround, sloping cone, dust cap.
    cone = Model()
    cone.lathe([(0,r),(.18*r,r),(.24*r,.89*r),(.24*r,.76*r),(.18*r,.69*r),
                (.07*r,.41*r),(.31*r,.32*r),(.35*r,.2*r)],
               [INK,edge,CASE,INK,0x59557A,CASE,STEEL], 16)
    m.add(cone,(x,y,z),(90,0,0))


def boombox(m, ink):
    mint, teal = 0x6AE0D2, 0x14637C
    m.box((0,0,0),(52,30,17),teal,1.5)
    m.box((0,0,6),(51,29,8),mint,1.1)
    for s in BOTH:
        driver(m,s*15,-5,9.8,8.9)
        driver(m,s*19,8,9.9,3.35)
        m.box((22*s,17,2),(3.5,12,4),RIM,.65)
        m.box((22*s,22,2),(4,4,4.5),0x979ABD,.7)
        for z in range(-5,5,2):
            m.box((26*s,4,z),(.5,11,1),INK)
    m.box((0,22,2),(43,3.6,4),CASE,.75)
    m.box((0,22.5,4),(38,1,.4),STEEL)
    m.box((0,8,10),(24,6.5,2),teal,.55)
    stamp(m,ink,(0,8,11.1),22,5,(18,25,40,30))
    panel(m,0,-7,10.2,8,6,teal)
    m.box((0,-7,11),(7.6,4,2),GOLD,.4)
    for x in (-2.1,2.1):
        disc(m,x,.1,11,1.9,2.7,GOLD,10)
    for j in range(7):
        m.box((4*j-12,15,4),(3,1.8,3),RED if j==0 else CASE,.35)
    puck(m,-19,15,0,3,2.7,GOLD)
    panel(m,0,-8,-8.6,32,9,CASE)
    panel(m,0,-6,-9,8,1,RIM)
    for j in range(5):
        panel(m,0,2+2*j,-8.5,38,1,INK)


def guitar(m, ink):
    # The lower bout, waist and cutaways roll over into the back.
    a=Model()
    body=[(0,-15),(7,-15),(11,-13),(13,-9),(12,-3),(9,3),(9,7),
          (12,12),(12,14),(10,13),(7,10),(3,9),(0,10),(-4,9),(-7,11),
          (-8,15),(-7,18),(-9,18),(-12,15),(-12,11),(-9,4),(-10,1),
          (-13,-5),(-13,-10),(-11,-13),(-7,-15)]
    def rim(scale,z):
        return [(x*scale,y*scale,z) for x,y in body]
    rings=[rim(.92,-3),rim(1,-2),rim(1,2),rim(.94,3)]
    a.face(rings[0][::-1],0x9F0A05)
    for p,q,c in zip(rings,rings[1:],(0x7E0A15,0xA20B07,0xF83418)):
        a.bridge(p,q,c)
    a.face(rings[-1],0xB10C06)
    a.box((0,23,1),(5,35,3.8),0x521006,.65)
    panel(a,0,23,3,4.8,34,0x330802)
    a.box((0,44,1),(5.6,11,3.5),0xA10A05,1,(0,0,-12))
    for j in range(6):
        a.rod((-3.6,39+j*1.7,1),(3.6,39+j*1.7,1),.5,RIM,6)
        bulb(a,3.6,39+j*1.7,1,.74,STEEL)
    for j in range(13):
        panel(a,0,10+j*2.2,3.25,4.75,.34,OAK)
    a.poly([(-6,-5),(-5,10),(0,8),(6,9),(5,5),(9,-5),(3,-4),(-1,-6)],2.9,3.5,CREAM)
    for y in (-6,-1,6):
        a.box((0,y,3.7),(7,1.8,1),INK,.3)
    for x in (-1.5,-.5,.5,1.5):
        a.rod((x,-6,4.3),(x,43,3.2),.15,RIM,5)
    for x,y in ((6,-2),(8,-5),(7,-9)):
        disc(a,x,y,4,1,1.6,STEEL,8)
    panel(a,0,-3,-3,9,13,0x651019)
    panel(a,0,-6,-3.5,5,1,RIM)
    m.add(a,(-10,-11,0),(0,0,-43))


def gramophone(m, ink):
    # Mahogany soundbox, platter, record label and pickup arm.
    for y,w,h,c in ((-22,33,3,BARK),(-18,30,7,0x703842),(-14,34,3,BARK),(-13,33,1.7,WOOD)):
        m.box((0,y,0),(w,h,w*.86),c,.55)
    feet(m,12,-24,10,4,2,WOOD)
    for s in BOTH:
        panel(m,0,-18,s*13,21,4,BARK)
        for x in range(-8,9,4):
            panel(m,x,-18,s*13.4,2,3,COPPER)
    puck(m,0,-12,0,13,1.6,RIM,24)
    puck(m,0,-11,0,12.7,.8,INK,24)
    puck(m,0,-10.6,0,4,.5,RED)
    puck(m,0,-10,0,.8,1.5,RIM)
    m.path([(12,-12,-8),(12,-7,-8),(11,-6,0),(7,-8,4)],.7,RIM)
    m.box((7,-9,4),(3,2.8,3),INK,.6)
    _carve(m,[(12,-12,-9,2),(14,-7,-9,2),(14,-3,-8,2),(12,1,-7,2),
              (5,6,-6,2.3),(2,8,-4,2.8)],BRASS,10,streak=SUN)
    # Hammered flutes and scalloped lip around a genuine hollow throat.
    horn=Model()
    def row(y,r,w):
        return [((r+w*(i%2))*cos(i*tau/20),y,-(r+w*(i%2))*sin(i*tau/20))
                for i in range(20)]
    rings=[row(*line) for line in [(0,2.7,0),(3,3.1,.25),(9,6,.9),(13,12,2),
                                    (14,14,2),(15,14,2),(15,12.8,2),(12,9,1),
                                    (8,4.4,.7),(2,1.8,0)]]
    for i,c in enumerate((GOLD,BRASS,0xD8762B,GOLD,SUN,GOLD,BRASS,COPPER,BARK)):
        horn.bridge(rings[i],rings[i+1],c)
    horn.face(rings[-1],INK)
    for j in range(0,20,2):
        for k in (2,3,6,7):
            horn.rod(rings[k][j],rings[k+1][j],.38,COPPER,5)
    m.add(horn,(3,8,-5),(40,0,60))


def drums(m, ink):
    berry=0xFB4066
    def drum(r,d):
        a=Model()
        puck(a,0,0,0,r,d,0xA20C41)
        for s in BOTH:
            puck(a,0,s*d/2,0,r+.55,1.15,0xAB9CB5)
            puck(a,0,s*(d/2+.53),0,r-.8,.5,berry)
            puck(a,-r*.35,s*(d/2+.8),r*.35,r*.19,.32,0xFFE087,9)
        for j in range(6):
            t=j*tau/6
            puck(a,r*cos(t),0,r*sin(t),.52,d+.6,STEEL,6)
        return a
    m.add(drum(10.5,14),(0,-8,2),(90,0,0))
    for s in BOTH:
        m.add(drum(5.8,7),(s*7,7,1),(20,0,-s*9))
        m.rod((0,1,0),(s*7,5,0),.95,STEEL)
        m.rod((s*9,-12,3),(s*12,-19,7),.7,RIM)
        x,y=s*16,14-s
        puck(m,x,(y-16)/2,-5,.65,y+20,STEEL,8)
        for i in range(3):
            a=tau*i/3
            m.rod((x,-12,-5),(x+5*cos(a),-19,5*sin(a)-5),.57,STEEL,6)
        plate=Model()
        plate.lathe([(-.4,8),(.25,8),(.8,3),(1.8,1.8),(1.9,.7)],
                    [BRASS,GOLD,SUN,GOLD],14)
        m.add(plate,(x,y,-5),(0,0,5*s))
        bulb(m,x,y+2,-5,.85,INK)


def keys(m,n,x,y,z,w,d):
    dx=w/n
    for j in range(n):
        a=x+dx*(j-(n-1)/2)
        m.box((a,y,z),(.94*dx,1.45,d),CREAM)
        if j+1<n and j%7 not in (2,6):
            m.box((a+dx/2,y+.8,z-d*.18),(.53*dx,1.2,.59*d),INK)


def piano(m, ink):
    # A curved grand, with the raised lid hinging on the straight side.
    outline=[(-18,11),(18,11),(18,-17),(15,-22),(9,-24),(4,-23),
             (0,-20),(-5,-10),(-9,-6),(-16,-3),(-18,0)]
    def slab(y,h,c):
        a=Model()
        a.poly([(x,-z) for x,z in outline],y,y+h,c)
        m.add(a,rot=(-90,0,0))
    slab(-3,7,0x171520)
    slab(3.8,.7,GOLD)
    slab(4.3,.5,CASE)
    for i in range(11):
        x=i*2-7
        m.rod((x,4.87,9),(x,4.87,-4-i*1.46),.22,GOLD,5)
    for x,z in [(-15,10),(15,10),(10,-17)]:
        m.rod((x,-19,z),(x,-2,z),1.2,INK,8,2.2)
        puck(m,x,-19,z,1.5,3,GOLD,8)
        bulb(m,x,-21,z,1.3,BRASS)
    m.box((0,-3,13),(37,2,10),INK,.6)
    keys(m,21,0,-1.5,14,32,7)
    for s in BOTH:
        m.box((s*17.4,-1,13),(2.5,6,9),INK,.6)
        m.box((s*2,-10,7),(1.3,13,1.5),CASE)
    m.box((0,-16,7),(9,2,3),BRASS,.5)
    for x in (-3,0,3):
        m.box((x,-17,9),(1.55,1,6),GOLD,.4)
    m.box((0,7,6),(20,9,1.3),0x353341,.5,(-15,0,0))
    panel(m,0,1.5,11.2,5,1.25,GOLD)
    lid=Model()
    for y,c in [(0,GOLD),(.65,INK)]:
        lid.poly([(x-18,-z) for x,z in outline],y,y+.77,c)
    m.add(lid,(18,5,0),(-90,0,-50))
    m.rod((-11,4,1),(-2.3,29,1),.65,STEEL,8)


def arch(m,x,y,z,r,w,d,c,n=16):
    """Round crossbar with a rectangular section above two uprights."""
    def loop(j):
        t=tau*j/(2*n)
        return [(x+b*cos(t),y+b*sin(t),z+k*d/2)
                for b,k in ((r,1),(r,-1),(r-w,-1),(r-w,1))]
    m.face(loop(0)[::-1],c)
    for j in range(n):
        m.bridge(loop(j),loop(j+1),c)
    m.face(loop(n),c)


def headphones(out, ink):
    m=Model()
    plum, velvet, orange=0x54295F,0x281D36,0xF7651D
    arch(m,0,5,0,19,3.4,11,plum)
    arch(m,0,5,0,16,1.5,11.3,orange)
    arch(m,0,5,0,19.35,1.1,8,0xB173A6)
    for s in BOTH:
        m.box((s*17,3,0),(5.3,8,8),velvet,.6)
        m.box((s*17,-2,0),(3,7,5),STEEL,.5)
        cup=Model()
        # Soft circumaural cushions around the orange mesh inserts.
        for z,r,d,c in [(-3,10,6,plum),(-5.6,8,3,velvet),(-7,6.5,2,0x61416D),
                        (0,10.3,2,0x9A5099),(1.6,10.5,2,INK),(3,8,1,orange)]:
            disc(cup,0,0,z,r,d,c,18)
        for z,r,b in ((4,10,5.8),(5.7,9.4,6.2)):
            cup.ring((0,0,z),r,b,2.6,velvet,18)
        cup.box((0,7,-6),(5,12,3),plum,.6)
        disc(cup,0,10,-7.5,1.1,1,RIM,8)
        for p in cup.points:
            p[1]*=1.17
        m.add(cup,(16*s,-11,0),(0,-90*s+8,6*s))
    out.add(m,rot=(0,54,0))


def jukebox(m, ink):
    ruby, mint=0xBC0D36,0x0FD1BD
    m.box((0,-8,0),(37,37,22),ruby,2)
    disc(m,0,9,0,18,21,ruby,28)
    disc(m,0,9,10,14,4,INK,24)
    disc(m,0,9,12,9,2,0x475783,20)
    m.ring((0,9,13),7,4,1.3,STEEL,18)
    disc(m,0,9,13,3.8,2,BRASS)
    for r,w,z,c in ((18.5,5,11,GOLD),(18,1.8,13.2,SUN),(14,1,13,CREAM)):
        arch(m,0,9,z,r,w,2.7,c,20)
    m.box((0,-26,0),(39,4,24),CASE,.7)
    for s in BOTH:
        x=s*16
        m.box((x,-7,11),(5.5,33,5.5),GOLD,.75)
        m.box((x,-6,13),(3.8,24,2),mint,.5)
        m.box((x-1,-6,14),(.8,21,.4),ICE)
        for y in (10,6,-17,-25):
            m.box((x,y,12),(7.5,2.6,6),CASE,.5)
            panel(m,x,y,15.2,6,1,RIM)
        m.box((s*18.5,-10,0),(1,24,4),WINE)
    m.box((0,8,13),(21,8,4),CASE,.8)
    stamp(m,ink,(0,8,15.15),18.4,6,(20,20,38,26))
    m.box((0,-7,11),(16,21,4),INK,1.5)
    m.box((0,-7,13),(13.5,18,2.2),GOLD,.7)
    stamp(m,ink,(0,-7,14.25),10,16,(25,32,35,48))
    for s in BOTH:
        m.box((s*6.8,-7,14),(1.7,15,1.6),SUN,.6)
    m.box((0,25,12),(8,6,5),INK,.8)
    stamp(m,ink,(0,25,14.65),7,5,(26,4,34,10))
    panel(m,0,-6,-11.2,23,27,WINE)
    for y in range(-14,5,3):
        panel(m,0,y,-11.5,15,1,INK)


def sax(m, ink):
    _carve(m,[(-11,25,0,1.45),(-4,23,0,1.3),(3,20,0,1.4),(5,17,0,1.5),
              (-3,-14,0,3.2),(-4,-18,0,3.4),(-2,-22,0,3.6),(3,-23,0,3.6),
              (7,-20,0,3.8),(9,-13,0,4)],GOLD,12,streak=SUN)
    m.rod((-15,26,0),(-7,24,0),.85,INK,8,2)
    m.rod((-9,24.6,0),(-7,24,0),2.15,BRASS,8)
    bell=Model()
    bell.lathe([(-4,3.9),(2,4.3),(7,6.8),(8,7.7),(9,7.7),
                (9,6.3),(6,4.9),(0,2.9),(-1,2.6)],
               [GOLD,GOLD,BRASS,SUN,GOLD,COPPER,BARK,INK],16)
    m.add(bell,(10,-10,0),(28,0,-26))
    for s in BOTH:
        m.rod((4,14,s*2),(-4,-16,s*3),.52,BRASS,6)
        for j in range(10):
            x,y=4-j*.8,12-j*3
            m.rod((x,y,0),(x+1.2,y,s*4),.6,BRASS,7)
            disc(m,x+1.2,y,s*4.05,1.4,.9,BRASS,10)
            disc(m,x+1.2,y,s*4.6,1,.48,CREAM,10)
    _carve(m,[(-4,-14,-3,.6),(0,-15,-5,.6),(7,-12,-4,.6)],BRASS)


def accordion(m, ink):
    cherry, edge=0xC8285F,0xFA568A
    # Alternating peaks and valleys run around all four sides of the bellows.
    def fold(i):
        y,z=(15.5,11) if i%2 else (13,8)
        return [(i*1.6-7.2,a*y,b*z) for a,b in [(1,1),(-1,1),(-1,-1),(1,-1)]]
    for i in range(9):
        m.bridge(fold(i),fold(i+1),0x494752 if i%2 else INK)
        if i%2:
            m.box((i*1.6-7.2,0,0),(.56,31.3,22.3),RIM)
    for s in BOTH:
        x=s*13.1
        m.box((x,0,0),(12.6,35,22),cherry,2)
        m.box((x,0,10),(12,32,4),WINE,1)
        for j in BOTH:
            m.box((x,15*j,11),(12,2,3),edge,.55)
        _carve(m,[(x,13,-7,1.2),(x-s*5,11,-14,1.3),(x-s*7,0,-17,1.5),
                  (x-s*4,-12,-13,1.3),(x,-13,-7,1.2)],BARK)
    k=Model()
    keys(k,14,0,0,0,27,9)
    m.add(k,(-13.1,0,12),(90,0,90))
    for y in range(-11,13,4):
        for j in range(3):
            disc(m,10+j*3,y+(j%2),12.6,.98,1.5,CREAM,8)
    for j in range(-3,4):
        m.box((19.4,j*3,0),(.55,1.5,10),WINE)
    _carve(m,[(18,12,0,2.3),(23,8,0,2),(24,0,0,2),(23,-8,0,2),(18,-12,0,2.3)],INK,8)


def microphone(m, ink):
    gray, shell=0x6B637A,0xBEB9CE
    m.lathe([(-27,12),(-26,15),(-24,15),(-22,13),(-21,11),(-21,6),
             (-20,5),(-19,3),(-14,3)], [WINE,RED,PINK,RED,RED,STEEL,RIM,STEEL])
    _carve(m,[(-13,2,0,1.4),(-13,-8,0,1.4),(-9,-13,0,1.5),(-4,-15,0,1.5),
              (4,-15,0,1.5),(9,-13,0,1.5),(13,-8,0,1.4),(13,2,0,1.4)],STEEL,8,streak=RIM)
    for s in BOTH:
        m.rod((s*9,1,0),(s*16,1,0),2,gray)
        m.rod((s*11,1,0),(s*14,1,0),3,RED)
    head=Model()
    head.lathe([(-10,2),(-9,6),(-6,9),(0,10),(2,10),(2,9),
                (17,9),(17,10),(19,10),(23,9),(26,6),(27,3)],
               [WINE,RED,RED,shell,shell,INK,shell,shell,gray,gray,shell],16)
    for y in range(3,17,3):
        puck(head,0,y,0,10,1.25,shell)
    for j in range(8):
        t=tau*j/8
        head.box((9.4*cos(t),10,9.4*sin(t)),(1.55,17,1.55),shell,.25)
        _carve(head,[(10*cos(t),19,10*sin(t),.6),(8.7*cos(t),23,8.7*sin(t),.65),
                     (5.7*cos(t),26,5.7*sin(t),.55)],INK)
    m.add(head,(0,1,0),(-7,0,0))


def clapper(m, ink):
    charcoal, chalk = 0x242221,0xFFFCF8
    m.box((1,-11,0),(40,26,4.8),charcoal,1.1)
    m.box((1,-11,0),(37.8,23.5,5.2),0x474243,.6)
    stamp(m,ink,(1,-11,2.75),36,22,(13,32,51,54))
    for y in (-5,-11,-17):
        panel(m,-12,y,-2.65,5,1.8,chalk)
        panel(m,6,y,-2.65,22,.9,RIM)
    # Two separately hinged clapper sticks and diagonal bands over all faces.
    def stick(opened):
        a=Model()
        a.box((19,0,0),(42,6.3,5.7),0x191717,.6)
        for j in (7,18,29):
            d=4 if opened else -4
            a.poly([(j,-3.08),(j+5,-3.08),(j+5+d,3.08),(j+d,3.08)],-3,3,chalk)
        m.add(a,(-18,11 if opened else 5,0),(0,0,12 if opened else 0))
    stick(False)
    stick(True)
    for s in BOTH:
        m.box((-18,5,s*3.25),(6,16,1.3),STEEL,.4)
        for y in (1,11):
            disc(m,-18,y,s*3.9,1.63,1,RIM,10)
            disc(m,-18,y,s*4.4,.7,.65,INK,6)


def projector(m, ink):
    teal, dark = 0x428292,0x153448
    m.box((0,-6,0),(24,19,18),dark,1.5)
    m.box((-1,-6,7),(21,18,6),teal,.9)
    m.box((-1,-6,10),(12,9,2),BARK,.5)
    stamp(m,ink,(-1,-6,11.15),10.5,8,(20,32,31,40))
    for s in BOTH:
        # The two open reels stand proud of the body on separate axles.
        x,y=s*10,14
        m.rod((s*5,0,-5),(x,y,-5),2.1,dark,7)
        disc(m,x,y,0,2.3,14,CASE)
        m.ring((x,y,0),9,7.9,8,INK,20)
        for k in BOTH:
            z=k*4.3
            m.ring((x,y,z),9.8,8,1.6,0x9DACC6,20)
            for j in range(3):
                m.box((x,y,z),(1.6,17.2,1.2),STEEL,rot=(0,0,60*j+12*s))
            disc(m,x,y,k*5.5,2.4,2,RIM,12)
            disc(m,x,y,k*6.6,1.1,1,INK,8)
        m.rod((s*4,-14,0),(s*11,-22,-5),1.2,STEEL,8)
        bulb(m,s*11,-22,-5,1.7,OAK)
    m.rod((0,-14,1),(0,-22,10),1.45,STEEL,8)
    puck(m,0,-22,10,2.4,2,OAK)
    # Recessed lens, an aperture ring and a crank to wind the film.
    lens=Model()
    lens.lathe([(0,5),(3,5),(3,3.8),(9,3.8),(11,6),(13,6),(13,4.7),(11,4.5)],
               [BARK,COPPER,0xD0AD75,OAK,0xD9BB84,BARK,INK])
    puck(lens,0,11,0,3.5,.55,0x231E3A)
    bulb(lens,1.5,11.5,1.2,.6,ICE)
    m.add(lens,(11,-4,0),(15,0,-90))
    m.rod((-10,-7,0),(-16,-7,0),1.4,BRASS,8)
    m.rod((-16,-7,0),(-16,-12,5),.85,STEEL,8)
    m.rod((-15,-12,5),(-19,-12,5),1.4,CASE,8)
    for y in range(-11,1,2):
        panel(m,0,y,-9,15,1,INK)


def mask(m, ink):
    violet, deep = 0x7D0BE0,0x330951
    # Curve two open eye sockets back around the temples. The front and
    # back outlines and eye rims all follow the same facial curvature.
    for s in BOTH:
        def loop(outer,depth):
            pts=[]
            for j in range(20):
                t=tau*j/20*s
                x=(10.6+(11 if outer else 6.6)*cos(t))*s
                y=-9+(.21*(abs(x)-10))+(11 if outer else 4.3)*sin(t)
                if outer and y>-8:
                    y+=4.6*sin(t)**2
                pts.append((x,y,8-.032*x*x+depth))
            return pts
        a,b,c,d=loop(True,0),loop(True,3),loop(False,3),loop(False,0)
        m.bridge(a,b,GOLD)
        m.bridge(b,c,violet)
        m.bridge(c,d,BRASS)
        m.bridge(d,a,deep)
        for ring in (b,c):
            for i,p in enumerate(ring):
                m.rod(p,ring[i-1],.71,GOLD,6)
        # Individually tapered peacock feathers.
        plume=Model()
        h=26 if s>0 else 19
        _carve(plume,[(0,0,0,.7),(0,5,0,1.3),(0,h*.5,0,4.6),
                      (0,h*.7,0,6),(0,h,0,.45)],0x10BD65,8,streak=0x08664C)
        for j in range(3):
            for k in BOTH:
                plume.rod((0,4+j*2,1),(k*(4+j),9+j*2,1),.85,0x046F49,6,.18)
        for z,r,c in ((4,4,GOLD),(5.2,2.4,BLUE),(6.1,1,ICE)):
            plume.ball((0,h*.68,z),(r,1.2*r,1.3),c,10,6)
        m.add(plume,(19*s,-6,-4),(-9,0,-s*14))
    m.ball((0,-6,9),(5,11,3),violet,10,6)
    m.ball((0,-3,11),(4,6,2.5),GOLD,8,4)
    m.ball((0,-3,13),(3,4.5,2.7),0x14D573,6,4)
    bulb(m,-1,-1,15,1,CREAM)


def trophy(m, ink):
    # A five-finger catch on a turned brass stem.
    m.box((0,-24,0),(25,8,21),INK,1)
    m.box((0,-20,0),(24,2,20),0x543235,.65)
    m.box((0,-24,10.5),(16,4,1),GOLD,.35)
    m.lathe([(-19.5,9),(-18,9),(-17,7),(-16,7),(-13,3),(-10,2.7),(-7,6)],
            [BRASS,GOLD,SUN,GOLD,BRASS,GOLD],16)
    m.ball((0,0,-3),(11,11,6),BRASS,12,8)
    m.ball((0,-5,0),(7,5,6),GOLD)
    for i in range(4):
        x=5*i-6
        y=22-abs(i-1)*2
        _carve(m,[(x*.7,1,-5,4),(x,11,-6,3.65),(x,y-3,-4,3.4),
                  (x*.95,y,0,3),(x*.88,y,3,1.1)],GOLD,8,streak=SUN)
    _carve(m,[(-4,-4,1,4),(-10,6,2,3.7),(-12,12,3,3),
              (-10,17,4,2.6),(-9,18,4,.85)],GOLD,9,streak=SUN)
    for s in BOTH:
        _carve(m,[(s*2,-6,4,1.6),(s*9,3,5,1.6),(s*11,11,3,1.3)],GOLD)
    m.ball((0,10,4),(9,9,9),CREAM,16,10)
    for s in BOTH:
        points=[]
        for j in range(-7,8):
            x,y=j,s*(3.4+.046*j*j)
            z=4+(81-x*x-y*y)**.5
            points.append((x,10+y,z+.12,.32))
            if j%2:
                m.rod((x-.34,10+y-.7,z+.18),(x+.34,10+y+.7,z+.08),.28,RED,5)
        _carve(m,points,0xB12D45,6)


def stadium(m, ink):
    dark, stone, turf, dirt = 0x25435A,0x7896A9,0x77B43A,0xD9A56E
    field=Model()
    # Two raked tiers of blue seats, split by pale aisle steps.
    def row(i):
        t=tau*(i/16-.5)*.5
        return [(r*sin(t),y,6-r*cos(t)) for r,y in
                ((27,-6),(27,9),(26,10),(24,10),(23,8),(20,6),
                 (19,6),(19,5),(22,4),(21,2),(18,0),(17,0),(17,-6))]
    palette=[dark,dark,stone,stone,0x0E527A,0x1888CA,RIM,stone,dark,0x155079,0x1685CD,RIM,dark]
    for i in range(16):
        p,q=row(i),row(i+1)
        for j,c in enumerate(palette):
            field.face([p[j],q[j],q[j-1],p[j-1]],RIM if j in (5,10) and i%5==2 else c)
    # Rows of seats above the concourse and arched entrances behind it.
    for j in range(31):
        t=tau*(j/32-.46875)*.5
        a=-t*360/tau
        if j%10!=4:
            for r,y in ((22.5,7.75),(20,1.35)):
                field.box((r*sin(t),y,6-r*cos(t)),(1.55,1.1,1.2),0x268FE5,rot=(0,a,0))
        if j%4==3:
            field.box((26.9*sin(t),-1.25,6-26.9*cos(t)),(4,9,1.4),stone,rot=(0,a,0))
            field.box((27.3*sin(t),-1.8,6-27.3*cos(t)),(2.5,7,1.2),INK,rot=(0,a,0))
    field.face(row(0)[::-1],dark)
    field.face(row(16),dark)
    for i in (2,8,14):
        t=tau*(i/16-.5)*.5
        x,z=24.5*sin(t),6-24.5*cos(t)
        puck(field,x,12,z,.75,7,STEEL,8)
        lamp=Model()
        lamp.box((0,0,0),(7,5,2.5),stone,.4)
        for j in (-2,0,2):
            for k in BOTH:
                panel(lamp,j,k,1.3,1.7,1.4,ICE)
        field.add(lamp,(x,16,z),(0,-t*30,0))
    # Pentagonal outfield, bare infield and the four white bases.
    for r,h,y,c in [(27,3,-6,BARK),(26.8,1.5,-3.3,COPPER),(24.5,1,-2.1,turf)]:
        a=Model()
        a.poly([(-r,-6),(0,-23),(r,-6),(r,5),(r*.57,15),(0,19),(-r*.57,15),(-r,5)],y,y+h,c)
        field.add(a,rot=(-90,0,0))
    for r,y,c in ((16,-.9,dirt),(9,-.48,turf)):
        field.box((0,y,5),(r,.6,r),c,rot=(0,45,0))
    puck(field,0,-.1,5,1.8,.6,dirt)
    for x,z in ((0,13),(8,5),(0,-3),(-8,5)):
        field.box((x,0,z),(2,.55,2),CREAM,rot=(0,45,0))
    m.add(field,rot=(13,0,0))


def turntable(m, ink):
    lilac, plum, magenta=0xD4CAE4,0x271632,0xF666D7
    deck=Model()
    deck.box((0,0,0),(50,9,39),CASE,1.6)
    deck.box((0,3.5,0),(50.5,3,39.5),lilac,.75)
    feet(deck,20,-5,15,4,2.5)
    platter=Model()
    platter.lathe([(0,17.5),(1.2,17.5),(1.6,17),(2,17),(2.3,16.5),
                   (2.5,16.4),(2.5,15.8),(2.8,15.8),(2.8,4.8),(3,4.8),
                   (3,1.3),(4.6,1.3),(4.9,.8)],
                  [CASE,STEEL,RIM,STEEL,CASE,plum,plum,0x1A0A22,magenta,
                   magenta,INK,RIM],24)
    # Groove glints on opposite arcs of the vinyl.
    for k in (0,12):
        for j in range(k-1,k+2):
            def pt(t,r):
                return (r*cos(t*tau/24),2.86,-r*sin(t*tau/24))
            for r in (6,8.1,10.2,12.3,14.4):
                platter.face([pt(j,r),pt(j,r+1),pt(j+1,r+1),pt(j+1,r)],0x8C7298 if j==k else 0x4C3859)
    deck.add(platter,(-6,4.6,-1))
    puck(deck,18,6,-12,4,3,plum)
    puck(deck,18,8.5,-12,2.8,3,STEEL)
    _carve(deck,[(19,10,-16,1.7),(18,10,-10,1.4),(16,9,4,.85),
                 (14,9,8,.8),(6,9,9,.75)],CASE,8,(0,1,0),RIM)
    deck.box((5,9,9),(5,2.8,3.3),INK,.6)
    for j in range(3):
        puck(deck,12+j*4,5.4,15,1.5,1.4,magenta if j==0 else plum,8)
    deck.box((21,5,3),(2,.55,13),CASE)
    deck.box((21,5.5,6),(4,1.2,2),RIM)
    for x,c in ((-14,RED),(-8,CREAM),(12,INK)):
        disc(deck,x,-1,-19.5,1.7,2,c,10)
    m.add(deck,rot=(20,-8,0))


def speaker(m, ink):
    cabinet, face, yellow=0x262336,0x514E68,0xFAD56A
    m.box((0,0,0),(30,49,25),cabinet,1.35)
    m.box((0,.2,11),(29.6,48,5),face,.9)
    feet(m,11,-25,9,3,2)
    for y,r in ((-8,12),(13,5.5)):
        cone=Model()
        cone.lathe([(0,r),(.9,r),(1.35,r*.95),(1.35,r*.87),(2,r*.84),
                    (2,r*.72),(1.1,r*.44),(.8,r*.3),(2.6,r*.24),(3,r*.16)],
                   [INK,STEEL,RIM,CASE,INK,yellow,0xCA9F46,INK,CASE],20)
        m.add(cone,(0,y,13.3),(90,0,0))
        bulb(m,-r*.075,y+r*.09,16.3,r*.07,CREAM)
    for s in BOTH:
        for t in BOTH:
            disc(m,12*s,21*t,13.6,1.4,1,INK,10)
            disc(m,12*s,21*t,14.25,.87,.6,RIM,6)
    m.box((0,-7,-12.3),(15,13,1.5),INK,.5)
    for s in BOTH:
        disc(m,4*s,-6,-13.6,1.8,2,RED if s<0 else STEEL,10)
    m.ring((0,9,-12.6),5,3.8,1.6,STEEL,16)
    disc(m,0,9,-12.6,4,.8,INK)


def harp(m, ink):
    m.lathe([(-27,8),(-26,10),(-23,10),(-22,8),(-21,7)],
            [0x075446,0x1BAB8D,0x5DE0A2,GOLD],16)
    # Sound box and carved column meet underneath the strings.
    _carve(m,[(0,-22,0,5.8),(1,-17,0,5.8),(5,-8,0,4.3),(11,5,0,2.7),
              (15,14,0,1.4)],GOLD,10,streak=SUN)
    _carve(m,[(0,-22,0,2.6),(-8,-18,0,2.3),(-12,-10,0,2),(-12,1,0,1.35),
              (-10,12,0,1.45),(-10,21,0,2.8)],BRASS,9,streak=GOLD)
    neck=[(-11,20,0,3),(-10,24,0,2.4),(-6,26,0,2.15),(1,23,0,2),
          (6,16,0,1.8),(10,14,0,1.45),(15,15,0,1.9)]
    _carve(m,neck,GOLD,9,streak=SUN)
    for j,(h,b) in enumerate(((25,-18),(26,-21),(25,-21),(24,-20),
                              (22,-16),(19,-11),(16,-6),(14,-1),(14,5),(15,9))):
        x=2*j-7
        puck(m,x,(h+b)/2,0,.22,h-b,RIM if j%4 else CREAM,6)
        disc(m,x,h,0,.62,4.9,COPPER,7)
        disc(m,x,b,0,1.05,max(3.4,10-j*.57),BRASS,8)
    disc(m,-11,21,0,3,5.6,GOLD,12)
    m.ring((-11,21,2.9),2.2,1.2,.7,BRASS,12)


def violin(m, ink):
    # Graduated maple ribs, soundboard and a gently crowned back.
    outline=[(-14,.9),(-13,6),(-11,10),(-8,12),(-4,12),(-1,10),
             (.3,11),(1,8),(4,7),(7,7.5),(8,9.5),(9,8.3),(12,9.4),
             (15,9),(18,6),(19,1.7)]
    # Cross sections run clockwise from the front centre around the ribs.
    def section(y,r):
        h=2.5+.083*r
        return [(x*r,y,z*h) for x,z in ((0,1),(.72,.91),(.98,.78),(1,.59),
                                          (1,-.59),(.98,-.77),(.7,-.88),(0,-.95),
                                          (-.7,-.88),(-.98,-.77),(-1,-.59),(-1,.59),
                                          (-.98,.78),(-.72,.91))]
    body=Model()
    rings=[section(*pair) for pair in outline]
    body.face(rings[0][::-1],WOOD)
    for a,b in zip(rings,rings[1:]):
        for j in range(14):
            shade=0xE9842B if j in (0,1,2,13) else COPPER if j in (4,11) else OAK
            body.face([a[j-1],a[j],b[j],b[j-1]],shade)
    body.face(rings[-1],OAK)
    body.box((0,25,0),(3.6,21,4),OAK,.6)
    body.box((0,20,3.5),(4.2,27,1.5),INK,.45)
    body.box((0,36,0),(3,8,4.8),INK,.5)
    body.rod((-2,40,0),(2,40,0),2.6,OAK,10)
    for s in BOTH:
        for j in range(2):
            y=33+4*j+s
            body.rod((0,y,0),(s*4,y,0),.5,INK,7)
            body.ball((s*4,y,0),(1.1,1.6,1),INK,8,4)
        _carve(body,[(5*s,6,3.5,.9),(4*s,5,3.5,.32),(5*s,2,3.7,.51),
                     (6*s,-1,3.7,.4),(5*s,-2,3.7,.89)],INK)
    body.ball((-5,-10,4),(5,3.6,1.3),INK,10,6)
    body.rod((0,-13,3.5),(0,-4,4.1),1.25,INK,8,2.7)
    body.box((0,1,4.25),(7,1,2.3),CREAM,.24)
    for x in (-1.35,-.45,.45,1.35):
        body.rod((x,-5,5.5),(x,33,4.38),.15,RIM,5)
    m.add(body,(0,-10,0))


def star(m,x,y,z,r,c=GOLD):
    rim=[]
    for j in range(10):
        t=j*tau/10
        d=r if j%2==0 else .5*r
        rim.append((x+d*sin(t),y+d*cos(t),z))
    back=[(a,b,z-2) for a,b,_ in rim]
    m.face(back,c)
    m.bridge(rim,back,BRASS)
    for j in range(10):
        m.face([rim[j],rim[j-1],(x,y,z+r*.39)],SUN if j%2 else c)


def theater(m, ink):
    frame, trim=0x784032,0xBD8160
    m.box((0,-19,0),(44,10,19),BARK,1.25)
    m.box((0,-14.5,0),(46,3,20),trim,.65)
    m.box((0,-20,9.5),(38,5.4,2),frame,.55)
    m.box((0,2,-7),(39,34,3.5),frame,.75)
    m.box((0,2,-5),(36,32,2),0x197DBD,.65)
    stamp(m,ink,(0,0,-3.85),28,28,(27,23,37,45))
    m.box((0,17,0),(47,7,19),frame,1)
    m.box((0,19,9),(45,2,2),trim,.45)
    for s in BOTH:
        m.box((s*19,1,0),(3,32,17),BARK,.75)
        m.box((s*20.5,1,0),(1,29,13),frame,.45)
        for i in range(4):
            # Each fold sweeps towards a tieback, then fans out at the stage.
            x=(9+i*3)*s
            a=(14+i*1.8)*s
            z=8-i*.43
            _carve(m,[(x,15,z,2.3),(x,10,z+.3,2.4),(.55*x+.45*a,2,z,2.1),
                      (17*s,-4,z-.8,1.55),(a,-13,z,1.9)],RED if i%2 else 0xB51F35,
                   8,streak=0xFC5262)
        m.box((17*s,-4,7),(6,2,7),GOLD,.8)
        m.rod((16*s,-4,10),(14*s,-8,10),.6,BRASS,7,1.45)
        for y in (-9,11):
            panel(m,s*16,y,-8.8,2,3,GOLD)
    star(m,0,17,11,9)


def ticket(m, ink):
    ivory, rose, burgundy = 0xF1D19A,0xD0464B,0x812731
    m.box((0,-22,0),(33,4,33),burgundy,1.2)
    m.box((0,-14,0),(29,14,29),ivory,.65)
    m.box((0,-7,0),(30,1.7,30),CREAM,.4)
    m.box((0,11,0),(32,3,32),ivory,.6)
    # A walk-in kiosk with two side panes, a cash slot and a door behind.
    for j in range(4):
        wall=Model()
        wall.box((0,2,12),(26,16,3),ivory,.4)
        for s in BOTH:
            wall.box((s*11,2,13),(1.8,16,2.4),burgundy,.4)
        if j!=2:
            panel(wall,0,-14,14.6,21,9,burgundy)
            panel(wall,0,-14,15,19,7,rose)
            wall.box((0,2,13.7),(18,15,1.1),WOOD,.5)
            stamp(wall,ink,(0,2,14.36),16,13,(20,26,27,37))
            if j==0:
                wall.box((0,-4,14.65),(8,1.3,1),INK,.2)
                wall.box((0,-6,16),(22,1.6,6),COPPER,.4)
                wall.box((-3,-5,17),(4,1,3),CREAM,.3,(0,15,0))
            else:
                wall.box((0,2,14.65),(1,14,1),COPPER)
        else:
            wall.box((0,-6,14),(17,28,2),burgundy,.6)
            panel(wall,0,1,15.1,12,11,0x4288A7)
            bulb(wall,6,-8,15.5,1,GOLD)
        m.add(wall,rot=(0,j*90,0))
    for s in BOTH:
        for t in BOTH:
            m.box((13*s,2,13*t),(3,17,3),ivory,.45)
    m.lathe([(11,19),(13,20),(16,20),(16,17),(19,16),(23,12),(25,7),
             (25,5),(27,4),(27,2),(29,1)],
            [burgundy,rose,burgundy,rose,rose,rose,burgundy,BRASS,SUN,GOLD],16)
    bulb(m,0,29,0,1.65,GOLD)


def mirrorball(m, ink):
    # Small, individually raised panes over a dark core. Every latitude
    # has its own pane count so the tiles stay square towards the poles.
    m.ball((0,0,0),(18.9,)*3,0x38357B,24,14)
    blue=(0x92B2F4,0x565FB8,0xAEA4F7,0x6274CD,0x4A51A3)
    rose=(0x914ECC,0xC267CE,0x5254B2,0x844ECE)
    for j,n in enumerate((5,10,14,16,16,16,14,10,5)):
        def point(i,h,r):
            t=tau*i/n
            a=(h/9-.5)*tau/2
            return (r*cos(a)*sin(t),r*sin(a),r*cos(a)*cos(t))
        for i in range(n):
            def tile(r):
                return [point(i+u,j+v,r) for u,v in
                        ((.042,.045),(.958,.045),(.958,.955),(.042,.955))]
            colors=rose if j in (2,3) or (i+2*j)%9==0 else blue
            shade=colors[(i*7+3*j)%len(colors)]
            if (i+3*j)%13==0 or (j in (5,6) and i==n-2):
                shade=0xFAFCFF
            elif (i+3*j)%5==0:
                shade=0xAEEBFE
            front=tile(20.55)
            m.bridge(tile(18.25),front,0x4B4796)
            m.face(front,shade)
    m.lathe([(19,5),(21,6),(23,5.4),(25,3),(26,2),(27,2)],
            [0x595BB5,0x859DFF,0xAADDFF,STEEL,CASE],12)
    m.ring((0,29,0),3.8,2.15,2,STEEL,14)


def ferris(m, ink):
    ruby, blue=0xD80837,0x0B9CEE
    m.box((0,-25.5,0),(31,4,22),WOOD,.7)
    m.box((0,-23.5,0),(30,2,21),0x0E65AC,.65)
    colors=(CYAN,BLUE,GOLD,PINK,0xAA49D4,0x23BE72,RED,0xFF9127)
    disc(m,0,3,0,2.5,20,CASE)
    for s in BOTH:
        z=8*s
        for k in BOTH:
            m.rod((13*k,-22.6,z),(0,3,z),1.7,blue,8)
        m.box((0,-22,z),(28,2.6,3),blue,.55)
        disc(m,0,3,z,3.4,3.2,blue,12)
        disc(m,0,3,10*s,1.6,1.25,ICE,10)
        m.ring((0,3,4*s),19.5,17.7,1.9,ruby,24)
        for j in range(4):
            m.box((0,3,4*s),(36,1.4,1.45),GOLD,rot=(0,0,45*j))
    for j,c in enumerate(colors):
        a=tau*j/8
        x,y=18.6*cos(a),3+18.6*sin(a)
        disc(m,x,y,0,.87,11,BRASS,8)
        for s in BOTH:
            m.rod((x,y,0),(x+s*2.2,y-3,0),.38,BRASS,6)
        m.rod((x,y-6,0),(x,y-3,0),2.4,c,8,3.1)
        puck(m,x,y-3,0,3.2,.65,SUN,8)
        disc(m,x,y,5.5,1,.6,GOLD,8)
    star(m,0,3,11,2.3)


def carousel(m, ink):
    red, pale = 0xBF3F53,0xFFF3BF
    m.lathe([(-21,18),(-20,20),(-15,20),(-14,19),(-14,17),(-13,16)],
            [BARK,WOOD,OAK,BRASS,BARK],20)
    for j in range(20):
        a=tau*j/20
        puck(m,19.7*cos(a),-17.5,19.7*sin(a),.7,4,OAK,6)
    m.lathe([(-14,5),(-11,5),(-10,3),(5,3),(7,5),(9,5)],
            [BRASS,GOLD,0xECB447,SUN,BRASS],12)
    # Four different saddle colours. Each horse is carved around a brass pole.
    for i,c in enumerate((RED,CYAN,0xB93865,0x419E55)):
        h=Model()
        h.ball((0,0,0),(4.3,1.75,1.45),pale,9,5)
        _carve(h,[(2,0,0,1.5),(3,2.5,0,1.15),(4,3.5,0,1),(6,2.5,0,.78)],pale,7)
        h.ball((2.4,2.25,-.2),(.83,2.25,1.15),red,7,4,(0,0,-16))
        h.rod((3.75,4,0),(3.5,5,0),.56,pale,6,0)
        bulb(h,4.45,3.45,.8,.28,INK)
        h.box((-.25,1.25,0),(3,1.7,3.15),c,.48)
        _carve(h,[(-3.5,.5,0,.64),(-5,1,0,1),(-6,-1,0,.55)],red,6)
        for s in BOTH:
            for k in BOTH:
                h.rod((s*2.4,0,k*.8),(s*4.3,-2.6+k*.8,k*.8),.48,pale,6)
        a=tau*(i+.5)/4
        x,z=12*cos(a),12*sin(a)
        puck(m,x,-2.5,z,.44,23,GOLD,7)
        m.add(h,(x,-6+i%2*2,z),(-4,45-90*i,6))
    # Contrasting cloth panels draped from the finial to the scalloped eaves.
    for i in range(12):
        def row(y,r):
            return [(r*cos(k*tau/12),y,-r*sin(k*tau/12)) for k in (i,i+1)]
        rim=row(10,20)
        shade=pale if i%2 else red
        m.face([*rim,*row(14,11)[::-1]],shade)
        m.face([*row(14,11),*row(23,1.1)[::-1]],shade)
        m.face([*row(8,19),*rim[::-1]],shade)
    puck(m,0,8,0,19,.7,0x7F1431,12)
    puck(m,0,23,0,1.7,2,BRASS)
    bulb(m,0,25,0,1.85,GOLD)


def organ(m, ink):
    walnut, cedar, brass=0x522123,0x9B4830,0xF4AB4E
    m.box((0,-16,0),(32,19,16),walnut,1.25)
    m.box((0,5,-5),(27,35,5),0x37181E,.75)
    m.box((0,-7,0),(33,3,18),cedar,.68)
    # A rank of open, graduated flue pipes with inset speaking mouths.
    for j in range(-5,6):
        x,r=j*2.35,1 if j else 1.54
        y=22-abs(j)*2.35+(7 if abs(j)==5 else 0)
        puck(m,x,(y-6)/2,0,r,y+6,brass,12)
        puck(m,x,y,0,r*1.06,.8,GOLD,10)
        puck(m,x,y+.4,0,r*.73,.24,BARK,10)
        panel(m,x,-1,r,1.35*r,2,INK)
        m.box((x,-2,r),(1.6*r,.55,.65),GOLD)
    for s in BOTH:
        x=s*15
        m.box((x,-3,0),(3.5,47,17.5),walnut,.6)
        m.box((x,-2,8.8),(1.6,43,1),cedar,.25)
        for y in (-25,-18,-8,16,18):
            m.box((x,y,0),(5,1.7,19),cedar,.45)
        m.rod((x,19,0),(x,25,0),1.8,cedar,8,.35)
        m.rod((x,15,-3),(0,29,-3),1.75,walnut,8)
        m.rod((x,14,-2),(0,28,-2),.96,cedar,8)
    bulb(m,0,29,-3,1.75,walnut)
    for j in range(2):
        m.box((0,-12-3*j,9+j*2),(24,2,6),BARK,.4)
        keys(m,14,0,-10.8-3*j,9+j*2,20,5)
    panel(m,0,-21,8.15,19,6,cedar)
    panel(m,0,-21,8.5,16,3,walnut)
    for x in range(-7,8,2):
        m.box((x,-25,9),(1.3,1.5,8),OAK,.24)
    for y in (6,10,14):
        panel(m,0,y,-7.55,19,1.5,cedar)


def build(m, index, ink):
    builders = (
        boombox, guitar, gramophone, drums, piano,
        headphones, jukebox, sax, accordion, microphone,
        clapper, projector, mask, trophy, stadium,
        turntable, speaker, harp, violin, theater,
        ticket, mirrorball, ferris, carousel, organ,
    )
    builders[index](m, ink)
