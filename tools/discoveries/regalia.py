"""Twenty-five royal and magical miniatures, built in game space (+Y up, +Z front)."""
from math import cos, sin, tau
from mesh import Model
from finish import stamp
from figures import _carve as sweep
from showtime import disc, puck, bulb, star, feet, panel

SIDES = (-1, 1)
BLACK, STEEL, SILVER, WHITE = 0x15132C, 0x59617F, 0xAFC3D8, 0xFBFEFD
WOOD, OAK, MAHOGANY = 0x94431E, 0xDA8036, 0x4E1A19
BRONZE, BRASS, GOLD, SUN = 0x904711, 0xDD871F, 0xFFCA39, 0xFFE891
WINE, RED, PINK, IVORY = 0x820927, 0xF12142, 0xFF7991, 0xFFF2CA
VIOLET, PLUM, MIST = 0x7531BD, 0x301959, 0xD695FF
RUBY = (0xA30830, 0xEA1242, 0xFF8091)
EMERALD = (0x046337, 0x0FCC62, 0x8CFFBF)
AZURE = (0x1543BE, 0x06B8FC, 0xCAFFFF)
ROSE = (0xA51271, 0xFA418C, 0xFFA2D9)


def gem(m, x, y, z, w, h, d, colors=RUBY, n=8, trim=True):
    """A cut cabochon facing +Z. Dimensions are radii."""
    def ring(r, a):
        return [(x+w*r*sin(-i*tau/n), y+h*r*cos(i*tau/n), z+a*d) for i in range(n)]
    rows = [(1.22,-.38), (1.25,.15), (1.13,.37), (1,.34)] if trim else []
    rows += [(1,0), (.93,.58), (.52,1)]
    m.face(ring(*rows[0])[::-1], BRONZE if trim else colors[0])
    for j,(u,v) in enumerate(zip(rows,rows[1:])):
        a,b=ring(*u),ring(*v)
        if j < len(rows)-3:
            m.bridge(a,b,(BRONZE,GOLD,SUN,BRONZE)[j])
        else:
            for i in range(n):
                m.face([a[i-1],a[i],b[i],b[i-1]], colors[2 if i==2 else 1 if i<4 else 0])
    m.face(ring(*rows[-1]), colors[1])


def radial(m, part, count, shift=0):
    for j in range(count):
        m.add(part, rot=(0,shift+360*j/count,0))


def crown(m, ink):
    # Scalloped velvet under six raised, curved gold ribs.
    m.lathe([(-18,15),(-17,17),(-15,17),(-14,16),(-10,16),(-9,18),(-8,18),
             (-7,17),(-2,19),(4,22),(9,22),(13,19),(15,14),(16,5)],
            [BRONZE,BRASS,GOLD,SUN,GOLD,BRASS,GOLD,WINE,WINE,0xAB0427,WINE,WINE,RED],24)
    ribs=Model()
    sweep(ribs,[(0,-8,16,1.7),(0,-2,20,1.95),(0,5,23,2.95),
                (0,10,21.4,2.9),(0,14,16,2.3),(0,16,8,1.86),(0,17,0,1.5)],
          GOLD,8,ref=(1,0,0),streak=SUN)
    radial(m,ribs,6,30)
    setting=Model()
    gem(setting,0,-12,16,1.6,1.8,1.5,RUBY)
    bulb(setting,0,-2,19.8,1.62,GOLD)
    radial(m,setting,16)
    puck(m,0,16.5,0,5.4,2.5,BRASS)
    bulb(m,0,18,0,3.35,GOLD)
    m.rod((0,19,0),(0,29,0),1.25,GOLD,8)
    m.rod((-5,25,0),(5,25,0),1.2,GOLD,8)
    for x,y in [(-5,25),(5,25),(0,29)]:
        bulb(m,x,y,0,1.8,GOLD)
    gem(m,0,25,1,1.15,1.15,.92,RUBY)


def chalice(m, ink):
    # Rolled rim and a recessed wine surface inside a deep bowl.
    m.lathe([(-24,13),(-23,14),(-21,14),(-20,12),(-19,12),(-16,8),
             (-14,4),(-11,4),(-9,6),(-8,6),(-6,4),(-3,4),(-1,6),
             (2,12),(7,18),(13,20),(15,21),(16,21),(16.6,20),(16,18.7),(12,18),(7,15),(3,9)],
            [BRONZE,GOLD,BRASS,GOLD,GOLD,BRASS,BRONZE,BRASS,SUN,GOLD,BRONZE,BRASS,
             BRONZE,BRASS,BRONZE,BRASS,GOLD,SUN,GOLD,WOOD,MAHOGANY,WINE],24)
    puck(m,0,11.2,0,18.15,1.3,0xA30B39,24)
    for x,z,w in [(-7,6,4),(-4,8,2),(6,-8,6),(1,1,5)]:
        m.ball((x,11.86,z),(w,.11,.8),0xE82F5E,9,4)
    face=Model()
    gem(face,0,9,19,3.45,3.9,2.7,EMERALD,10)
    for s in SIDES:
        sweep(face,[(0,3,13.7,.85),(s*5,6,16.5,1.2),(s*7.5,10,17.4,1.22),
                    (s*9,11,17,.85)],GOLD,7,streak=SUN)
    radial(m,face,6)
    knob=Model()
    bulb(knob,0,-8.5,5.9,.94,GOLD)
    radial(m,knob,10)


