"""Playroom collectibles. +Y up, +Z front, dimensions relative to each toy."""
from math import cos, sin, tau
from mesh import Model
from figures import _carve
from wander import disc, column, sections, wheel
from wildlife import eye
from showtime import star


INK, DARK, STEEL, SILVER = 0x191528, 0x3A354D, 0x778198, 0xB7CBE0
WHITE, MILK, CREAM, LEMON = 0xFFFEFA, 0xE7F0FF, 0xFFF1CC, 0xFFF062
GOLD, SUN, ORANGE, COPPER = 0xFFBC18, 0xFFE32D, 0xFA6F19, 0xB75312
RED, BERRY, MAROON, PINK = 0xEF3145, 0xBF1647, 0x741E3C, 0xFF78A1
MINT, SKY, ICE, BLUE = 0x21DAB0, 0x3FB8FF, 0xA4FAFE, 0x2258CB
NAVY, VIOLET, PURPLE = 0x152E6B, 0x8857E6, 0x513386
PINE, LEAF, LIME = 0x116652, 0x38C44D, 0xA1E135
WOOD, TAN, BARK = 0xA55D34, 0xE9AC64, 0x602633
BOTH = (-1, 1)


def marble(m, x, y, z, r, c, n=10):
    m.ball((x,y,z),(r,r,r),c,n,n//2+1)
    m.ball((x-.43*r,y+.43*r,z+.76*r),(.26*r,.19*r,.14*r),WHITE,6,4,(0,0,24))


def yoho(m, ink):
    body, shade, rim = 0xED4A48,0xB03633,0x73202E
    p=Model()
    disc(p,0,0,0,4.48,11.1,rim,14)
    for j in range(3):
        p.ring((0,0,(j-1)*1.01),10.14-j*.41,4.31,.93,GOLD,20)
    for s in BOTH:
        cup=Model()
        cup.lathe([(1.51,16.16),(2.13,18.36),(3.84,19.57),(6.79,19.73),
                   (8.73,19.12),(9.67,17.31),(9.81,13.56),(9.28,12.38),
                   (8.39,11.99),(8.47,11.28)],
                  [rim,rim,shade,body,body,body,shade,rim,body],24)
        p.add(cup,rot=(90*s,0,0))
        crest=Model()
        star(crest,0,0,9.71,7.46,0xF9D20F)
        p.add(crest,rot=(0,90-90*s,0))
    # Thread leaves tangentially from the axle before doubling into a finger loop.
    _carve(p,[(-7.6,-2,0,.66),(-12.14,-14,0,.67),(-18.11,-20.17,1.33,.64),
              (-25.92,-19.81,2.61,.67),(-29.1,-15.71,3,.71),(-28.72,-10.43,3.31,.72),
              (-25.31,-7.11,2.64,.69),(-19,-7.8,1.43,.72),(-14,-13.83,.21,.68),
              (-13.21,-16.16,-.67,.58)],0xF9D20F,8,streak=LEMON)
    p.ball((-14.46,-14.79,-.31),(1.59,1.42,1.38),GOLD,8,4)
    m.add(p,rot=(-31,-13,-8))


def kite(m, ink):
    p=Model()
    tips=[(0,21,0),(19,2,0),(0,-16,0),(-19,2,0)]
    panels=[(0x940AAD,0x2822B6),(0x3FAAF7,0x42C481),
            (0xAFE018,0xF9EB07),(0xFA9305,0xE50301)]
    # Eight dyed facets bow over curved spars. Double the paper so it reads from behind.
    center=(0,2,4.13)
    for i,(a,b) in enumerate(zip(tips,tips[1:]+tips[:1])):
        mid=((a[0]+b[0])*.5,(a[1]+b[1])*.5,1.18)
        for face,c in zip(([center,mid,a],[center,b,mid]),panels[i]):
            p.face(face,c)
            p.face([(x,y,z-.31) for x,y,z in face[::-1]],c)
        _carve(p,[(*a,.69),(*mid,.74),(*b,.71)],0xA86634,7,streak=TAN)
        p.ball(a,(.94,.93,.94),BARK,7,4)
    _carve(p,[(-19,2,0,.59),(0,2,4,.79),(19,2,0,.6)],WOOD,7)
    _carve(p,[(0,-16,0,.58),(0,2,4.21,.73),(0,21,0,.56)],WOOD,7)
    for a in [(-14.41,2,.69),(14.41,2,.69),(0,-11,.81)]:
        p.rod(a,(0,1,-6),.26,CREAM,5)
    p.ball((0,1,-6),(.79,.84,.78),WOOD,7,4)
    _carve(p,[(0,-15,0,.41),(-1,-19,0,.49),(1.41,-23,1,.48),
              (.42,-29,1,.47),(-4.43,-32,1.44,.39),(-7.26,-32.11,2,.32)],GOLD)
    for x,y,z,r,c in [(0,-18.47,0,1.01,ORANGE),(1,-25,1,.66,LEAF),(-4,-32,2,.53,RED)]:
        for s in BOTH:
            p.rod((x,y,z),(x+4.44*r*s,y-.36,z-.31),.51*r,c,5,2.11*r)
        p.ball((x,y,z),(1.21*r,1.64*r,1.31*r),COPPER if r>1 else GOLD,7,4)
    m.add(p,rot=(1,-13,-5))


def cubepuzzle(m, ink):
    # Begin solved and turn complete outer layers so edge and corner pieces stay valid.
    sides=[((1,0,0),0xE83A61),((-1,0,0),0xFF803B),((0,1,0),0xFCD369),
           ((0,-1,0),MILK),((0,0,1),0x6B6BF1),((0,0,-1),0x4BE76A)]
    pieces={}
    for x in (-1,0,1):
        for y in (-1,0,1):
            for z in (-1,0,1):
                xyz=(x,y,z)
                pieces[xyz]=[(n,c) for n,c in sides if sum(a*b for a,b in zip(n,xyz))==1]
    for axis,layer in [(0,1),(2,-1),(1,-1),(0,-1),(2,1),(1,1),(0,1),(2,1)]:
        def spin(v):
            t=list(v)
            a,b=(axis+1)%3,(axis+2)%3
            t[a],t[b]=-t[b],t[a]
            return tuple(t)
        pieces={spin(k) if k[axis]==layer else k:
                [(spin(n),c) for n,c in patches] if k[axis]==layer else patches
                for k,patches in pieces.items()}
    p=Model()
    for key,patches in pieces.items():
        if not patches: continue
        center=tuple(10.11*k for k in key)
        p.box(center,(10,10,10),0x291930,.78)
        for n,c in patches:
            p.box(tuple(x+v*5.11 for x,v in zip(center,n)),
                  tuple(.91 if v else 9.16 for v in n),c,.43)
    m.add(p,rot=(13,-26,0))


def watergun(m, ink):
    fire,tangerine,sun,jade=0xF46B0B,0xF99D29,0xF9C337,0x3A8A78
    p=Model()
    p.box((-4.61,2.56,0),(20.54,10.11,10.64),fire,2.41)
    p.box((-4.86,4.63,0),(18.28,11.37,10.92),tangerine,3.16)
    # Water reservoir with a carry slot, ribbed filler cap and a translucent level gauge.
    for side in BOTH:
        p.box((-4.81,5.84,5.31*side),(10.61,3.86,.74),COPPER,.36)
        p.box((-5.77,5.92,5.71*side),(7.81,2.17,.49),0x9A4404,.21)
        p.box((.72,6.41,5.59*side),(1.06,1.77,.61),LEMON,.24)
    p.rod((-16.11,2,0),(-13.41,2,0),4.37,COPPER,10)
    p.rod((-17.71,2,0),(-15.41,2,0),3.96,sun,10)
    p.box((-18.17,-5.71,0),(7.62,21.18,7.23),tangerine,1.61,rot=(0,0,-32))
    for j in range(3):
        p.box((-18.54-j*1.27,-6.82-j*2.09,0),(7.91,.87,7.58),fire,.36,rot=(0,0,-32))
    _carve(p,[(-8.36,-1,0,.87),(-9.66,-6.14,0,.92),(-11.71,-7.16,0,.94),
              (-17.44,-7.11,0,.92)],fire,6)
    p.box((-11.88,-3.12,0),(1.71,4.76,2.14),jade,.48,rot=(0,0,-14))
    p.rod((4,3.41,0),(7.81,3.41,0),5.14,COPPER,12)
    p.rod((6.54,3.41,0),(19.32,3.41,0),5.67,sun,12)
    p.rod((18.52,3.41,0),(20.51,3.41,0),5.89,0xFFA324,12)
    p.rod((20.39,3.41,0),(21.51,3.41,0),3.19,jade,12)
    p.rod((21.44,3.41,0),(21.93,3.41,0),1.67,PINE,10)
    p.box((2.71,-6.61,0),(6.73,14.16,6.51),jade,1.31,rot=(0,0,13))
    for j in (-1,0,1):
        p.box((2.86+j*2.12,-7,0),(.96,11.33,6.96),0x5FC5A6,.41,rot=(0,0,13))
    m.add(p,rot=(0,-15,27))


def jackbox(m, ink):
    hot, peach, shadow = 0xF71569,0xFBAF67,0x5C468B
    m.lathe([(0,7.76),(.98,8.66),(1.78,8.63),(2.67,5.57),(3.17,3.72)],
            [INK,STEEL,SILVER,DARK],14)
    _carve(m,[(3.07*sin(tau*j/12),2.36+.28*j,3.07*cos(tau*j/12),.79)
              for j in range(50)],STEEL,7,(0,1,0),SILVER)
    m.box((0,22.11,0),(16.78,14,15.31),peach,.96)
    m.box((0,15.66,0),(17.71,2.17,16.35),hot,.61)
    m.box((0,29.04,0),(17.71,1.48,16.38),hot,.51)
    m.box((0,29.76,0),(15.72,.42,14.54),INK,.2)
    p=Model()
    star(p,0,22.61,8.21,5.42,LEMON)
    for s in BOTH:
        disc(p,s*1.46,22.77,10,.44,.81,INK,7)
    for i in range(4):
        m.add(p,rot=(0,i*90,0))
    for s in BOTH:
        for t in BOTH:
            m.box((s*7.81,22.39,t*7.06),(1.71,13.71,1.69),0xAF584D,.28)
    m.box((0,37.36,-10.21),(17.63,16.44,2.32),shadow,.83,rot=(-19,0,0))
    m.box((0,37.29,-9.19),(15.81,14.59,1.76),peach,.57,rot=(-19,0,0))
    m.rod((7.33,23.11,0),(11.93,23.11,0),1.42,STEEL,8)
    m.rod((11.71,23.11,0),(11.98,30.13,0),.93,GOLD,7)
    m.rod((11.83,30.1,0),(16.89,30.1,0),1.17,STEEL,7)
    marble(m,16.23,30.13,0,2.66,PINK,8)
    m.ball((0,32.1,0),(5.31,4.14,4.39),shadow)
    for i in range(8):
        a=tau*i/8
        m.ball((5.03*sin(a),32,4.54*cos(a)),(2.21,1.34,1.54),hot if i%2 else PINK,7,4)
    m.ball((0,37.4,.91),(7.21,7.18,6.91),WHITE,14,8)
    for s in BOTH:
        for j in (-1,0,1):
            m.ball((s*(6.31+1.27*cos(j*2)),38.66+j*2.13,.54),(2.81,2.31,3.71),hot,8,5)
        eye(m,(s*2.63,38.76,7.11),.93,aspect=1.63)
        m.ball((s*4.11,36.63,6.54),(1.21,.68,.73),PINK,8,4)
    marble(m,0,37.11,7.81,1.51,hot)
    _carve(m,[(-2.66,35.68,6.99,.42),(-1.14,34.49,7.21,.57),
              (1.31,34.51,7.21,.56),(2.64,35.61,7,.42)],INK,6)
    m.rod((-1,42.17,0),(-3.31,50.23,0),4.64,GOLD,12,.39)
    m.rod((-1.35,43.24,0),(-1.77,44.56,0),4.35,LEMON,12,3.84)
    marble(m,-3.3,50.27,0,1.72,hot,8)


def paddle(m, ink):
    red, oxblood, birch=0xE62C39,0xA40E1D,0xF4C894
    p=Model()
    # Laminated wooden blade, positive red rubber and black reverse.
    rings=[(-8,3.71),(-6,8.26),(-3,12.17),(2.41,15.26),(10,16.19),
           (16,15.26),(21,12.17),(24.43,7.61),(26.22,2.16)]
    sections(p,[(0,y,0,r,2.57) for y,r in rings],[birch]*8,24)
    for s in BOTH:
        rubber=Model()
        rubber.lathe([(-1.56,15.41),(-.76,16.03),(.83,15.92),
                      (1.31,15.38),(1.51,11.33),(1.61,3.28)],
                     [oxblood,oxblood,red,red,red] if s==1 else [DARK,INK,INK,INK,INK],24)
        p.add(rubber,(0,10.44,s*2.1),(90*s,0,0))
    p.box((0,-5.66,0),(8.71,3.11,4.26),birch,1.02)
    sections(p,[(0,-24,0,3.82,2.34),(0,-23.11,0,4.18,2.81),(0,-21.61,0,3.91,2.81),
                (0,-9.11,0,3.23,2.29),(0,-6.1,0,4.31,2.19)],
             [BARK,WOOD,0xD39972,TAN],12)
    for s in BOTH:
        p.box((0,-15.02,2.37*s),(1.16,16.32,.71),birch,.24,rot=(-2.13*s,0,0))
        for j in range(4):
            p.rod((-2.91,-10.61-j*3,1.06*s),(2.84,-9.31-j*3,1.07*s),.27,WOOD,5)
    m.add(p,rot=(-16,4,-32))
    marble(m,10.61,-14.26,6.31,4.42,WHITE,14)


def marbles(m, ink):
    red, lime, peach, sky=0xEB2858,0xB1F237,0xF9914B,0x4C95DB
    m.box((0,2.13,0),(38,4.88,38),0x875449,1.31)
    m.box((0,4.61,0),(37.76,1.43,37.76),TAN,.57)
    # A continuous U-shaped chute drops around the hub to a wooden catch basin.
    prev=None
    path=[]
    profile=[(-3.81,1.54),(-2.99,1.88),(-2.21,.17),(0,-.47),
             (2.21,.17),(2.99,1.88),(3.81,1.54),(3.03,-1.21),(0,-1.94),(-3.03,-1.21)]
    for i in range(58):
        a=tau*(i/36+.05)
        y=39-i*.51
        x,z=12.14*sin(a),12.14*cos(a)
        path.append((x,y,z))
        row=[(x+u*sin(a),y+h,z+u*cos(a)) for u,h in profile]
        c=[peach,red,0x82DE17,lime,0x22BE82][i//12]
        if prev:
            m.bridge(prev,row,c)
        else:
            m.face(row[::-1],LEMON)
        prev=row
    m.face(row,GOLD)
    for j in (3,12,21,30):
        x,y,z=path[j]
        px,pz=1.46*x,1.46*z
        column(m,px,pz,[(5,2.46),(7.53,2.46),(8.27,1.61),(y-3.14,1.61),
                         (y-2.79,2.01),(y-1.31,2.01)],[BERRY,RED,sky,BERRY,RED])
        m.rod((px,y-2.21,pz),(x,y-2.21,z),1.17,red,7)
    column(m,0,0,[(5,3.46),(7,3.11),(8,2.34),(36,2.34),(37.21,4.42),
                  (39.31,6.11),(40.11,6.32),(40.31,5.28),(38.31,3.41)],
           [WOOD,peach,0x81C1F9,BERRY,red,red,LEMON,GOLD])
    marble(m,0,44.26,0,6.11,0x25C4FF,14)
    for i,c in [(7,LEMON),(22,VIOLET),(41,red)]:
        x,y,z=path[i]
        marble(m,x,y+2.21,z,2.61,c)
    m.box((0,6.36,0),(9.51,2.31,8.71),WOOD,.88)


def rockettoy(m, ink):
    ruby,red,blue,dusk = 0x961438,0xF9345B,0x677AB0,0x34466C
    m.lathe([(5.31,3.41),(7.91,2.87),(8.06,4.16),(10.26,5.1),
             (12.61,5.86),(35.61,5.92),(37,5.72),(38.47,4.58),
             (39.28,4.46),(39.8,4.76),(46.61,.21)],
            [dusk,STEEL,dusk,ruby,red,PINK,red,INK,dusk,blue],16)
    for i in range(4):
        fin=Model()
        fin.poly([(4.77,17.81),(7.11,17.22),(11.44,11.31),
                  (11.71,.54),(10.04,0),(8.21,6.76),(4.77,8.71)],-1.07,1.07,dusk)
        fin.rod((5.11,17.52,0),(11.41,11.56,0),.91,blue,6)
        fin.box((10.77,.68,0),(2.74,1.41,2.66),INK,.47)
        m.add(fin,rot=(0,i*90,0))
    for s in BOTH:
        emblem=Model()
        r=5.29
        pts=[(sin(i*tau/10)*r*(.44 if i%2 else 1),
              28.23+cos(i*tau/10)*r*(.44 if i%2 else 1)) for i in range(10)]
        # Follow the curvature of the rocket so each point sits flush with the hull.
        def bend(x, y):
            return 6.11*sin(x/6.11),y,6.11*cos(x/6.11)
        for j,(x,y) in enumerate(pts):
            u,v=pts[j-1]
            center=bend(0,28.23)
            # Subdivide the decal over the curved body to keep the tips above the red paint.
            for layer in range(1,5):
                row=[bend(((layer-k)*x+k*u)/4,
                          ((layer-k)*y+k*v+(4-layer)*28.23)/4)
                     for k in range(layer+1)]
                for k in range(layer):
                    emblem.face([row[k],row[k+1],prev[k] if layer>1 else center],WHITE)
                    if k:
                        emblem.face([row[k],prev[k],prev[k-1]],WHITE)
                prev=row
        m.add(emblem,rot=(0,90-90*s,0))
    m.box((-2.68,34.11,5.19),(1.81,1.19,.62),MILK,.24,rot=(0,-21,0))
    m.rod((0,5.9,0),(0,3.31,0),2.94,ORANGE,10,.84)


def pinwheel(m, ink):
    m.rod((0,-1,-4.31),(0,36,-4.31),1.22,WOOD,10)
    m.rod((0,-1.26,-4.31),(0,1.31,-4.31),1.38,TAN,10)
    disc(m,0,34,0,1.34,12.31,STEEL,10)
    # Fold one corner of each triangular vane forward and back into the center tack.
    for i,(base,inner,tip) in enumerate([(0xFB5842,0xD53B2C,0xFF9075),
                                        (0xFAE583,0xEDB736,LEMON),
                                        (0x98BC6D,0x7A964B,LIME),
                                        (0x66B6CF,0x317B9A,ICE)]):
        p=Model()
        prev=None
        for j in range(11):
            u=j/10
            x=12.91*u
            a=u*tau*.5
            outer=(x,12.91*u,-1.76*u)
            inner_edge=(-5.13*sin(a)-2.71*sin(2*a),12.73*sin(a),5.76*u+2.61*sin(a))
            row=[outer,inner_edge,(inner_edge[0],inner_edge[1],inner_edge[2]-.41),
                 (x,outer[1],outer[2]-.41)]
            if j==0:
                row=[(.31,.21,.09),(-.42,.24,.18),(-.42,.24,-.23),(.31,.21,-.32)]
            if prev:
                for k,c in enumerate([tip,base,tip,inner]):
                    p.face([prev[k-1],prev[k],row[k],row[k-1]],c)
            else:
                p.face(row[::-1],base)
            prev=row
        p.face(row,base)
        m.add(p,(0,34,0),(0,0,i*90+13))
    disc(m,0,34,4.71,3.11,1.88,COPPER)
    marble(m,0,34,5.76,2.81,GOLD,12)


def rubberduck(m, ink):
    sun,honey,light,orange = 0xFBE546,0xFAC702,0xFCF584,0xFB9B28
    p=Model()
    sections(p,[(0,0,1,11,13.51),(0,2.31,1,14.17,17.13),
                (0,7.12,0,16.51,19.67),(0,12,0,16.12,19.13),
                (0,17.34,1,13.76,16.41),(0,21,3.61,8.67,10.26)],
             [0xBC8101,honey,sun,sun,honey],20)
    _carve(p,[(0,9.91,-10.21,8.41),(0,15.16,-14.63,7.51),
              (0,22.11,-18.42,4.06),(0,25.17,-18.86,1.11)],sun,12,(1,0,0),light)
    for s in BOTH:
        p.ball((s*13.31,11.43,-1.91),(4.86,5.31,9.61),honey,12,6,rot=(16,0,0))
        p.ball((s*14.36,12.34,-2.13),(4.21,5.28,9.41),sun,12,6,rot=(16,0,0))
        p.ball((s*16.82,15.26,-4.93),(1.31,1.76,3.21),light,8,4,rot=(14,0,0))
    p.ball((0,28.13,7.84),(14.31,13.81,14.27),sun,18,10)
    for s in BOTH:
        eye(p,(s*8.43,30.37,19.33),1.64,0x302120,aspect=1.28)
    p.ball((0,24.81,23.11),(7.63,2.38,6.86),0xE36813,14,6,rot=(-7,0,0))
    p.ball((0,26.06,23.76),(7.73,1.14,7.04),0xAA4612,14,6,rot=(2,0,0))
    p.ball((0,27.31,23.71),(8.18,2.07,7.58),orange,14,6,rot=(-5,0,0))
    p.ball((0,27.79,20.74),(5.93,2.53,3.81),orange)
    for s in BOTH:
        p.ball((s*2.63,29.71,23),(.68,.41,.79),COPPER,8,4)
    p.ball((1.31,40.86,6.76),(2.47,2.58,2.93),sun,9,5,rot=(18,0,0))
    p.ball((-3.33,38.91,14.39),(2.61,1.84,1.14),light,9,5,rot=(-31,0,0))
    m.add(p,rot=(0,-34,0))


def skates(m, ink):
    pink, plum, blush, jade, mint=0xCB2B8B,0xA3197E,0xE765BC,0x128478,0x23B699
    # Sweep the boot up from the sole, shifting the last toward the ankle at the heel.
    sections(m,[(0,10,0,18.31,7.11),(0,11.51,0,19.13,7.81),(0,12.72,0,19.17,7.91),
                (0,13.71,0,18.71,7.68),(0,16.61,0,18.99,7.86),
                (-.71,18.96,0,17.91,7.66),(-4.11,21.31,0,14.38,7.21),
                (-6.71,25,0,11.31,6.84),(-8.31,30.93,0,8.84,6.73),
                (-8.84,36.81,0,7.79,6.62),(-8.86,37.94,0,7.31,6.41),
                (-8.86,38,0,6.26,5.09),(-8.86,34,0,5.86,4.91)],
             [BARK,WOOD,TAN,plum,pink,blush,pink,pink,pink,blush,MILK,DARK],20)
    m.box((-11.31,9.81,0),(11.91,3.21,12.01),WOOD,.81)
    m.box((.31,9.71,0),(31,2.24,9.61),DARK,.63)
    for x in (-12.16,11.21):
        m.box((x,7.86,0),(5.27,4.31,7.14),STEEL,.77)
        disc(m,x,4.96,0,1.36,20.23,STEEL,10)
        for s in BOTH:
            disc(m,x,4.93,s*7.31,4.97,5.36,jade,14)
            disc(m,x,4.93,s*9.51,4.81,1.58,mint,14)
            disc(m,x,4.93,s*10.26,3.23,.76,0x0C434C,12)
            disc(m,x,4.93,s*10.68,1.71,.72,STEEL,10)
            disc(m,x,4.93,s*11.06,.87,.5,MILK,7)
    m.rod((14.47,10.21,0),(17.66,5.69,0),1.28,SILVER,8)
    m.rod((16.58,6.83,0),(18.76,3.73,0),2.73,BERRY,10,3.19)
    # A padded tongue under criss-cross laces and metal eyelets.
    path=[(-3.92,36.39),(-2.45,31.91),(-.51,28.01),(2.21,24.61),(5.43,21.61),(9.71,19.24)]
    _carve(m,[(x-.61,y,.02,3.78) for x,y in path],plum,9)
    for j,(x,y) in enumerate(path):
        for s in BOTH:
            disc(m,x,y,s*4.27,1.31,1.57,0x491B48,8)
            disc(m,x,y,s*5.06,.87,.68,CREAM,8)
            if j+1<len(path):
                a,b=path[j+1]
                _carve(m,[(x,y,s*5.23,.49),(x+2.63,y+1.14,s*3.41,.56),
                          ((x+a)*.5+3.54,(y+b)*.5+2.39+s*.49,0,.61),
                          (a+2.36,b+1.13,-s*3.42,.56),(a,b,-s*5.19,.49)],
                       CREAM,6,(0,1,0))
    m.box((-15.61,36.81,0),(2.71,7.14,3.13),VIOLET,.78,rot=(0,0,17))


def skateboard(m, ink):
    teal, edge, tire=0x068F93,0x1E2825,0xDAB012
    p=Model()
    prev=None
    # The curved kicktails and shallow transverse concavity are built into the deck.
    for x,w,h in [(-27.41,.81,-3.6),(-26,4.12,-3.27),(-23.41,6.07,-2.62),
                  (-20.31,6.68,-1.12),(-16,6.77,0),(-10,6.84,0),(10,6.84,0),
                  (16,6.77,0),(20.31,6.68,-1.12),(23.41,6.07,-2.62),
                  (26,4.12,-3.27),(27.41,.81,-3.6)]:
        row=[(x,u*w,h+z-.43*u*u) for u,z in
             [(-1,0),(-.89,.62),(0,.62),(.89,.62),(1,0),(.99,-.94),(0,-1.24),(-.99,-.94)]]
        if prev:
            for i,c in enumerate([edge,teal,teal,teal,teal,DARK,edge,edge]):
                p.face([prev[i-1],row[i-1],row[i],prev[i]],c)
        else:
            p.face(row,edge)
        prev=row
    p.face(row[::-1],edge)
    # Painted flame, bright core and independent speed marks.
    p.poly([(-11,-.94),(-8.77,1.89),(-5.61,2.41),(-2.64,1.91),(1.68,3.31),
            (-.54,1.13),(3.81,1.51),(5.86,3.14),(5.17,4.91),(8.31,3.38),
            (8.94,.68),(7.09,-.71),(2.09,-.82),(5.74,-2.81),(2.81,-3.73),
            (-2.91,-2.16),(-5.89,-3.36),(-8.81,-2.92)],.07,.82,0xF07936)
    p.poly([(-9.61,-.39),(-6.67,1.13),(-4.73,.21),(-1.71,.47),(-3.62,-.64),
            (.71,-1.45),(-4.46,-1.16),(-7.91,-2.1)],.76,.94,GOLD)
    for x in (-14.34,14.34):
        p.box((x,0,.91),(6.67,5.14,1.49),edge,.37)
        p.box((x,0,2.39),(3.91,4.16,2.31),SILVER,.61)
        disc(p,x,0,3.52,1.41,1.34,STEEL,8)
        p.rod((x,-7.63,4),(x,7.63,4),.92,SILVER,8)
        for s in BOTH:
            u=x-2.16 if x>0 else x+2.16
            p.rod((x,5.47*s,4),(x,8.31*s,4),2.41,tire,12)
            p.rod((x,7.16*s,4),(x,8.38*s,4),2.46,LEMON,12)
            p.rod((x,8.31*s,4),(x,8.79*s,4),1.21,STEEL,8)
            disc(p,u,1.71*s,-1.26,.47,.51,STEEL,7)
    m.add(p,rot=(-8,-6,38))


def snowglobe(m, ink):
    dark, cherry, base, glass=0x602A24,0xA64344,0x9CBFEB,0xBBEEFC
    m.lathe([(0,14.21),(1.07,16.62),(2.98,16.63),(4.11,15.52),(6.83,15.51),
             (7.43,16.61),(8.72,16.26),(9.41,14.71),(10.81,11.38),(11.17,5.37)],
            [dark,cherry,dark,cherry,dark,cherry,MILK,WHITE,WHITE],20)
    m.box((0,4.41,15.58),(9.61,2.91,1.21),0xDA8071,.41)
    # Open front, icy inner wall and bright glass lip leave the snowman unobscured.
    prev=None
    for y,r in [(8,14.31),(12.71,17.84),(19.41,20.17),(25.16,20.34),
                (31.16,18.84),(37.12,14.73),(41.26,8.73),(43.14,2.06),(43.29,.41)]:
        row=[(r*sin(a*tau/32),y,r*cos(a*tau/32)) for a in range(32)]
        if prev:
            for j in range(32):
                if (y<=37.12 and j in (*range(7),*range(27,32))): continue
                a,b,c,d=prev[j-1],prev[j],row[j],row[j-1]
                m.face([a,b,c,d],base if y<26 else glass)
                m.face([(x*.98,v,z*.98) for x,v,z in (d,c,b,a)],glass if j<17 else base)
        prev=row
    m.face(prev,WHITE)
    for s in BOTH:
        _carve(m,[(s*r*.924,y,r*.383,.47) for y,r in
                  [(8,14.31),(12.71,17.84),(19.41,20.17),(25.16,20.34),
                   (31.16,18.84),(37.12,14.73)]],base,6)
    _carve(m,[(14.73*sin(i*tau/32),37.12,14.73*cos(i*tau/32),.61)
              for i in range(-6,7)],WHITE,6,(0,1,0))
    for x,y,z,r in [(-15.31,31.71,10.51,1.52),(-13.41,34.26,10.68,1),
                    (17.2,26.64,10.74,1.02),(16.11,29,10.41,.93),(-6.31,40,9.62,1.61),
                    (-12.31,18,4,.78),(11.53,29,3,.84),(-2.61,31.61,4,.64)]:
        m.ball((x,y,z),(r,r*.91,r),WHITE,7,4)
    # An etched six-point snowflake catches highlights on the far glass.
    for j in range(6):
        a=j*tau/6
        def cut(x, y):
            return x*cos(a)+y*sin(a),22-x*sin(a)+y*cos(a),-20.36+.024*y*y
        _carve(m,[(*cut(0,0),.31),(*cut(0,4.81),.44),(*cut(0,8.61),.37)],WHITE,5)
        for side in BOTH:
            m.rod(cut(0,4.11),cut(side*2.31,6.31),.36,WHITE,5)
    m.rod((-6.71,9.44,-3.21),(-6.71,19,-3.21),1.81,BARK,7)
    for i in range(4):
        y=12.13+i*4.34
        r=7.86-1.17*i
        m.rod((-6.71,y,-3.21),(-6.71,y+8.14,-3.21),r,PINE if i<2 else LEAF,9,.48)
        m.rod((-6.71,y+2.51,-3.21),(-6.71,y+8.83,-3.21),r*.81,WHITE,9,.16)
    m.ball((3.26,15.61,2.21),(5.86,6.11,5.38),WHITE,12,7)
    m.ball((3.21,23.21,2.43),(4.54,4.43,4.44),WHITE,12,7)
    column(m,3.21,2.41,[(18.99,4.11),(20.21,4.91),(20.86,4.17)],[MAROON,RED])
    m.box((.48,17.21,6.86),(1.69,6.44,1.31),RED,.37,rot=(0,0,-12))
    for s in BOTH:
        disc(m,3.24+s*1.66,23.86,6.51,.54,.8,INK,7)
    for j in (13,15,17):
        disc(m,3.31,j,7.34,.61,.95,INK,7)
    m.rod((3.41,22.91,6.54),(6.31,23.34,10.61),.78,ORANGE,8,.23)
    column(m,3.21,2.44,[(25.91,4.91),(26.89,4.91),(27.03,3.21),(30.43,3.21)],
           [dark,RED,cherry],12)


def drone(m, ink):
    sun, bronze, blade=0xFABB3C,0xB86128,0x493F4E
    p=Model()
    p.box((0,10.31,0),(17.81,6.71,13.13),bronze,2.71)
    p.box((0,12.31,0),(16.71,6.91,14.63),sun,3.22)
    p.box((0,14.86,0),(9.36,2.12,10.33),LEMON,1.04)
    for j in range(4):
        p.box((0,15.98,-4.21+j*1.31),(6.51,.48,.64),DARK,.17)
    for s in BOTH:
        for t in BOTH:
            x,z=15.71*s,11.21*t
            p.rod((4.91*s,10.16,3.19*t),(x,10.74,z),2.29,bronze,8,1.71)
            p.rod((5.01*s,11.58,3.11*t),(x,11.81,z),1.89,sun,8,1.52)
            column(p,x,z,[(3.46,.71),(4.64,.81),(8.21,1.28),(9.41,2.67),
                          (12.26,2.67),(13.46,1.81),(15.76,1.39)],
                   [DARK,bronze,bronze,sun,DARK,INK],10)
            rotor=Model()
            for v in BOTH:
                rotor.box((v*4.63,0,0),(9.52,.96,2.44),blade,.44,rot=(v*21,0,0))
                rotor.box((v*8.51,0,0),(1.21,1.06,2.49),STEEL,.32,rot=(v*21,0,0))
            rotor.ball((0,.31,0),(1.72,1.11,1.72),INK,8,4)
            p.add(rotor,(x,15.93,z),(0,38*s*t,0))
        p.rod((s*4.71,8,6.31),(s*4.71,5.41,9.16),.86,STEEL,7)
    p.box((0,5.61,9.61),(8.76,8.13,6.74),DARK,1.76)
    for z,r,c in [(12.94,3.71,STEEL),(13.51,3.04,INK),(14.18,2.31,NAVY)]:
        disc(p,0,5.61,z,r,1.14,c,12)
    disc(p,-.86,6.62,14.73,.81,.47,ICE,8)
    p.box((0,10.36,-6.64),(11.63,2.11,1.33),DARK,.43)
    p.box((0,10.38,-7.26),(4.81,.83,.52),RED,.21)
    m.add(p,rot=(13,0,0))


def pooltable(m, ink):
    felt, cushion, rail=0x3AAA59,0x22582D,0x6B422B
    p=Model()
    p.box((0,11.17,0),(43.61,5.74,27.81),rail,1.33)
    p.box((0,14.21,0),(41.71,1.34,25.63),felt,.46)
    for s in BOTH:
        for t in BOTH:
            column(p,17.67*s,10.67*t,[(0,2.61),(1.27,2.73),(2.11,1.78),(6.41,2.06),
                                        (7.21,2.77),(9.47,2.68)],[BARK,TAN,rail,TAN,WOOD],8)
            p.box((9.54*s,15.31,12.64*t),(17.71,1.88,2.66),cushion,.57)
            p.box((9.61*s,15.86,13.67*t),(17.46,2.16,2.23),WOOD,.58)
        p.box((19.68*s,15.31,0),(2.61,1.84,19.37),cushion,.56)
        p.box((20.87*s,15.86,0),(2.17,2.14,19.46),WOOD,.54)
        for x in (-19.61,0,19.61):
            column(p,x,11.68*s,[(14.61,1.94),(16.68,1.94),(16.86,1.51),(15.24,1.41)],
                   [DARK,SILVER,INK],10)
        for j in range(-3,4):
            if j: p.box((j*5.43,16.97,s*13.63),(.71,.21,.87),CREAM)
    palette=[GOLD,RED,BLUE,ORANGE,INK,VIOLET,SKY,LEMON,MAROON,MINT]
    for j in range(4):
        for i in range(j+1):
            marble(p,2+j*2.36,16.31,(i-j*.5)*2.74,1.39,palette.pop(),8)
    marble(p,-8.31,16.36,1.94,1.48,WHITE)
    p.rod((-21.11,17.53,-9.21),(-9.67,16.87,.71),.56,TAN,8,.29)
    p.rod((-32.41,18.21,-19.21),(-21.01,17.53,-9.11),.79,BARK,8,.61)
    m.add(p,rot=(17,23,0))


def punchbag(m, ink):
    red,merlot,black,glint = 0xB90D34,0x75092B,0x210623,0xE35165
    m.lathe([(0,4.31),(.83,6.78),(2.96,8.19),(5.11,8.33),(6.06,8.09),
             (10.5,8.24),(16,7.61),(24,7.37),(29.31,7.93),(30.38,8.53),
             (32.61,8.63),(33.39,7.89),(35,6.63),(35.66,4.14)],
            [black,black,merlot,red,red,red,red,red,merlot,black,DARK,merlot,red],18)
    for i in range(6):
        p=Model()
        _carve(p,[(0,3.61,8.28,.26),(0,8,8.31,.24),(0,16,7.61,.23),
                  (0,24,7.39,.23),(0,30,8.23,.27)],merlot,5,(1,0,0))
        for j in range(5):
            p.box((j*1.44-2.88,31.37,8.57-j*j*.01),(.78,.24,.21),STEEL)
        m.add(p,rot=(0,i*60+23,0))
    for y,w in [(9.71,1.61),(10.74,3.34),(11.86,1.51),(26.44,1.11),(27.53,2.24)]:
        m.box((-2.51,y,7.81 if y<20 else 7.31),(w,1.07,.61),glint,.19,rot=(0,-18,0))
    # Three independent D-ring hangers feed a swivel and a doubled chain.
    for i in range(3):
        p=Model()
        p.box((0,32.89,8.34),(2.88,3.76,1.24),black,.41)
        disc(p,0,32.54,8.94,.61,.61,SILVER,7)
        p.ring((0,35.31,8.11),1.71,.96,.81,STEEL,10)
        for j in range(7):
            ring=Model()
            ring.ring((0,0,0),1.43,.71,.72,DARK if j%2 else STEEL,8)
            p.add(ring,(0,36.81+j*1.51,7.29-j*1.06),(-32,j%2*81,0))
        m.add(p,rot=(0,i*120,0))
    column(m,0,0,[(45.71,1.46),(47.27,2.01),(48.71,1.41),(51.17,.78)],[STEEL,DARK,STEEL],8)
    m.ring((0,53.33,0),3.14,1.81,1.43,DARK,14)
    m.ring((0,53.33,.69),2.74,2.27,.31,STEEL,14)


def football(m, at, r):
    from itertools import combinations
    from math import atan2, sqrt
    # Clip each vertex of a regular icosahedron. Each original face yields one
    # hexagonal panel and the five cut edges at each corner describe a pentagon.
    phi=(1+sqrt(5))/2
    verts=[]
    for s in BOTH:
        for t in BOTH:
            verts.extend([(0,s,t*phi),(s,t*phi,0),(s*phi,0,t)])
    def dot(a, b):
        return sum(i*j for i,j in zip(a,b))
    def delta(a, b):
        return tuple(i-j for i,j in zip(a,b))
    def cross(a, b):
        return tuple(a[i-2]*b[i-1]-a[i-1]*b[i-2] for i in range(3))
    def cut(a, b):
        return tuple((2*x+y)/3 for x,y in zip(a,b))
    def panel(points, c):
        center=tuple(sum(axis)/len(points) for axis in zip(*points))
        if dot(cross(delta(points[1],points[0]),delta(points[2],points[0])),center)<0:
            points.reverse()
        tip=tuple(x*r/sqrt(dot(center,center)) for x in center)
        ring=[tuple(v*r*.972/sqrt(dot(p,p)) for v in p) for p in points]
        for j in range(len(ring)):
            ball.face([ring[j-1],ring[j],tip],c)
    ball=Model()
    for a,b,c in combinations(verts,3):
        if min(dot(a,b),dot(b,c),dot(c,a))>1:
            panel([cut(a,b),cut(b,a),cut(b,c),cut(c,b),cut(c,a),cut(a,c)],WHITE)
    for a in verts:
        ring=[cut(a,b) for b in verts if dot(a,b)>1 and b!=a]
        ax=delta(ring[0],a)
        ay=cross(a,ax)
        ring.sort(key=lambda v:atan2(dot(v,ay),dot(v,ax)))
        panel(ring,INK)
    m.add(ball,at,(10,-17,8))


def goal(m, ink):
    grass,net,metal=0x4B9010,0xD4CFC5,0xBBBAB7
    p=Model()
    p.box((0,.41,0),(44,3.43,33.67),0x285305,.87)
    p.box((0,2.01,0),(44.13,1.91,33.84),grass,.53)
    p.box((0,3.01,4.11),(43.41,.37,1.14),CREAM)
    for s in BOTH:
        x=17.31*s
        p.rod((x,3,4.16),(x,29.61,4.16),1.19,WHITE,8)
        _carve(p,[(x,29.46,4.16,.98),(x,28.51,-5.33,.94),(x,3,-12.91,1.13),
                  (x,3,4.16,1.13)],metal,7,(1,0,0))
        for i in range(1,7):
            y=3.16+i*3.64
            p.rod((x,y,4),(x,y,-12.81+i*1.06),.26,net,5)
        for i in range(1,5):
            p.rod((x,3,4-i*3.39),(x,29.42-i*.21,4-i*1.91),.26,net,5)
        p.ball((x,29.41,4.16),(1.29,1.29,1.29),WHITE,7,4)
    for i in range(1,10):
        x=-17.31+i*3.46
        _carve(p,[(x,3,-12.86,.28),(x,28.54,-5.26,.29),(x,29.41,4.16,.31)],net,5,(1,0,0))
    for i in range(7):
        z=-12.83+i*1.07
        p.rod((-17.31,3.11+i*3.64,z),(17.31,3.11+i*3.64,z),.31,net,5)
    for y,z,r,c in [(28.51,-5.31,.81,metal),(28.86,-2.16,.33,net),
                    (29.22,1.19,.33,net),(29.44,4.16,1.23,WHITE)]:
        p.rod((-17.44,y,z),(17.44,y,z),r,c,8)
    football(p,(-2.86,9.61,7.01),6.91)
    m.add(p,rot=(0,39,0))


def darts(m, ink):
    charcoal,cream,red,green=0x292629,0xFBF7CF,0xE11532,0x218929
    disc(m,0,0,0,22.11,4.44,INK,32)
    m.ring((0,0,2.21),22.45,16.71,1.44,charcoal,32)
    m.ring((0,0,2.91),22.46,21.71,.64,STEEL,32)
    # Separate scoring sectors with wire dividers and double/triple bands.
    for k in range(20):
        angle=tau*k/20
        def point(r, u, z):
            return (r*sin(angle+u),r*cos(angle+u),z)
        for r1,r2,c in [(2.46,8.62,cream if k%2 else charcoal),
                        (8.66,10.17,red if k%2==0 else green),
                        (10.21,15.21,cream if k%2 else charcoal),
                        (15.27,16.94,red if k%2==0 else green)]:
            row=[point(r1,-.148,2.46),point(r1,.148,2.46),point(r2,.148,2.46),point(r2,-.148,2.46)]
            m.face(row,c)
        m.rod(point(2.51,.157,2.47),point(16.74,.157,2.47),.11,STEEL,5)
        m.box(point(19.14,0,3.04),(.64,1.79,.51),WHITE,rot=(0,0,-k*18))
        if k%2==0:
            m.box(point(19.14,.061,3.04),(.59,1.88,.51),WHITE,rot=(0,0,-k*18))
    disc(m,0,0,2.51,2.65,.67,green,16)
    disc(m,0,0,2.93,1.31,.52,red,14)
    m.ring((0,0,-2.34),20.43,19.61,.57,DARK,24)
    for s in BOTH:
        disc(m,s*12,0,-2.44,1.01,.61,STEEL,8)
    for x,y,turn,c,shell in [(-2,2,42,0xEF1263,BLUE),(2,1,-61,SKY,NAVY),(.21,-2,146,GOLD,ORANGE)]:
        dart=Model()
        dart.rod((0,0,0),(0,4.16,0),.14,SILVER,7,.51)
        dart.lathe([(3.61,.51),(4.81,.92),(10.24,.73),(10.76,.54),(16.31,.39)],
                   [STEEL,shell,SILVER,shell],8)
        for j in range(4):
            fin=Model()
            fin.poly([(.16,13),(2.13,15.54),(2.36,19.21),(.36,20.67),(.14,20.51)],-.21,.21,c)
            dart.add(fin,rot=(0,j*90,0))
        m.add(dart,(x,y,2.39),(35,0,turn))


def steering(m, x, y, z, r, angle):
    p=Model()
    p.ring((0,0,0),r,r*.77,r*.22,INK,16)
    disc(p,0,0,0,r*.29,r*.41,STEEL,10)
    for j in range(3):
        a=j*tau/3
        p.rod((0,0,0),(r*.91*cos(a),r*.91*sin(a),0),r*.079,DARK,6)
    m.add(p,(x,y,z),angle)


def gokart(m, ink):
    p=Model()
    red,crimson,yellow=0xDF2520,0x7E2018,0xFCCF2A
    p.box((0,5.76,0),(32.31,2.48,17.68),DARK,.82)
    for s in BOTH:
        p.box((2.44,7.16,s*9.18),(21.71,4.87,3.21),red,.87)
        p.box((3.71,6.71,s*10.78),(15.91,1.09,.61),yellow,.21)
        p.rod((19.11,6.08,0),(19.11,6.08,11.61*s),1.19,STEEL,7)
        p.box((19.31,6.24,s*7.51),(1.51,4.06,8.71),crimson,.62)
        p.box((19.99,6.41,s*7.51),(.71,1.26,8.21),LEMON,.34)
        for x in (-13.31,13.31):
            if s==1:
                disc(p,x,5.34,0,1.16,25.23,STEEL,8)
            wheel(p,x,5.42,s*11.91,5.64,5.91,SILVER)
    p.box((8,10.91,0),(17.41,4.36,8.76),red,1.46,rot=(0,0,-29))
    p.box((8.41,12.81,0),(16.83,.97,2.21),yellow,.41,rot=(0,0,-29))
    p.box((17.31,6.44,0),(6.11,3.96,10.31),red,.96)
    p.box((19.61,8.14,0),(2.41,.91,2.23),yellow,.26)
    p.rod((7.71,11.61,0),(1.31,16.31,0),.71,STEEL,8)
    steering(p,1.41,16.44,0,4.46,(0,-90,-25))
    p.box((-6.21,9.31,0),(10.36,4.18,13.32),INK,1.61)
    p.box((-11.31,14.71,0),(4.81,15.67,12.41),INK,1.67,rot=(0,0,16))
    p.box((-10.91,17.86,0),(2.93,7.86,10.34),DARK,.96,rot=(0,0,16))
    for s in BOTH:
        p.box((-6.63,11.47,s*5.63),(9.78,3.09,2.01),DARK,.88)
        p.box((-16.41,10.21,s*3.71),(5.71,5.26,5.61),STEEL,.77)
        for j in range(3):
            p.box((-16.61,8.57+1.37*j,s*3.71),(6.54,.61,6.44),DARK,.26)
        p.rod((-16.13,10.74,s*4.01),(-20.91,10.98,s*4.01),1.34,SILVER,8)
    m.add(p,rot=(6,-23,0))


def hoops(m, ink):
    orange, court, frame=0xEF835C,0xFEFBE6,0x565565
    m.box((0,1.38,-5.41),(17.21,3.44,13.81),DARK,1.22)
    m.box((0,2.74,-5.44),(14.64,1.73,10.51),frame,.72)
    m.box((0,21,-7.61),(3.41,38.71,3.71),frame,.81)
    m.box((0,18.91,-6.06),(1.67,31.71,.86),STEEL,.37)
    for s in BOTH:
        m.rod((0,27.31,-7.31),(s*10.71,37.16,-4.61),.83,DARK,7)
    m.box((0,39.11,-3.31),(30.27,19.66,2.81),STEEL,.84)
    m.box((0,39.14,-1.89),(29.61,19.13,.86),court,.37)
    for w,h,y in [(27.66,17.29,39.14),(12.74,8.91,36.83)]:
        for s in BOTH:
            m.box((s*w/2,y,-1.48),(.78,h,.46),orange)
            m.box((0,y+s*h/2,-1.42),(w,.78,.39),orange)
    m.box((0,32.44,.11),(5.63,2.49,3.67),DARK,.36)
    hoop=Model()
    hoop.ring((0,0,0),7.61,6.42,1.21,0xE65024,24)
    m.add(hoop,(0,32.61,8.47),(90,0,0))
    for i in range(10):
        for s in BOTH:
            net=[]
            for j in range(5):
                a=(i+j*.5*s)*tau/10
                r=7-j*.87
                net.append((r*sin(a),32.31-j*2.51,8.47+r*cos(a),.19))
            _carve(m,net,WHITE,5,(1,0,0))
    # Three dark seams curve around the pebbled orange basketball.
    ball=Model()
    ball.ball((0,0,0),(4.91,4.91,4.91),orange,16,9)
    for a in (-49,17,89):
        line=Model()
        line.ring((0,0,0),5.01,4.66,.36,BARK,20)
        ball.add(line,rot=(a,0,0))
    ball.ring((0,0,0),5.03,4.71,.36,BARK,20)
    m.add(ball,(1.46,34.31,8.94),(21,31,-26))


def coaster(m, ink):
    from math import degrees, atan2, hypot
    blue, navy, frost, track=0x718CC5,0x2D4067,0xBBCFF3,0xA31538
    m.box((0,1,0),(50.41,3.31,28),navy,1.26)
    m.box((0,2.71,0),(50.31,2.13,27.87),frost,.97)
    # Two continuous rails carry the cars around a steep lift hill and a shallow dip.
    def point(t, u=0, h=0):
        return ((18.74+u)*sin(t),21.41-11.21*sin(t)-3.11*sin(2*t)+h,
                (8.36+u)*cos(t))
    for u in BOTH:
        prev=None
        for i in range(41):
            a=tau*i/40
            x,y,z=point(a,2*u)
            ring=[(x+.64*sin(a)*cos(tau*k/7),y+.69*sin(tau*k/7),
                   z+.64*cos(a)*cos(tau*k/7)) for k in range(7)]
            if prev:
                m.bridge(ring,prev,track if u==1 else MAROON)
            prev=ring
    for i in range(36):
        a=tau*i/36
        m.rod(point(a,-2.37,-.29),point(a,2.37,-.29),.47,RED if i%2 else track,5)
        if not i%4:
            x,y,z=point(a)
            column(m,x,z,[(3.57,2.31),(4.82,2.31),(5.46,1.39),(y-1.31,1.17),
                          (y-.57,1.81)],[COPPER,GOLD,blue,navy],8)
            for s in BOTH:
                m.rod((x,y-3.81,z),point(a,s*1.96,-.51),.36,navy,5)
    for j,t in enumerate([.961,.56,.21]):
        car=Model()
        car.box((0,1.51,0),(6.41,2.24,5.51),GOLD,.61)
        car.box((0,2.74,0),(5.71,1.47,4.71),NAVY,.44)
        car.box((-2.03,4.41,0),(1.34,3.73,4.51),LEMON,.47,rot=(0,0,9))
        for s in BOTH:
            car.box((0,3.47,s*2.31),(5.77,2.26,1.16),LEMON,.42)
            for x in (-1.74,1.74):
                disc(car,x,.84,s*2.17,.91,1.12,INK,8)
                disc(car,x,.84,s*2.77,.47,.36,SILVER,7)
        if j==0:
            car.box((2.63,3.31,0),(1.43,2.51,5.12),LEMON,.51)
            for s in BOTH:
                car.rod((3.21,3.26,s*1.43),(3.71,3.26,s*1.43),.59,WHITE,7)
        x,y,z=point(t)
        dx,dy,dz=18.74*cos(t),-11.21*cos(t)-6.22*cos(2*t),-8.36*sin(t)
        tilted=Model()
        tilted.add(car,rot=(0,0,degrees(atan2(dy,hypot(dx,dz)))))
        m.add(tilted,(x,y,z),(0,degrees(atan2(-dz,dx)),0))


def bowling(m, ink):
    grape, purple, sheen = 0x49156A,0xA91ED1,0xF163FB
    for x,y,z,angle in [(-11.17,13,1.1,13),(11.61,12.91,.93,-17),(0,19,-1.71,-3)]:
        pin=Model()
        pin.lathe([(0,3.36),(.78,3.71),(3.41,4.41),(8,5.17),(12.16,4.86),
                   (15.16,3.55),(17.71,2.04),(18.71,1.88),(19.31,1.81),(20.42,1.78),
                   (22,1.87),(23.71,2.36),(25.91,2.89),(27.71,2.76),(29.37,1.57),(29.79,0)],
                  [STEEL,SILVER,MILK,WHITE,WHITE,MILK,RED,WHITE,RED,MILK,WHITE,WHITE,
                   WHITE,WHITE,MILK],12)
        m.add(pin,(x,y,z),(-12 if x else -4,0,angle))
    # Bore each finger hole into the shell and round the rim down to a dark well.
    sphere=Model()
    def at(i, j, r):
        a=j*tau/26
        b=(i-7)*tau/28
        return r*cos(b)*sin(a),r*sin(b),r*cos(b)*cos(a)
    for i in range(14):
        for j in range(-13,13):
            patch=[(i,j),(i,j+1),(i+1,j+1),(i+1,j)]
            row=[at(k,l,15.71) for k,l in patch]
            if i==0: row.pop(0)
            if i==13: row.pop()
            if (i,j) in [(8,0),(10,-1),(10,1)]:
                # Blend the square latitude grid into an octagonal finger well.
                border=[]
                for k in range(4):
                    border.extend([row[k],tuple((a+b)*.5 for a,b in zip(row[k],row[(k+1)%4]))])
                def hole(r):
                    return [at(i+.5+.43*sin(a*tau/8-3*tau/8),
                               j+.5+.47*cos(a*tau/8-3*tau/8),r) for a in range(8)]
                lip=hole(15.56)
                well=hole(10.63)
                sphere.bridge(border,lip,purple)
                sphere.bridge(lip,well,INK)
                sphere.face(well,INK)
            else:
                sphere.face(row,purple if i>=9 or (i>=7 and abs(j)<3) else grape)
    sphere.ball((-6.41,8.66,11.64),(3.14,1.66,.87),sheen,10,5,(-36,-26,29))
    sphere.ball((-8.85,6.53,11.28),(.97,1.21,.73),PINK,7,4)
    m.add(sphere,(0,15.63,10.47),(-3,4,23))


def bumper(m, ink):
    violet, plum, shine, rubber=0x9F4FC2,0x7A33A2,0xCF87F9,0x242331
    p=Model()
    sections(p,[(0,3.21,0,19.81,13.61),(0,4.91,0,22.56,15.41),
                (0,7.24,0,22.84,15.47),(0,8.53,0,21.34,14.32),
                (0,9.43,0,19.92,12.41),(0,11.12,0,19.46,12.26),
                (0,13.34,0,17.32,10.71)], [INK,rubber,INK,STEEL,plum,violet],24)
    for s in BOTH:
        for x in (-11.76,11.81):
            wheel(p,x,5.13,11.46*s,5.31,5.58,STEEL)
            fender=Model()
            _carve(fender,[(7.11*cos(j*tau/20),6.52*sin(j*tau/20),0,1.69)
                           for j in range(11)],violet,7,streak=shine)
            p.add(fender,(x,5.13,s*11.43))
        p.box((.13,11.16,s*12.03),(10.91,4.21,2.44),plum,.78)
        p.box((.61,12.41,s*12.37),(9.86,1.63,1.94),shine,.49)
    # Rounded dashboard, ribbed footwell, high padded backrest.
    p.box((-3.51,13.37,0),(15.67,3.61,17.11),INK,1.31)
    p.box((-5.53,15.13,0),(10.74,2.71,15.41),rubber,.86)
    p.box((-12.31,19.31,0),(4.71,17.13,16.41),violet,1.84,rot=(0,0,18))
    p.box((-10.31,19.61,0),(3.27,14.81,13.63),rubber,1.43,rot=(0,0,18))
    for j in range(-2,3):
        p.box((-8.83,19.73,j*2.51),(1.54,12.4,1.61),DARK,.64,rot=(0,0,18))
    p.ball((10.21,12.37,0),(10.21,5.69,10.73),violet,14,7)
    p.box((10.31,17.91,0),(6.46,.68,2.31),shine,.31)
    p.box((19.31,12.14,0),(3.81,6.44,14.28),rubber,1.36)
    for j in range(3):
        p.box((21.14,10.71+j*1.37,0),(.71,.74,7.91),STEEL,.24)
    for s in BOTH:
        p.rod((20.81,12.63,s*5.31),(21.86,12.63,s*5.31),1.81,GOLD,10)
        p.rod((21.74,12.63,s*5.31),(22.21,12.63,s*5.31),1.19,LEMON,10)
        p.box((-18.41,10.73,s*5.51),(1.31,2.11,3.61),RED,.43)
    p.rod((7.11,14.61,0),(2.71,19.84,0),.72,STEEL,8)
    steering(p,2.61,20.31,0,4.64,(0,-90,-27))
    _carve(p,[(-15.21,10.31,-6,.76),(-18.76,24.31,-6,.56),
              (-18.71,34.71,-6,.41)],STEEL,6)
    marble(p,-18.71,34.71,-6,1.64,shine,8)
    m.add(p,rot=(0,-27,0))


def clawgame(m, ink):
    jade, deep, sea, gold=0x2EBAC2,0x16454B,0x1A7F85,0xFEE39C
    m.box((0,7.26,0),(26.31,14.61,20.61),sea,.91)
    m.box((0,7.74,9.91),(26.19,13.71,1.51),jade,.41)
    m.box((0,14.73,.74),(27.71,2.63,23.71),jade,.66)
    m.box((0,16.01,0),(22.61,.61,17.71),deep,.26)
    m.box((0,29.61,-9.44),(25.74,27.41,2.06),deep,.61)
    for s in BOTH:
        for t in BOTH:
            m.box((s*12.11,29.51,t*9.17),(2.06,28.31,2.13),jade,.37)
        m.box((s*12.07,19.1,0),(2.01,6.61,18.61),sea,.34)
        m.box((s*12.11,41.31,0),(2.11,5.43,19.11),sea,.27)
        m.box((s*11.71,33.11,-8.37),(1.41,16.63,1.34),ICE,.41)
        for j in range(3):
            m.box((s*2.31,28.61+j*1.31,-10.51),(12.31,.61,.38),DARK)
    m.box((0,10.11,-10.34),(18.41,15.71,1.11),deep,.38)
    m.box((0,10.11,-10.91),(17.21,14.61,.74),sea,.31)
    for j in range(5):
        m.box((0,8.21+j*1.31,-11.41),(13.17,.56,.32),deep)
    for s in BOTH:
        for t in BOTH:
            disc(m,s*7.6,10.13+t*6.41,-11.36,.46,.31,SILVER,7)
    m.box((0,46.31,0),(27.11,8.71,22.31),jade,1.31)
    m.box((0,50.61,0),(19.61,2.11,16.31),sea,.76)
    m.box((0,51.87,0),(14.11,1.56,11.74),jade,.42)
    m.box((0,46.01,11.03),(23.44,6.64,1.51),deep,.68)
    m.box((0,46.04,11.67),(21.71,5.37,.88),0xB64A39,.37)
    for j in range(-2,3):
        star(m,j*4.19,46.11,12.44,2.09,gold)
    m.box((-3.11,7.36,10.68),(10.81,7.64,1.61),deep,.71)
    m.box((-3.11,7.53,11.34),(8.44,4.81,.96),sea,.41)
    m.box((8.11,9.11,10.98),(4.91,6.31,1.14),gold,.36)
    m.box((8.11,10.74,11.61),(3.13,1.01,.37),BARK)
    disc(m,8.11,8.11,11.67,1.11,.71,RED,8)
    m.rod((-8.11,15.61,11.44),(-8.17,18.91,11.7),.61,STEEL,7)
    marble(m,-8.11,19.14,11.76,1.53,RED,8)
    column(m,5,11.31,[(15.66,1.63),(16.34,1.61),(16.66,1.33)],[COPPER,GOLD],8)
    # Suspended three-finger claw and a heap of small plush bears.
    m.box((0,41.42,0),(24.31,1.54,2.46),STEEL,.41)
    column(m,1.31,0,[(33,2.39),(35.54,2.39),(36,1.06),(41.71,.64)],[STEEL,SILVER,DARK],10)
    for j in range(3):
        p=Model()
        _carve(p,[(0,33.21,1.48,.59),(0,31.14,4.33,.71),
                  (0,27.54,3.91,.61),(0,26.34,2.11,.31)],SILVER,6,(1,0,0))
        m.add(p,(1.31,0,0),(0,j*120+30,0))
    for x,y,z,c in [(-7,18.61,5.47,PINK),(0,18.76,5.13,VIOLET),
                                   (7,18.41,5.11,WHITE),(-6,22.73,-.61,BLUE),
                                   (2.31,23.14,0,GOLD),(7.11,21.21,-5.21,MINT),(-2,20.11,-5,RED)]:
        m.ball((x,y,z),(3.57,3.06,3.09),c,8,4)
        for s in BOTH:
            m.ball((x+2.17*s,y+2.39,z),(1.34,1.31,1.09),c,6,4)
            disc(m,x+1.21*s,y+.37,z+2.6,.47,.91,INK,6)
        m.ball((x,y-.68,z+2.83),(.91,.66,.46),CREAM,6,4)


def circus(m, ink):
    crimson, warm, banner, dark = 0xB4082A,0xFEF3C9,0xFBCD08,0x54041B
    m.lathe([(0,21.34),(1.11,21.84),(1.56,20.41)],[DARK,STEEL],20)
    # Pinched canvas wall with sewn vertical gores. Omit two panels for the entry.
    for i in range(16):
        angle=tau*(i-.5)/16
        c=warm if i%2 else crimson
        prev=None
        def panel(y, r, bow):
            return [((r+.37*sin(tau*k/8))*sin(angle+tau*k/64),y+bow*sin(tau*k/8),
                     (r+.37*sin(tau*k/8))*cos(angle+tau*k/64)) for k in range(5)]
        if i not in (0,1,15):
            for y,r in [(1.34,21.11),(8,20.41),(18.84,18.73),(20.33,18.53)]:
                row=panel(y,r,0)
                if prev:
                    for j in range(4):
                        face=[prev[j],prev[j+1],row[j+1],row[j]]
                        m.face(face,c)
                        m.face([(x*.98,h,z*.98) for x,h,z in face[::-1]],dark)
                prev=row
        prev=None
        for y,r,bow,paint in [(18.56,19.84,-2.16,COPPER),(20.17,20.81,-1.71,banner),
                              (21.41,20.44,-1.04,banner),(23,16.23,-.73,c),
                              (26.44,10.31,-.31,c),(31.47,5.61,0,c),(36.73,1.52,0,c)]:
            row=panel(y,r,bow)
            if prev:
                for j in range(4):
                    m.face([prev[j],prev[j+1],row[j+1],row[j]],paint)
            prev=row
    for s in BOTH:
        _carve(m,[(10.17*s,1.11,16.31,3.71),(9.91*s,7.71,16.71,2.16),
                  (9.37*s,12.44,17.16,2.46),(6.61*s,16.46,18.26,3.31),
                  (2.07*s,19.31,18.86,2.67)],crimson,9,streak=RED)
        column(m,9.77*s,16.73,[(7.81,2.46),(9.67,2.64)],banner,9)
        m.rod((s*10.61,1.41,12.36),(s*10.61,19.31,12.36),.63,TAN,7)
    m.rod((0,1.41,0),(0,44.41,0),.67,WOOD,8)
    for s in BOTH:
        m.rod((s*10.61,18.61,12.36),(0,35.41,0),.36,TAN,6)
    m.lathe([(33,4.61),(34.21,4.31),(36.81,1.83),(39.11,.74)],[COPPER,banner,LEMON],12)
    m.poly([(0,43.41),(3.83,42.64),(7.31,40.77),(11.61,41.81),
            (8.01,37.77),(4.83,38.67),(0,40.16)],-.47,.47,crimson)
    marble(m,0,44,0,1.36,banner,8)


MODELS = (
    yoho, kite, cubepuzzle, watergun, jackbox,
    paddle, marbles, rockettoy, pinwheel, rubberduck,
    skates, skateboard, snowglobe, drone, pooltable,
    punchbag, goal, darts, gokart, hoops,
    coaster, bowling, bumper, clawgame, circus,
)


def build(m, index, ink):
    MODELS[index](m, ink)