def grimoire(m, ink):
    # Leather boards sandwich a stepped sheaf of deckled pages.
    book=Model()
    book.box((1,0,0),(35,39,11),0xBD9890,.9)
    for z in (-4,-2,0,2,4):
        book.box((1,0,z),(35.5,39.5,.98),0xEBD0B7)
    for s in SIDES:
        book.box((0,0,6.7*s),(40,43,3),0x632566,1)
        book.box((1,0,8*s),(36,39,1),0x853A88,.35)
        for t in SIDES:
            x,y=s*16,18*t
            book.box((x,y,0),(8.4,7.5,17.7),0x974919,.7)
            book.box((x,y,8.8),(8.4,7.5,1.5),GOLD,.48)
            disc(book,x,y,9.6,1.25,.75,BRONZE,8)
            disc(book,x,y,-9,1.6,.75,GOLD,8)
    book.box((-18,0,0),(6,42,16),PLUM,2.4)
    for y in (-14,-8,8,14):
        book.box((-18,y,0),(6.8,2,16.6),BRONZE,.65)
        book.box((-21.4,y,0),(.65,1.4,11),GOLD)
    book.ring((1,0,8.6),13,12,1,0x451558,20)
    book.ring((1,0,-8.6),11,10.3,.9,BRASS,20)
    book.poly([(-4,-18),(2,-18),(2,-28),(-1,-25),(-4,-28)],1,2.3,RED)
    book.poly([(-4,-22),(2,-22),(2,-28),(-1,-25),(-4,-28)],2,3,WINE)
    sweep(book,[(6,8,9,.2),(1,8,9,1.5),(-5,5,9,2.8),(-6,0,9,3),
                (-4,-5,9,2.5),(0,-7,9,1.6),(6,-7,9,.26)],GOLD,8,streak=SUN)
    star(book,5,1,10.2,4)
    seal=Model()
    star(seal,0,0,1.15,7)
    book.add(seal,(1,0,-9),(0,180,0))
    m.add(book,rot=(27,-12,4))


def cauldron(m, ink):
    iron, rim, poison=0x291F3B,0x554C67,0x82FA17
    m.lathe([(-18,11),(-17,16),(-13,20),(-7,22),(0,20),(2,18),(3,21),
             (5,21),(6,20),(6,18.6),(3,17),(0,17)],
            [BLACK,iron,iron,0x413750,BLACK,iron,rim,STEEL,rim,BLACK,0x437D14],22)
    puck(m,0,2,0,17.6,1.6,0x41CC0B,24)
    for s in SIDES:
        m.ring((s*22,-1,0),5.6,3.3,4,iron,12)
        m.ring((s*22,-1,1.9),5.5,4.6,.7,rim,12)
        disc(m,s*19,-2,2,1.9,3.3,STEEL,9)
    for x,y,z,r in [(-8,3,2,6),(1,3,5,6),(10,3,-4,4),(3,4,-9,4),(-1,4,11,2.5),
                    (3,13,-4,1.4),(10,16,1,1.3),(-11,19,3,1.15)]:
        bulb(m,x,y,z,r,poison)
        bulb(m,x-.4*r,y+.61*r,z+.65*r,r*.25,WHITE)
    for s,h in [(-1,25),(1,18)]:
        sweep(m,[(8*s,4,0,3),(5*s,10,1,2.3),(9*s,h*.73,1,1.45),
                 (12*s,h-2,0,1.1),(10*s,h,0,.32)],0xABFF45,7,streak=IVORY)
    feet(m,10,-17,8,5,5,BLACK)


def helm(out, ink):
    m=Model()
    iron, shadow, silver=0x718595,0x27354E,0xB7C9D3
    m.lathe([(-21,15),(-19,16),(-16,13),(-10,12),(0,14),(6,13),(12,9),(14,4)],
            [GOLD,iron,shadow,iron,iron,iron,silver],18)
    puck(m,0,14,0,5,2,shadow)
    puck(m,0,15,0,4,2,silver)
    # Hinged visor with a ridge down the nose and an open viewing slit.
    for s in SIDES:
        def line(y,z):
            return [(13*s,y,0),(10.5*s,y-1,11),(0,y,z)]
        for a,b,c in [(line(0,17),line(6,11),iron),(line(-2,18),line(.2,17),GOLD),
                      (line(-9,18),line(-2,17.5),BLACK),(line(-11,19),line(-9,18),GOLD),
                      (line(-19,18),line(-11,19),shadow)]:
            for j in range(2):
                m.face([a[j],a[j+1],b[j+1],b[j]][::-s],c)
        m.rod((s*11,-5,0),(s*15,-5,0),3.65,shadow)
        m.rod((s*14,-5,0),(s*16,-5,0),2.35,GOLD,8)
        for x in (4,7):
            m.box((s*x,-14.4,19-x*.75),(.85,5,.88),BLACK)
        m.rod((s*10,-19,11),(0,-20,18),1.1,GOLD,7)
    m.rod((0,-20,18),(0,-9,18),1.13,GOLD,7)
    gem(m,0,0,17,2.9,3.35,2.1,(BRONZE,GOLD,SUN),4)
    for x in (-2.6,0,2.6):
        sweep(m,[(0,14,0,2),(x,20,-3,3.8),(x,21,-12,4.2),
                 (x-2,16,-19,3.6),(x-3,7,-22,2.7),(x-4,0,-24,.42)],
              RED if x==0 else WINE,8,(1,0,0),streak=0xFB4E46)
    out.add(m,rot=(0,60,0))


def lion(m, x, y, z, scale=1):
    a=Model()
    for j in range(11):
        t=tau*j/11
        a.rod((5*sin(t),-5*cos(t),0),(10*sin(t),-11*cos(t),1),3.1,BRONZE,5,.19)
    a.ball((0,1,2),(6,7,4),BRASS)
    for s in SIDES:
        bulb(a,s*5,5,2,2.2,GOLD)
        a.ball((s*2.7,2,5.3),(2.4,.69,1),GOLD,7,4,(0,0,s*20))
        bulb(a,s*2.3,1,5.5,.78,BLACK)
        bulb(a,s*1.6,-1.6,6,1.94,SUN)
    a.ball((0,-4,5),(2.7,2,1.4),MAHOGANY)
    a.ball((0,-5.3,5.4),(2.65,1.3,1.5),GOLD)
    a.rod((0,0,7.5),(0,-1.1,7.5),1.5,WOOD,6,.6)
    a.points=[p*scale for p in a.points]
    m.add(a,(x,y,z))


def buckler(m, ink):
    # Convex kite body, doubled rim, leather hand straps on the hollow side.
    profile=[(0,-28),(14,-18),(20,-9),(23,7),(23,20),(11,20),
             (0,25),(-11,20),(-23,20),(-23,7),(-20,-9),(-14,-18)]
    def row(k,d):
        return [(x*k,y*k,d-(x*k)**2*.014) for x,y in profile]
    rings=[row(.02,-1),row(.94,-3),row(1,-1),row(1,1),
           row(.95,3),row(.86,3),row(.85,2),row(.51,4),row(.08,5)]
    for a,b,c in zip(rings,rings[1:],(0x073959,BRONZE,BRASS,GOLD,SUN,BRONZE,0x1585B7,0x2DB9EC)):
        m.bridge(a,b,c)
    m.face(rings[0][::-1],BLACK)
    m.face(rings[-1],0x169CC9)
    for s in SIDES:
        for x,y in ((18,16),(15,-10)):
            disc(m,x*s,y,3-.014*x*x,2.35,3,GOLD,8)
            disc(m,x*s,y,5-.014*x*x,1.25,2,BRONZE,8)
        sweep(m,[(8*s,-10,-2,1.65),(8*s,-6,-8,1.8),(8*s,6,-8,1.8),
                 (8*s,10,-2,1.65)],WOOD,7,streak=OAK)
        gem(m,0,s*21,3.8,4,4.35,2.6,(BRONZE,GOLD,SUN),6)
    lion(m,0,2,5,1.28)


def haft(m, low, high, r, color=WOOD, band=MAHOGANY, count=7):
    puck(m,0,(low+high)/2,0,r,high-low,color,10)
    for j in range(count):
        part=Model()
        puck(part,0,0,0,r*1.09,(high-low)*.33/count,band,10)
        m.add(part,(0,low+(high-low)*(j+.5)/count,0),(0,0,14))
    for y in (low,high):
        puck(m,0,y,0,r*1.24,r*.69,BRASS,10)


def axe(m, ink):
    haft(m,-21,16,1.92,0x8E5635,0x432122,11)
    m.lathe([(5,2.4),(8,3.9),(12,4.8),(19,4.8),(21,4),(22,4)],
            [0x296377,0x448B96,0x275368,0x2187A8,BRONZE],8)
    for s in SIDES:
        # Lenticular cross-sections follow both scalloped edges all the
        # way up the blade. The bevel comes to an icy silver glint.
        sections=[]
        for y,lo,hi,t in [(1,7,7.6,.36),(5,8.1,12,1.25),(9,6.3,14.6,2),
                          (11,2.5,15,2.6),(17,2.5,15,2.6),(19,6.3,14.6,2),
                          (23,8.1,12,1.25),(27,7,7.6,.36)]:
            sections.append([(s*(lo+(hi-lo)*u),y,b*t) for u,b in
                             [(0,0),(.11,.72),(.44,1),(.74,.65),(1,.04),
                              (1,-.04),(.74,-.65),(.44,-1),(.11,-.72)]])
        for a,b in zip(sections,sections[1:]):
            for j,c in enumerate((0x175070,0x16546C,0x288AAE,0x39CFDE,
                                  0xD6F4FC,WHITE,0xD6F4FC,0x39CFDE,0x288AAE)):
                m.face([a[j-1],a[j],b[j],b[j-1]][::s],c)
        m.face(sections[0][::-s],WHITE)
        m.face(sections[-1][::s],WHITE)
        for y in (10,14,18):
            disc(m,3.6*s,y,3.2,.91,2,OAK,8)
    for y in (9,20):
        puck(m,0,y,0,4.95,1.65,WOOD,8)
    gem(m,0,14,4.2,2.2,3.4,1.4,AZURE,4)
    m.lathe([(-28,0),(-24,3),(-22,3),(-21,1.7)],[0x247D96,0x38C0D4,0x19475C],8)


def stone(m,x,y,z,w,h,d,c):
    # An irregular base with a rough-cut shoulder and a small crown.
    rings=[]
    for k,(height,r) in enumerate(((0,.88),(.23,1),(.78,.85),(1,.46))):
        row=[]
        for j in range(9):
            t=tau*j/9+.12*k
            b=r*(1+.09*cos(j*3.1+k))
            row.append((x+w*b*cos(t),y+h*(height+.056*sin(j*4) if k else 0),z-d*b*sin(t)))
        rings.append(row)
    m.face(rings[0][::-1],c)
    for a,b in zip(rings,rings[1:]):
        for j in range(9):
            m.face([a[j-1],a[j],b[j]],c)
            m.face([a[j-1],b[j],b[j-1]],c)
    m.face(rings[-1],c)


def sword(m, ink):
    stone(m,0,-26,0,12,13,10,0x6D4A51)
    for x,z,r in [(-9,4,6),(10,-2,5),(8,7,5),(-5,-8,5)]:
        stone(m,x,-26,z,r,r*1.3,r,0x9B7168)
    for s in SIDES:
        sweep(m,[(0,-12.8,0,.4),(s*3,-13,4,.52),(s*2,-14,7,.49),(s*6,-18,8,.12)],BLACK,5)
    # A diamond-section blade with dissimilar faces meeting along the fuller.
    blade=Model()
    bottom=[(0,-14,1.2),(-3,-14,0),(0,-14,-1.2),(3,-14,0)]
    top=[(0,12,2),(-4,12,0),(0,12,-2),(4,12,0)]
    for j,c in enumerate((SILVER,WHITE,STEEL,SILVER)):
        blade.face([bottom[j],bottom[j-1],top[j-1],top[j]],c)
    haft(blade,12,25,1.65,WINE,MAHOGANY,5)
    for s in SIDES:
        sweep(blade,[(0,12,0,2.5),(6*s,14,0,1.9),(9*s,13,0,1.5),(11*s,11,0,.32)],
              GOLD,8,streak=SUN)
        for j in range(3):
            blade.rod((s*(2+j),12,0),(s*(4+j*1.7),17-j,0),1.1,BRASS,6,0)
    gem(blade,0,12,1.7,3.2,4.2,2.45,AZURE,6)
    disc(blade,0,12,-2.5,2.3,1.5,BRASS,8)
    disc(blade,0,12,-3.4,1.3,.85,SUN,8)
    bulb(blade,0,26,0,2.75,GOLD)
    gem(blade,0,26,2,1.35,1.6,1.3,AZURE,6)
    m.add(blade,(1,0,0),(0,0,-6))


def wand(out, ink):
    m=Model()
    puck(m,0,-7,0,1.7,39,0x7A2256,10)
    for y,c in ((-25,PLUM),(-21,GOLD),(7,GOLD),(10,PLUM)):
        puck(m,0,y,0,2.35,2.2,c,10)
    points=[]
    for j in range(43):
        t=tau*j/14
        points.append((2*cos(t),-22+j*.68,2*sin(t),.62))
    sweep(m,points,0xF477AF,6,ref=(0,1,0),streak=IVORY)
    bulb(m,0,-27,0,2,PINK)
    for j in range(2):
        a=Model()
        star(a,0,19,1.95,14)
        m.add(a,rot=(0,j*180,0))
    gem(m,0,19,6.8,2.6,2.6,1.5,ROSE,8)
    for s in SIDES:
        sweep(m,[(s,10,0,.96),(s*4,8,0,1.45),(s*6,3,2,1.12),
                 (s*9,4,2,.24)],PINK,6,streak=RUBY[1])
    out.add(m,rot=(0,0,-36))


def hat(m, ink):
    velvet, hem=0x684490,0x361950
    # A soft wave rolls around the brim, ending in a turned-up edge.
    def row(r,h,w):
        return [(r*cos(a),h+w*(sin(3*a)+.44*cos(a)),r*.83*-sin(a))
                for j in range(24) for a in [tau*j/24]]
    rings=[row(*p) for p in ((7,-11,0),(24,-14,1.7),(27,-13,2.6),
                             (27,-11.2,2.6),(24,-12,1.7),(11,-8,.35))]
    for i,c in enumerate((hem,hem,0x9976BD,velvet,velvet)):
        m.bridge(rings[i],rings[i+1],c)
    m.face(rings[0][::-1],PLUM)
    sweep(m,[(0,-10,0,13),(0,-3,0,12.6),(.6,5,0,9.7),(-1,11,0,7),
             (-4,17,0,5),(-8,21,0,3.1),(-13,22,0,2),(-15,20,0,.16)],velvet,14,streak=0x946AB1)
    for y,r in [(-8,13.5),(-4,13.3),(4,10.5),(11,7.3)]:
        puck(m,-1 if y==11 else 0,y,0,r,1.3,GOLD if y<0 else hem,14)
    puck(m,0,-6,0,13.1,4,WOOD)
    m.ring((1,-6,13.25),4.75,3,2,GOLD,10)
    m.box((3,-6,14),(4,.8,.9),BRASS)
    for x,y,z,r in ((-4,1,10,2),(4,8,6,1.65),(-8,18,2,1.25)):
        star(m,x,y,z,r)
    for j in range(7):
        a=tau*j/7
        sp=Model()
        star(sp,0,0,1,2.65)
        m.add(sp,(20*cos(a),-10.7+1.37*sin(3*a),-16*sin(a)),(-90,0,0))


def harlequin(m, ink):
    # Three jointed velvet horns, each curled over its own drop bell.
    purple, jade = 0x940B71,0x16724D
    m.lathe([(-15,11),(-15,15),(-14,16),(-12,15),(-7,15),(-6,16),
             (-4,16),(-3,15),(2,14),(7,11),(10,4)],
            [PLUM,GOLD,BRASS,jade,GOLD,0x31AC68,GOLD,purple,purple,purple],18)
    for s,c in [(-1,RED),(0,purple),(1,jade)]:
        if s:
            path=[(s*9,1,-2,6),(s*14,7,-3,5.6),(s*19,9,-2,4.4),
                  (s*23,8,0,2.85),(s*26,3,2,1.36),(s*25,0,3,.57)]
        else:
            path=[(0,4,2,9),(-1,10,2,7.4),(-4,17,1,5),(-10,20,2,3.7),
                  (-14,18,4,2.1),(-16,14,5,.62)]
        sweep(m,path,c,11,streak=0xEC62AF if s==0 else (0xFF8181 if s<0 else 0x68CB7D))
        x,y,z,_=path[-1]
        m.ring((x,y-.65,z),1.23,.63,.86,BRASS,9)
        bulb(m,x,y-3.9,z,3.2,GOLD)
        puck(m,x,y-4,z,3.2,.62,SUN,10)
        disc(m,x,y-5,z+2.7,.55,.7,BRONZE,6)
    sp=Model()
    sp.poly([(-2,-4),(0,-7),(2,-4),(0,-1)],14,15.6,GOLD)
    radial(m,sp,12,15)
    gem(m,0,-9,15.5,4.4,4.4,2.4,(BRASS,GOLD,SUN),10)


def keyring(out, ink):
    m=Model()
    # Turned shaft, cut wards and pierced bow.
    m.lathe([(-29,1.35),(-28,2.5),(-25,2.5),(-24,2),(-10,2),(-9,3),
             (-8,3),(-7,2),(3,2),(4,3),(5,3),(5,4),(7,4),(9,2),(10,2)],
            [BRONZE,GOLD,BRASS,GOLD,BRONZE,GOLD,BRONZE,GOLD,BRASS,BRONZE,GOLD,BRASS,BRONZE,GOLD],12)
    for y,w in ((-24,6),(-21,3),(-18,8)):
        m.box((w/2,y,0),(w+1.2,2.8,3.4),BRASS,.52)
        m.box((w,y,0),(1.5,3,4),GOLD,.35)
    m.ring((0,20,0),12.75,10.4,3.8,BRONZE,20)
    for s in SIDES:
        m.ring((0,20,s*1.9),12.3,10.8,.55,GOLD,20)
        bulb(m,11*s,20,0,2.4,GOLD)
    m.ball((0,22,0),(7.35,7.7,5.4),IVORY,12,8)
    m.box((0,16,0),(9.2,7.8,8.4),0xD6964D,1.45)
    m.rod((0,11,0),(0,17,0),2.1,GOLD)
    m.rod((0,29,0),(0,32,0),2.1,GOLD)
    for j in range(-2,3):
        m.box((j*1.74,14.5,4.35),(1.4,3.6,1.4),IVORY,.32)
    for s in SIDES:
        m.ball((s*3.15,21,4.6),(2.23,2.94,1.23),0x2B100F,9,6,(0,0,-s*12))
        bulb(m,5.5*s,17.5,3,1.87,IVORY)
    m.poly([(0,19),(-1.44,16.8),(1.44,16.8)],4.2,5.4,MAHOGANY)
    out.add(m,rot=(0,0,-46))


def scroll(m, ink):
    paper, tan=0xFFE19C,0xB56845
    # A continuous curl on either side, wrapped around two dark rollers.
    m.box((0,0,0),(32,35,1.6),paper,.54)
    for s in SIDES:
        m.rod((-19,18*s,2),(19,18*s,2),3.6,0x44263F,14)
        m.rod((-20,18*s,2),(20,18*s,2),4.65,tan,16)
        for k in SIDES:
            m.rod((k*14,s*18,2),(k*20.6,s*18,2),4.9,paper,14)
            m.rod((k*20,s*18,2),(k*21.4,s*18,2),3.8,tan,14)
            m.rod((k*21,s*18,2),(k*22,s*18,2),2.6,PLUM,14)
        m.rod((-15,s*18,2),(15,s*18,2),4.75,paper,14)
        m.box((0,s*15,1),(30,2,1),0xEDB279)
        panel(m,s*14,0,.7,1,29,0xE4A669)
        for j,w in enumerate((12,20,23,17,22)):
            panel(m,-11+w/2,9-3.1*j,1.11*s,w,.88,0xB7714F)
    for s in SIDES:
        m.poly([(10,-10),(14,-10),(14+s*5,-28),(12+s*5,-26),(10+s*5,-28)],
               7+s*.25,7.8+s*.25,WINE if s<0 else RED)
    disc(m,12,-11,4.5,5.95,7.4,WINE,12)
    disc(m,12,-11,8.15,5.25,1.5,0xEC0C36,12)
    m.ring((12,-11,9.25),4.5,3.55,.87,0xFF4255,12)
    star(m,12,-11,9.21,3.35)


def genie(m, ink):
    m.lathe([(-21,8),(-20,9),(-19,9),(-18,6),(-16,3),(-13,2),
             (-11,4),(-10,5),(-9,5),(-5,11),(-2,13),(1,13),(5,10),(6,7),
             (7,7),(8,8),(9,6),(10,6),(12,3),(15,1.6),(19,1.3),(20,2)],
            [BRONZE,GOLD,SUN,GOLD,BRONZE,BRASS,GOLD,BRONZE,BRASS,GOLD,BRASS,
             GOLD,SUN,BRONZE,GOLD,BRASS,BRONZE,GOLD,SUN,GOLD,BRONZE],20)
    bulb(m,0,21,0,2.15,GOLD)
    # Wide socket, tapering neck and flared enamel lip.
    sweep(m,[(9,-2,0,5),(14,.3,0,4),(17,4,0,2.9),(21,7,0,1.9),
             (24,8,0,2.75)],GOLD,10,streak=SUN)
    m.rod((23,7.6,0),(25.5,8.45,0),2.9,0x096F93,10)
    m.rod((25,8.2,0),(26,8.55,0),1.8,BLACK,10)
    sweep(m,[(-9,3,0,2.2),(-15,6,0,1.7),(-18,4,0,1.5),(-19,0,0,1.6),
             (-17,-5,0,1.48),(-11,-6,0,1.44),(-8,-4,0,1.6)],GOLD,9,streak=SUN)
    bulb(m,-17,-6.5,0,1.96,BRASS)
    jewel=Model()
    gem(jewel,0,-1,12.9,1.94,2.45,1.8,AZURE,6)
    radial(m,jewel,12)


def throne(m, ink):
    silk, shade=0xC51D10,0x660507
    m.box((0,-13,0),(30,6,23),BRONZE,1.3)
    m.box((0,-11.5,0),(31,4,23.4),GOLD,1.25)
    m.box((0,-9,0),(25,6,23),silk,2)
    m.box((0,-10.8,0),(24,2,23.5),shade,.62)
    # Padded back in a carved surround, gilded legs and twin lion heads.
    m.box((0,6,-9),(26,35,6),BRASS,2.4)
    m.box((0,6,-5.3),(22,33,5.4),shade,2.5)
    m.ball((0,12,-4),(11.5,12,2.6),silk,14,8)
    m.box((0,4,-4),(22,22,4.7),silk,2)
    for y in (3,10,17):
        for x in (-7,0,7):
            disc(m,x,y,-1.46,.86,1.18,shade,8)
    for s in SIDES:
        x=14*s
        for z in (-9,9):
            leg=Model()
            leg.lathe([(-24,3),(-23,3.7),(-21,3.5),(-19,2),(-13,3),
                       (-10,2.6),(-8,3.7),(-4,3),(-2,1.8)],
                      [BRONZE,GOLD,BRASS,BRASS,GOLD,BRONZE,GOLD,GOLD],8)
            m.add(leg,(x,0,z))
        m.box((x,-3,0),(5,4,20),GOLD,1.3)
        m.box((x,-1,0),(5.8,4.4,20),silk,1.7)
        lion(m,x,-4,10,.42)
        sweep(m,[(x,-5,-9,1.9),(x,14,-9,2.3),(x*1.1,21,-9,2.3),
                 (x*.85,24,-9,2),(x*.56,24,-9,1.7),(0,27,-9,1.8)],GOLD,9,streak=SUN)
        m.box((x*.65,6,-12),(2,30,2),BRONZE,.5)
        bulb(m,14*s,20,-6,2.5,GOLD)
    gem(m,0,25,-7,3.6,4,3,RUBY)
    # A coat of arms on the reverse, centered between the rails.
    crest=Model()
    crest.ring((0,0,0),8,7.1,1.35,GOLD,14)
    disc(crest,0,0,-.3,7.3,.9,WINE,14)
    lion(crest,0,0,.15,.6)
    m.add(crest,(0,5,-12.4),(0,180,0))
    gem(m,0,-13,12,2.65,2.3,1.7,(BRONZE,GOLD,SUN),6)


def forge(out, ink):
    dark, metal, steel=0x332438,0x574359,0xA48E9E
    m=Model()
    # Staggered stone masonry and the broad bolted foot.
    for k in range(2):
        for j in range(4):
            row=Model()
            for x,w in ((-10,11),(1,10.9)):
                row.box((x+1,-17+k*6,11),(w,5.9,6.9),metal if x<0 else 0x675366,.63)
            m.add(row,rot=(0,90*j+180*k,0))
    m.box((0,-17,0),(18,11.7,18),dark,.75)
    m.box((0,-8,0),(26,3,24),dark,1.2)
    m.box((0,-6,0),(23,2,20),steel,.6)
    m.box((0,-4,0),(21,3,18),metal,.9)
    m.box((0,1,0),(15,10,14),dark,1)
    m.box((0,7,0),(25,6,17),metal,1.25)
    m.box((0,10,0),(30,5,19),dark,.95)
    m.box((0,12,0),(29.8,2,18),steel,.53)
    m.rod((13,9,0),(24,11,0),4.5,metal,8,.56)
    m.box((-15,9,0),(7,6,14),metal,.9)
    for s in SIDES:
        for t in SIDES:
            puck(m,s*10,-5,t*8,1.2,2.3,BLACK,6)
        m.box((s*9,3,0),(6,6,13),metal,.4,(0,0,-s*38))
    # Hot billet, with a forked crack spilling over the near edge.
    for h,w,c in [(13.2,6.5,0xEE3D0B),(13.6,4.6,0xFF970D),(14,2.8,0xFFEE54)]:
        m.box((-1,h,0),(17-h*.15,.65,w),c,.28,(0,-8,0))
    for s in SIDES:
        m.path([(s*6,13.4,0),(s*4,13.4,4),(s*7,13.4,6),(s*5,13.4,9),
                (s*5,11,9.6),(s*3,9,9.6)],.58,0xFF7012,6)
    out.add(m,rot=(13,13,0))


def flail(m, ink):
    # Riveted iron head. Each socket is normal to its sphere.
    iron=0x353246
    m.ball((-6,-6,0),(15,)*3,iron,16,10)
    for y,r,n,offset in [(-.77,.64,5,.24),(0,1,7,.06),(.77,.64,5,.55)]:
        for j in range(n):
            t=tau*j/n+offset
            def at(d):
                return (-6+d*r*cos(t),-6+d*y,d*r*sin(t))
            m.rod(at(13.7),at(15.8),2.8,BLACK,8)
            m.rod(at(15.4),at(21.4),2.3,SILVER if j%2 else STEEL,8,.14)
    m.rod((-6,-19,0),(-6,-27,0),2.3,STEEL,7,.18)
    m.ring((-6,10,0),3.6,2,2,STEEL,12)
    for j,(x,y,a) in enumerate(((-4,14,-39),(0,17,-65),(5,18,-87),(10,17,-117))):
        link=Model()
        link.ring((0,0,0),3.48,1.98,1.9,WOOD if j==2 else STEEL,12)
        m.add(link,(x,y,0),(0,65 if j%2==0 else 0,a))
    grip=Model()
    haft(grip,-10,10,2.7,MAHOGANY,WOOD,6)
    bulb(grip,0,-10,0,3.3,STEEL)
    grip.ring((0,12,0),2.8,1.4,1.42,BRONZE,12)
    m.add(grip,(20,6,0),(0,0,38))


def scepter(m, ink):
    # Openwork cage surrounds a double-ended cut ruby.
    m.lathe([(-29,0),(-26,3),(-24,4.4),(-22,4.4),(-21,2.1),(-6,2.1),
             (-3,3.7),(-2,6),(0,6),(1,4)],
            [BRONZE,GOLD,BRASS,SUN,GOLD,GOLD,BRONZE,GOLD,SUN],10)
    for s in SIDES:
        sweep(m,[(0,.3,0,1.3),(s*6,6,0,1.6),(s*9,11,0,1.8),
                 (s*9,17,0,1.65),(s*5,22,0,1.72),(0,26,0,1.3)],GOLD,8,streak=SUN)
        sweep(m,[(s*9,15,0,1.1),(s*12,16,0,1.15),(s*15,14,0,.7),
                 (s*14,12,0,.28)],BRASS,7,streak=GOLD)
        bulb(m,s*8,9,0,1.76,GOLD)
    m.lathe([(4,0),(11,5.8),(14,6.8),(16,6.8),(19,4.7),(20,3.7)],
            [0xA80021,0xE90A26,RED,0xFF5971,0xFFA09D],8)
    m.ball((-2,16.5,5.85),(2.25,.95,.54),WHITE,8,4,(0,0,22))
    for j in range(8):
        t=j*tau/8
        m.rod((0,5,0),(6.7*cos(t),14,6.7*sin(t)),.18,0xFF425D,5)
    m.rod((0,24,0),(0,29,0),2.3,GOLD,8,0)


def rune(m, ink):
    # The rock has an irregular hexagonal cross section, a broken crown
    # and a solid, flat face for the inset turquoise channels.
    shale, moss, light=0x064855,0x15764A,0x04FFDA
    stone(m,0,-25,0,20,7,14,0x05273C)
    rings=[]
    for w,y,h in [(12,-21,0),(11,1,2),(9,16,3),(4,23,1)]:
        rings.append([(w*x,y+h*b,d) for x,d,b in
                      ((-.8,7,-1),(-1.04,3,.7),(-.82,-6,1),(.1,-8,.5),
                       (.94,-4,-.6),(1,4,-1),(.79,7,-.4))])
    # Flip the contour to keep the side normals facing outward.
    rings=[row[::-1] for row in rings]
    for a,b in zip(rings,rings[1:]):
        for j,c in enumerate((shale,0x054553,0x185B69,0x0D4750,0x146977,0x137885,0x0A5860)):
            m.face([a[j-1],a[j],b[j]],c)
            m.face([b[j],b[j-1],a[j-1]],c)
    m.face(rings[0][::-1],BLACK)
    m.face(rings[-1],0x15BAAA)
    for j in range(3):
        deco=Model()
        deco.box((0,0,0),(3.6,3.6,1.77),0x16746F,.34,(0,0,45))
        gem(deco,0,0,.85,1.1,1.4,.42,AZURE,4,False)
        m.add(deco,(1,j*7-9,-7.74),(0,180,0))
    for x,z,y in [(-12,6,-19),(0,9,-20),(12,2,-20),(8,-9,-21),(-9,-8,-20)]:
        stone(m,x,y-2,z,7,4,5,moss)
        stone(m,x+1,y,z,4.5,2,3,0x4ECE80)
    for points in [[(-5,11),(4,5),(-4,-1),(0,-6),(0,-14)],[(0,15),(0,3)],[(5,-4),(0,-9),(-5,-5)]]:
        for depth,r,c in ((7,1.66,0x073345),(7.8,1.15,light),(8.62,.48,0xBCFFF6)):
            m.path([(x,y,depth) for x,y in points],r,c,6)


def tarot(m, ink):
    for j in (-1,0,1):
        a=Model()
        a.box((0,0,0),(23,37,2),0x30092D,.74)
        a.box((0,0,0),(21.4,35.3,2.45),BRASS,.43)
        a.box((0,0,0),(20,34,2.7),0x5B236E,.4)
        for s in SIDES:
            for k in SIDES:
                star(a,7*s,13*k,1.95,2.15)
        a.ring((0,0,-1.42),7,6.2,.55,GOLD,14)
        a.box((0,0,-1.55),(6,6,.44),GOLD,rot=(0,0,45))
        if j<0:
            sweep(a,[(3,6,1.7,.32),(-3,5,1.7,1.6),(-5,0,1.7,2.2),
                     (-3,-5,1.7,1.5),(3,-6,1.7,.16)],GOLD)
        elif j==0:
            star(a,0,0,2,8)
        else:
            disc(a,0,0,1.75,5.5,.88,GOLD,12)
            stamp(a,ink,(0,0,2.34),10.4,10.4,(38,27,48,37))
            for i in range(10):
                t=i*tau/10
                a.rod((6*cos(t),6*sin(t),1.6),(8*cos(t),8*sin(t),1.6),.59,BRASS,6,.14)
        m.add(a,(j*12,abs(j)*-2,j*4.72),(0,0,-j*31))


def mirror(m, ink):
    a=Model()
    glass=(0x610BA2,0x850CF9,0xBF21FC)
    disc(a,0,0,0,14,3.5,BRONZE,24)
    for r,b,z,h,c in ((15,12.5,0,4,BRASS),(14.6,13.5,2.2,.8,SUN),
                      (13.5,12.5,2.14,.74,BRONZE),(12.7,11.7,2.5,1.3,GOLD),
                      (11,10,-2,.9,GOLD)):
        a.ring((0,0,z),r,b,h,c,24)
    disc(a,0,0,2,12,1.2,glass[1],24)
    face={(x,y):c for (x,y),c in ink.items()
          if (x-32)**2/120+(y-30)**2/269<1 and c%256>130}
    stamp(a,face,(0,0,2.73),22.4,22.7,(21,14,43,47))
    a.ring((0,0,2.9),11.95,11.4,.62,glass[2],24)
    a.ring((0,0,-2),7,6.4,.65,BRASS,14)
    for p in a.points:
        p[1]*=1.36
    m.add(a,(0,1,0),(-8,0,0))
    m.rod((-19,1,0),(19,1,0),1.45,BRONZE)
    for s in SIDES:
        bulb(m,17*s,1,0,2.7,GOLD)
        sweep(m,[(s*17,0,0,1.24),(s*16,-7,0,1.6),(s*13,-16,0,1.35),
                 (s*14,-23,0,1.2),(s*18,-24,0,1.34)],BRASS,9,streak=SUN)
        m.ball((s*18,-24,0),(3.8,1.8,5),GOLD)
        m.rod((s*12,-13,0),(s*15,-22,-7),1.24,BRONZE,7)
        bulb(m,0,s*21,0,2.5,GOLD)
    gem(m,0,21,1.2,1.36,2.4,1.4,ROSE,6)


def wings(m, span, rise, main, shade):
    # Cut, overlapping pinions are swept along a curved shaft, staggered
    # in depth like roof tiles. The smaller coverts wrap around their roots.
    for s in SIDES:
        for j in range(7):
            d=span*(1-.044*j)
            h=rise*(1-j*.155)
            a=Model()
            sweep(a,[(0,0,0,2.4),(.38*d*s,.27*h,0,3),
                     (.79*d*s,.61*h,0,2.35),(d*s,h,0,.28)],
                  main if j%2==0 else shade,8,streak=IVORY)
            for p in a.points:
                p[2]*=.55
            m.add(a,(s*5,-9-j*.7,j*.85-3))
        for j in range(4):
            m.ball((s*(8+j*1.65),-10+j*1.74,2),
                   (4.4,1.75,1.55),main,8,5,(0,0,s*31))


def ark(m, ink):
    blue, navy=0x189ACB,0x0C4166
    m.box((0,-5,0),(34,21,25),navy,1.25)
    for y,c in ((-16,BRASS),(-14,GOLD),(6,BRASS),(8,GOLD)):
        m.box((0,y,0),(38,2.7,28),c,.68)
    m.box((0,9,0),(34,2.6,25),blue,.45)
    for s in SIDES:
        for k in SIDES:
            m.box((s*16,-4,k*12),(4,19,4),GOLD,.74)
            clasp=Model()
            clasp.ring((0,0,0),2.7,1.6,2.4,BRASS,12)
            m.add(clasp,(s*13,-11,k*15),(0,90,0))
        m.rod((-24,-11,15*s),(24,-11,15*s),1.46,WOOD,10)
        for k in SIDES:
            bulb(m,24*k,-11,15*s,1.9,GOLD)
        for z in range(-6,7,3):
            m.box((17*s,-4,z),(1,15,1.65),blue)
        panel(m,0,-4,12.6*s,26,15,blue)
        m.ring((0,-4,13.3*s),6.8,4.7,1.4,GOLD,12)
        disc(m,0,-4,13.2*s,2.1,1.6,BRASS,8)
        m.rod((17*s,-4,0),(18.7*s,-4,0),5.5,GOLD,12)
        m.rod((18*s,-4,0),(19*s,-4,0),3.55,navy,10)
    a=Model()
    wings(a,12,12,GOLD,BRASS)
    m.add(a,(0,22,0))
    m.ball((0,11,0),(8,3,5),BRASS)
    gem(m,0,13,3.1,2.95,3.75,2.1,AZURE)


def astrolabe(m, ink):
    brass=0xC78F39
    # Recessed tympanum under a pierced rete and a raised rotating rule.
    disc(m,0,0,-1.25,21,2.6,BRONZE,32)
    disc(m,0,0,0,19,1,0xAA6932,32)
    for r,b,z,d,c in [(22,20,0,4.5,brass),(21.6,20.7,2.4,.68,SUN),
                       (20,17,1,1.6,0x59331E),(17,16,2,1.1,GOLD),
                       (12,11,1,.9,0xF2C982),(19,18,-2.6,.8,GOLD)]:
        m.ring((0,0,z),r,b,d,c,32)
    for j in range(48):
        a=j*tau/48
        m.box((18.6*cos(a),18.6*sin(a),2.2),(2.3 if j%4==0 else 1.2,.58,.96),
              SUN if j%4 else GOLD,rot=(0,0,j*7.5))
    m.ring((0,-3,3.45),12,10.6,1.4,GOLD,24)
    for j in range(8):
        a=j*tau/8
        x,y=13.6*cos(a),13.6*sin(a)
        m.rod((0,-3,3),(x,y,3),.54,brass,6)
        star(m,x,y,3.5,2.1)
        disc(m,x,y,-2.6,.86,.72,SUN,8)
    for j in (0,1):
        m.box((0,0,5.5 if j==0 else -3.3),(45,1.5,1.5),brass,.4,(0,0,39-j*72))
    m.rod((-16,-13,6.25),(17,13.8,6.25),.53,SUN,6)
    disc(m,0,0,5,3.1,5,BRONZE,12)
    gem(m,0,0,7,1.9,1.9,1.5,AZURE)
    for s in SIDES:
        bulb(m,22*s,0,0,1.6,GOLD)
    m.ring((0,27,0),5.45,3.88,2,GOLD,18)
    m.box((0,22,0),(5,4,5),BRASS,.7)


def halo(m, ink):
    wings(m,20,23,WHITE,0xC4D0ED)
    m.ring((0,-7,0),8.9,5.8,5,BRONZE,18)
    gem(m,0,-7,2.8,6.5,6.5,5.2,(0xCC3C2B,0xFD8220,SUN),10)
    bulb(m,0,-7,-2.4,6,BRASS)
    # Curl each tongue of fire around the upper rim of the sun.
    for j in range(7):
        x=(j-3)*2.45
        h=20-abs(j-3)*3.1-(j%2)*2.5
        sweep(m,[(x*.8,-4,-1,2.15),(x,2,-1.5,2.86),
                 (x+1.45,h*.65,-1,1.87),(x-.8,h,.6,.22)],
              0xE14D1F if j%2 else 0xFF9921,7,streak=GOLD)
    bulb(m,0,3,1,6.85,GOLD)
    sweep(m,[(-.1,0,3,3.6),(-3,6,4,3.5),(.6,11,3,1.92),(-1,14,1,.16)],SUN,9)
    for s in SIDES:
        bulb(m,7.5*s,-8,3,1.65,GOLD)


def lotusgem(m, ink):
    # A brilliant-cut heart with a separate girdle, table, pavilion and
    # radial facets. The two lobes have their own crown highlights.
    shape=[(0,-13),(11,-3),(16,3),(16,9),(13,14),(7,15),
           (3,13),(0,10),(-3,13),(-7,15),(-13,14),(-16,9),(-16,3),(-11,-3)]
    def rim(k,z):
        return [(k*x,k*y+4,z) for x,y in shape]
    rows=[rim(.1,-11),rim(1,-2),rim(1,2),rim(.65,9)]
    m.face(rows[0][::-1],0xAB138B)
    for j,colors in enumerate(((0xA70081,0xDD29A3),(0xD70998,0xA8037D),
                               (0xFC50D8,0xFF9BEE))):
        a,b=rows[j],rows[j+1]
        for i in range(len(a)):
            m.face([a[i-1],a[i],b[i]],colors[i%2])
            m.face([b[i],b[i-1],a[i-1]],colors[(i+1)%2])
    m.face(rows[-1],0xFB68DC)
    m.poly([(-10,8),(-5,13),(-2,11),(-7,7)],8.7,9.28,0xFFBDF1)
    gem(m,6,10.5,9,2.1,3.25,.62,(0xFEC7FF,WHITE,WHITE),4,False)
    # Broad cupped petals wrap around the heart. Each one has a folded
    # midrib and an individual gold edge, not a single revolved cup.
    for j in range(10):
        petal=Model()
        h=11.5-9*cos(tau*j/10)
        sections=[]
        for y,w,z,d in [(-15,2,3,1.5),(-11,4,10,3),(-5,6.1,15,3.7),
                        (0,5.65,16,2.6),(h*.71,5,17,2.42),(h*.89,3.6,16.6,1.9),(h,.62,15.9,1.2)]:
            sections.append([(-w,y,z),(0,y,z+d),(w,y,z),(0,y,z-d*.48)])
        for a,b in zip(sections,sections[1:]):
            for k in range(4):
                petal.face([a[k-1],a[k],b[k],b[k-1]],(BRASS,GOLD,0xECA932,0xCC7E25)[k])
            petal.rod(a[1],b[1],.48,SUN,6)
        petal.face(sections[-1],SUN)
        bulb(petal,0,h,15.9,1.25,GOLD)
        if j%2==0:
            petal.rod((0,-10,12),(0,-16,13),.56,GOLD,6)
            petal.rod((0,-15,13),(0,-19,13),.46,GOLD,8,2.1)
            bulb(petal,0,-19,13,2.1,GOLD)
        m.add(petal,rot=(0,j*36,0))
    puck(m,0,-14,0,7,3.4,BRASS)
    puck(m,0,-16,0,5,2,GOLD)


def build(m, index, ink):
    builders = (
        crown, chalice, grimoire, cauldron, helm,
        buckler, axe, sword, wand, hat,
        harlequin, keyring, scroll, genie, throne,
        forge, flail, scepter, rune, tarot,
        mirror, ark, astrolabe, halo, lotusgem,
    )
    builders[index](m, ink)
