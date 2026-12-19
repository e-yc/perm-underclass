"""Kitchen collection. All recipes are modeled Y-up, positive Z toward the diner."""
from math import cos, sin, tau, sqrt
from mesh import Model
from showtime import arch, disc, puck, feet, panel
from figures import _carve as sweep

SIDES = (-1, 1)
INK, SLATE, STEEL, SILVER = 0x1D1A35, 0x3C3B52, 0x7B8A9D, 0xCEDFF1
MILK, WHITE, VANILLA, BUTTER = 0xFFF5E2, 0xFFFEFF, 0xFFE6A6, 0xFFEC5C
TOAST, HONEY, CRUST, COCOA = 0xFFC45F, 0xEA8C32, 0xA54D22, 0x542B28
CHERRY, RED, CORAL, PINK = 0xAB122C, 0xF1253E, 0xFF6A62, 0xFF74AA
GOLD, FUDGE, LIME, LEAF = 0xFFB622, 0x803925, 0x9CDC39, 0x378635
MINT, CYAN, BLUE, BERRY = 0x49DAC0, 0x48CCF5, 0x2351A7, 0x513D9B
CANDY = (RED, BUTTER, MINT, BERRY, CORAL, MILK, CYAN)


def dot(m,x,y,z,r,c):
    m.ball((x,y,z),(r,)*3,c,7,4)


def drip(m,x,y,z,r,h,c):
    m.rod((x,y,z),(x,y-h,z),1.35*r,c,8,.78*r)
    dot(m,x,y-h,z,r,c)


def cherry(m,x,y,z,r):
    m.ball((x,y,z),(r,r*.93,r),RED,10,6)
    dot(m,x-.38*r,y+.49*r,z+.74*r,.21*r,WHITE)
    sweep(m,[(x,y+r*.7,z,.15*r),(x-.21*r,y+r*1.53,z,.11*r),
             (x+.7*r,y+2.36*r,z,.07*r)],FUDGE,6)


def bread(m,x,y,z,r,h,c):
    # A soft triangle with a rolled crust and a raised, lighter crumb.
    outline=[(-1,-.48),(-.9,-.7),(.9,-.7),(1,-.48),
             (.22,.94),(.06,1),(-.12,.98),(-.24,.89)]
    def rim(k,b):
        return [(x+r*u*k,y+h*b,z-r*v*k) for u,v in outline]
    rings=[rim(k,b) for k,b in ((.91,-.5),(1,-.3),(1,.31),(.91,.5),(.78,.54))]
    m.face(rings[0][::-1],HONEY)
    for i,t in enumerate((CRUST,0xAD5028,HONEY,TOAST)):
        m.bridge(rings[i],rings[i+1],t)
    m.face(rings[-1],c)


def toastie(out, ink):
    m=Model()
    for k in range(2):
        a=Model()
        for y in (-4,4):
            bread(a,0,y,0,20,5.65,0xFFE392)
        bread(a,0,0,0,19.7,2.82,GOLD)
        for x,h in [(-13,3),(-6,5),(-3,2),(10,3.5)]:
            drip(a,x,.5,13.75,1.47,h,GOLD)
        for x,z,d in ((-10,6,6),(4,3,7),(0,-7,5),(-1,8,9)):
            a.box((x,7.1,z),(d,.38,1.55),TOAST,.15,(0,7,0))
        m.add(a,(0,k*13,0),(0,-12+38*k,0))
    out.add(m,rot=(16,0,0))


def waffle(out, ink):
    m=Model()
    # Real pockets on both waffles. The lattice meets at half-lapped rails.
    for k in range(2):
        y=10*k
        m.box((0,y,0),(37,7,37),0xDD8628,1.5)
        m.box((0,y-1,0),(37.45,4,37.45),0xF1AF3B,.9)
        m.box((0,y+3,0),(35.5,1.4,35.5),0xBB6A19,.48)
        for i in range(-2,3):
            m.box((8.8*i,y+4,0),(2.6,5.2,37.7),TOAST,.62)
            m.box((0,y+4,i*8.8),(37.3,4.9,2.5),0xF9B94D,.53)
    m.box((0,5.6,0),(36,4,36),CRUST,.62)
    # Amber syrup collecting under the butter and running over one side.
    for x,z,w,d in ((0,1,12,12),(11,3,7,6),(17,4,4,5),(-4,9,5,5)):
        m.ball((x,16.2,z),(w,1.8,d),0x8C4021,12,5)
    drip(m,18.6,16.6,4,2.38,20,0x8C4021)
    m.box((0,18.5,0),(10,3.5,9),BUTTER,.83,(0,-18,0))
    m.box((0,20.15,0),(9,.53,8),0xFFF695,.25,(0,-18,0))
    out.add(m,rot=(23,-15,0))


def pizza(out, ink):
    m=Model()
    # Pulled cheese hangs from the very tip and from the cut sides.
    def slab(w,y,h,c):
        a=Model()
        a.poly([(-w,-14),(-w+1,-17),(w-1,-17),(w,-14),(2,23),(-2,23)],y,y+h,c)
        m.add(a,rot=(-90,0,0))
    slab(19,-3.5,4,CRUST)
    slab(18.6,.3,1.6,0xB33718)
    slab(19.1,1.65,2.2,0xFFD74D)
    sweep(m,[(-18,-.5,14,3.8),(-11,.35,16,4.8),(-1,.1,17,5.2),
             (10,.5,16,4.7),(18,.1,14,3.8)],0xEE981D,10,streak=TOAST)
    for x,z,r in ((-9,7,4.9),(7,6,4.6),(-4,-3,3.9),(2,-11,3.3),(10.8,.4,2)):
        puck(m,x,4,z,r,1.2,CHERRY,12)
        puck(m,x,4.64,z,.86*r,.55,0xEF473C,12)
        for a,b in ((-.45,.24),(.22,-.34)):
            puck(m,x+a*r,5,z+b*r,r*.17,.27,CORAL,6)
    for x,z,h,r in ((-14,3,7,1.3),(1,-22,9,1.36),(13.4,1,9,1.5),(-18,12,10,1.3)):
        drip(m,x,3,z,r,h,0xFFC825)
    out.add(m,rot=(29,-19,0))


def swirl(m, x, y, z, size, shade, high, sprinkles=False):
    # Frosting piped in a continuous taper, with a raised highlight ridge.
    points=[]
    for j in range(57):
        t=j/56
        a=t*tau*2.4+.4
        r=size*(.74-.72*t)
        h=size*(.12+.88*t+.88*max(0,t-.85))
        w=size*(.31-.125*t-.88*max(0,t-.83))
        u,v=x+r*cos(a),z+r*sin(a)
        points.append((u,y+h,v,w))
        if sprinkles and j%2==0 and j<50:
            m.box((u+w*.65*cos(a),y+h+w*.73,v+w*.65*sin(a)),
                  (.115*size,.047*size,.06*size),CANDY[(j//2)%7],rot=(j,33*j,j*17))
    sweep(m,points,shade,10,ref=(0,1,0),streak=high)


def cupcake(m, ink):
    purple, plum = 0xB25AB5,0x72207D
    m.lathe([(-20,13),(-19,14),(-3,17),(-2,17),(1,16),(3,10)],
            [plum,plum,purple,HONEY,TOAST],20)
    for j in range(20):
        t=tau*j/20
        m.rod((13.7*cos(t),-19,13.7*sin(t)),(17*cos(t),-3,17*sin(t)),1.28,purple,7,1.7)
    m.ball((0,4,0),(15,6,15),0xE688A7,14,6)
    swirl(m,0,1,0,17,0xFBAFCB,0xFFDEEF,True)
    cherry(m,0,21,0,5.65)
    m.ball((4,26,0),(4.2,1.45,2.35),LEAF,8,4,(0,0,18))


def pretzel(m, ink):
    # One baked strand under and over itself. Junctions at different depths
    # keep both openings visible when the knot rotates.
    path=[(-11,-7,2,3.8),(-6,-4,2,4.2),(2,0,-2,4.5),(4,6,-4,4.5),
          (2,12,-3,4.6),(-5,16,-1,4.7),(-12,16,0,4.7),(-18,12,0,4.7),
          (-21,6,0,4.7),(-21,0,0,4.8),(-18,-7,0,5),(-12,-12,0,5),
          (-5,-15,0,5.1),(5,-15,0,5.1),(12,-12,0,5),(18,-7,0,5),
          (21,0,0,4.8),(21,6,0,4.7),(18,12,0,4.7),(12,16,0,4.7),
          (6,16,1,4.7),(0,13,2,4.6),(-4,7,4,4.4),(-2,1,5,4.2),
          (4,-4,4,4.1),(11,-7,2,3.8)]
    sweep(m,path,0xDE8C17,12,streak=TOAST)
    for j,(x,y,z,r) in enumerate(path):
        if j not in (2,3,4):
            m.box((x+.9*sin(j*2),y+.76*cos(j),z+r*.99),
                  (1.2,1.65,1),WHITE,rot=(j*16,0,38*j))
        if j%2==0:
            m.box((x,y,z-r),(1.2,1.4,.85),VANILLA,rot=(0,0,63*j))
    for x in SIDES:
        dot(m,x*11,-7,2,3.84,0xE99D1F)


def donut(out, ink):
    dough=Model()
    # Closed ring with a distinct band of fried dough below the glaze.
    def ring(j,k=1,glaze=False):
        row=[]
        for i in range(28):
            a=tau*i/28
            t=tau*j/16
            if glaze:
                t+=max(0,1-j/3)*(.17-.34*cos(7*a))
            r=16+7.9*k*cos(t)
            y=7.5*k*sin(t)
            row.append((r*cos(a),y,-r*sin(a)))
        return row
    for j in range(16):
        a,b=ring(j),ring(j+1)
        dough.bridge(a,b,TOAST if j in (0,7,8,15) else HONEY)
    rows=[ring(0,.97,True)]+[ring(j,1.095,True) for j in range(9)]+[ring(8,.93)]
    for j,(a,b) in enumerate(zip(rows,rows[1:])):
        dough.bridge(a,b,(0xAA155F,0xC8397C,0xEB46A3,0xF35AAF,0xFA84C6,
                          0xFA70BC,0xEC4DA7,0xCC3385,0xB72974,0xA6195B)[j])
    for j in range(27):
        t=j*tau/27
        r=16+2.7*sin(8*t)
        h=8.23-.46*sin(8*t)**2
        dough.box((r*cos(t),h,r*sin(t)),(2.9,1.55,1.32),CANDY[j%7],.47,(0,j*73,9))
    out.add(dough,rot=(33,0,0))


def straw(m,x,y,z,r,h):
    for j in range(7):
        m.rod((x-j*.53*r,y+j*h/7,z),(x-(j+1)*.53*r,y+(j+1)*h/7,z),
              r,RED if j%2==0 else WHITE,8)
    m.path([(x-3.71*r,y+h,z),(x-6*r,y+h,z),(x-8*r,y+h-2*r,z)],r,WHITE,8)
    m.rod((x-5*r,y+h,z),(x-6*r,y+h,z),1.06*r,RED,8)
    disc(m,x-8*r,y+h-2*r,z,.62*r,.65,CHERRY,8)


def milkshake(m, ink):
    glass, blush, pink = 0xB0A6C7,0xF9BBD4,0xDF6496
    m.lathe([(-26,8),(-25,9),(-24,9),(-22,3),(-18,3),(-17,4),
             (-15,6),(-12,8),(6,9.4),(8,10.4),(9,10.4),(10,9)],
            [SLATE,glass,WHITE,glass,WHITE,glass,pink,blush,pink,WHITE,glass],14)
    for i in range(14):
        t=tau*i/14
        m.rod((7.5*cos(t),-12,7.5*sin(t)),(9.2*cos(t),7,9.2*sin(t)),.69,
              0xFFE8ED if i%3==0 else 0xF691B6,6,.8)
    straw(m,-3,7,-2,1.05,13)
    swirl(m,0,9,0,10,MILK,VANILLA)
    cherry(m,2,20,1,3.23)


def sushi(out, ink):
    # One big roll laid on its side, both cut ends filled all the way through.
    m=Model()
    nori, salmon=0x263625,0xFA7D39
    disc(m,0,0,0,16,26,MILK,22)
    m.ring((0,0,0),17.2,15.7,26.4,nori,22)
    m.ring((0,0,0),17.8,16.9,17.5,0x374C31,22)
    for s in SIDES:
        m.ring((0,0,12.9*s),9.8,8,1.7,0x141910,18)
        # Salmon folded over the shoulders of the roll.
        a=Model()
        arch(a,0,0,0,18.24,2.2,6.4,salmon,14)
        arch(a,0,0,0,18.52,.48,.88,0xFFD490,14)
        m.add(a,(0,0,11*s),(0,0,-14))
    for x,y,w,h,c in [(-3,1,7,11,LIME),(-1,-4,9,5,LEAF),(4,1,6,11,salmon),
                      (-1,5,5,5,0xD7F388),(4,-5,4,4,0xCC4921)]:
        m.box((x,y,0),(w,h,28+.13*x),c,1.7,(0,0,12))
    for s in SIDES:
        for j in range(18):
            t=j*tau/18
            r=11.1+(j%3)*1.35
            m.ball((r*cos(t),r*sin(t),s*13.1),(1.6,.88,.6),
                   WHITE if j%2 else 0xF2E8D8,6,4,(0,0,33*j))
        for j in (-2,2):
            m.box((4,j,s*14.27),(4,.65,.58),0xFFD59D,rot=(0,0,-24))
    out.add(m,rot=(-9,-14,-7))


def dumpling(out, ink):
    m=Model()
    # Interlocking bands, a recessed slatted floor and four pleated buns.
    cane, dark=0xC48155,0x85422B
    m.lathe([(-13,21),(-12,23),(-10,24),(-6,24),(-5,23.5),(-4,24),
             (1,24),(2,23.2),(2,21.7),(-6,21),(-7,20)],
            [dark,0xE1A269,cane,dark,dark,cane,0xDC9466,0xE8AE7A,dark,CRUST],22)
    for x in range(-17,18,4):
        m.box((x,-6.6,0),(3.28,1.3,2*sqrt(21**2-x*x)),HONEY,.47)
    for j in range(4):
        bun=Model()
        rings=[]
        for y,r,p in ((-5,5,0),(-3,8,0),(1,9,.17),(5,7.5,.72),(8,3,1.16),(9,2,.6)):
            rings.append([((r+p*(i%2))*cos(t),y,-(r+p*(i%2))*sin(t))
                          for i in range(20) for t in [tau*i/20+y*.041]])
        bun.face(rings[0][::-1],VANILLA)
        for k,(a,b) in enumerate(zip(rings,rings[1:])):
            for i in range(20):
                c=0xE1C0A6 if k==0 else 0xEED8C4 if i%2 else MILK
                bun.face([a[i-1],a[i],b[i],b[i-1]],c)
        dot(bun,0,9,0,2.84,MILK)
        a=tau*j/4+.34
        m.add(bun,(12*cos(a),0,12*sin(a)),(0,0,4*j-6))
    out.add(m,rot=(13,0,0))


def taco(m, ink):
    shell=0xFCCD42
    # U-shaped floor curving up into half-moon shell walls.
    for j in range(12):
        def rim(k):
            t=tau*(k/12-.5)/2
            return [(x,-6-r*cos(t),r*sin(t)) for x,r in ((-22,8),(22,8),(22,10),(-22,10))]
        a,b=rim(j),rim(j+1)
        m.bridge(b,a,0xE4A129)
    for s in SIDES:
        a=Model()
        a.poly([(22*cos(i*tau/32),-6+21*sin(i*tau/32)) for i in range(17)],-1.2,1.2,shell)
        for j in range(18):
            x=16*sin(3.3*j)
            y=-4+(j*7%12)*(1-abs(x)/24)
            disc(a,x,y,s*1.32,.48,.38,0xCB8A12,6)
        m.add(a,(0,0,9*s),(s*7,0,0))
    m.box((0,-5,0),(42,13,14),COCOA,3.7)
    for j in range(14):
        x=-20+j*3.12
        h=14-.034*x*x
        dot(m,x,h-8,0,4,FUDGE if j%2 else CRUST)
        for s in SIDES:
            m.ball((x,h-.85,s*5),(3.6,3.2,2.6),
                   LIME if j%3 else LEAF,7,4,(0,16*j,23*j))
        if j%3==1:
            m.box((x,h+1,0),(7,6,7),RED,1.7,(0,32*j,19*j))
        else:
            m.box((x,h,0),(6,1.7,8),GOLD,.44,(11,40*j,24))


def lettuce(m,y,r):
    def row(k,offset):
        return [(k*r*cos(t),y+offset+k*1.25*cos(7*t),-k*r*sin(t))
                for j in range(28) for t in [tau*j/28]]
    rings=[row(.7,-.8),row(1.03,-.75),row(1.05,.65),row(.7,.8)]
    for k,c in enumerate((0x397214,0x70AF04,0x92E008)):
        m.bridge(rings[k],rings[k+1],c)


def burger(m, ink):
    m.lathe([(-19,15),(-18,18),(-15,19),(-13,19),(-12,16)],
            [CRUST,HONEY,TOAST,VANILLA],20)
    for y in (-8,0):
        puck(m,0,y,0,19,5,COCOA,20)
        for i in range(16):
            a=tau*i/16
            m.ball((17*cos(a),y,17*sin(a)),(3,2.6,3),FUDGE if i%2 else COCOA,7,4)
        m.box((0,y+3,0),(33,1.94,33),GOLD,.69,(0,y*3,0))
    lettuce(m,-11,20)
    lettuce(m,9,21)
    drip(m,16,3,16,1.46,6,GOLD)
    for i in range(6):
        t=tau*i/6
        puck(m,12*cos(t),6,12*sin(t),8,3.6,RED,12)
    m.lathe([(10,18),(11,20),(15,19),(18,16),(21,11),(22,6)],
            [HONEY,0xE89646,0xF7AB57,TOAST,TOAST],20)
    for j in range(31):
        t=2.4*j
        r=2.77*sqrt(j+1)
        m.ball((r*cos(t),22.46-.016*r*r,r*sin(t)),(1.1,.48,.58),
               MILK,6,4,(0,31*j,0))


def ramen(out, ink):
    m=Model()
    m.lathe([(-15,9),(-13,10),(-11,10),(-10,12),(-7,16),(0,20),
             (4,21),(6,21),(6.5,19.8),(2,18)],
            [INK,CHERRY,RED,CHERRY,RED,0xCD1734,INK,RED,CHERRY],20)
    puck(m,0,2,0,19.7,3,0xD68831,24)
    # Tangled noodles sit just above the broth.
    for i in range(10):
        path=[]
        for j in range(22):
            t=tau*j/20
            x=(9+i%4)*cos(t)+5*sin(i)
            z=10*sin(t)+6*cos(i)
            path.append((x,4.05+.68*cos(5*t+i),z,.68))
        sweep(m,path,0xFFCB52 if i%2 else 0xFFDF8A,6,ref=(0,1,0))
    m.ball((-7,6.5,5),(6,2.8,7.4),WHITE,12,7,(8,22,0))
    m.ball((-7,9,5),(3.7,1.57,3.7),GOLD,10,5)
    for x,z in ((7,4),(10,0)):
        puck(m,x,6,z,5.55,2.6,0xD68369,12)
        puck(m,x,7.33,z,4.5,.55,0xFFB699,12)
    for j in range(7):
        dot(m,4*sin(j),7+j%3,-6+4*cos(j),2.64,LEAF if j%2 else LIME)
    for k in (0,1):
        m.rod((7+2*k,4,-1),(12+10*k,27,-7+2*k),.73,FUDGE,8,1.15)
        m.rod((12+10*k,27,-7+2*k),(12.6+10*k,29,-7+2*k),1.17,TOAST,8)
    out.add(m,rot=(11,0,0))


def popstick(m, ink):
    # Rounded crown, flush stripes and glints along the mold.
    rows=[]
    for y,w,d in ((-12,10,4),(-10,11,5),(0,11,5),(10,11,5),
                  (16,11,5),(21,9,4.9),(24,5,3.8),(25,2,2)):
        rows.append([(w*x,y,d*z) for x,z in ((1,0),(.94,-.75),(.78,-1),
                     (-.78,-1),(-.94,-.75),(-1,0),(-.94,.75),(-.78,1),(.78,1),(.94,.75))])
    colors=(0x196CAA,0x098FCD,WHITE,0xD0273D,0xE63147,0xEC354A,CORAL)
    m.face(rows[0][::-1],BLUE)
    m.face(rows[-1],CORAL)
    for a,b,c in zip(rows,rows[1:],colors):
        m.bridge(a,b,c)
    for s in SIDES:
        m.box((7*s,14,-5*s),(.96,6,.5),0xFF6C85)
        m.box((7*s,-6,-5*s),(.96,5,.5),CYAN)
        m.box((5*s,19,-5*s),(1.3,3,.48),WHITE,.21,(0,0,23*s))
    m.box((0,-18,0),(5,16,2.6),0xCB9D64,1.22)
    m.box((0,-12,0),(5.1,2,2.8),CRUST,.67)


def pancakes(m, ink):
    m.lathe([(-17,16),(-16,19),(-14,23),(-13,24),(-12,23),(-13,20),(-14,17)],
            [CRUST,FUDGE,CRUST,HONEY,TOAST,CRUST],22)
    for j in range(4):
        cake=Model()
        cake.lathe([(-3,16),(-2,18),(-1,19),(1,19),(2,18.5),(3,16)],
                   [CRUST,HONEY,0xFFDB83,HONEY,0xD78F32],18)
        m.add(cake,(sin(2*j),-11+j*5.88,.75*cos(j)),(0,13*j,0))
    m.ball((-2,10,2),(14,1.3,13),0xFFA810,16,5)
    m.ball((-7,10.1,10),(6,1.2,7.9),GOLD,10,5)
    drip(m,-7,10.1,16.8,2.6,23.6,GOLD)
    m.ball((-7,-13,17.5),(5,1,4.2),GOLD,10,4)
    for j in range(8):
        a=tau*j/8
        x,z=8.3*cos(a),8.3*sin(a)
        dot(m,x,13,z,3.75,0x2D3266)
        puck(m,x,16.2,z,1.25,.94,INK,6)
        dot(m,x-1.8,14.7,z+2.47,.92,SILVER)
    m.box((0,15,0),(10,6,10),BUTTER,1.6,(0,14,0))


def tea(m, ink):
    jade, green, gold=0x72CEAA,0x15675E,0xE6B51C
    # Foot, belly, rolled mouth and fitted lid.
    m.lathe([(-20,10),(-19,12),(-17,12),(-14,16),(-9,18),(-3,19),
             (3,17),(7,13),(8,11),(9,11),(10,10),(11,12),(12,12),(15,7),(15,3)],
            [green,gold,green,jade,jade,jade,jade,green,gold,green,gold,gold,jade,green],20)
    puck(m,0,16,0,2,3,CRUST)
    dot(m,0,18,0,3.45,0xF9D949)
    # Rising handle on a pair of hinged lugs.
    path=[]
    for j in range(21):
        a=j*tau/40
        path.append((14*cos(a),9+18*sin(a),1,1.43))
    sweep(m,path,0xAC7116,9,streak=BUTTER)
    for s in SIDES:
        m.rod((s*14,4,1),(s*14,10,1),2.45,green)
        disc(m,s*14,8,2.7,2.9,2.4,GOLD,10)
        disc(m,s*14,8,4,1.6,1.3,BUTTER,9)
    sweep(m,[(-14,-7,0,6),(-20,-5,0,5.3),(-23,0,0,3.8),(-25,6,0,3.5),
             (-29,8,0,3.1)],jade,11,streak=0xDBFBEA)
    m.rod((-28,7.5,0),(-30,8.6,0),3.35,gold,12)
    m.rod((-29,8.2,0),(-30.3,8.8,0),2.25,green,12)


def wheel(m,x,y,z,r):
    m.ring((x,y,z),r,.68*r,2.6,INK,16)
    m.ring((x,y,z),.9*r,.77*r,2.9,STEEL,16)
    for j in range(4):
        m.box((x,y,z),(.14*r,1.45*r,1.4),STEEL,rot=(0,0,45*j))
    disc(m,x,y,z,.27*r,3.4,SLATE,10)
    disc(m,x,y,z,.15*r,4,SILVER,10)


def popper(m, ink):
    carmine=0xAC163B
    m.box((0,-14,0),(24,13,19),carmine,1.2)
    m.box((0,-14,1),(23.6,12,18),0xF93354,.73)
    for s in SIDES:
        wheel(m,4,-20,s*11,7.5)
        m.box((-9,-22,7*s),(2.7,10,2.8),SLATE,.42)
        for t in SIDES:
            m.box((11*s,4,8*t),(2,23,2),STEEL,.4)
        m.rod((-12,-7,s*7),(-17,-5,s*7),.9,SLATE,7)
    m.rod((-17,-5,-7),(-17,-5,7),1.3,INK,8)
    m.box((0,-7,0),(26,3,20),HONEY,.65)
    m.box((0,-5.5,0),(23,1.6,18),SILVER,.48)
    # The popped corn fills the glassless cart between the uprights.
    m.ball((0,-3,0),(10,6,8),VANILLA,12,5)
    for j in range(36):
        t=2.4*j
        r=1.65*sqrt(j+1)
        x,z=r*cos(t),r*.8*sin(t)
        h=3.1-.058*r*r+.74*sin(4*t)
        m.ball((x,h,z),(2.54,2.25,2.43),MILK if j%3 else TOAST,7,4)
        dot(m,x+.9,h+1.17,z+.74,1.37,VANILLA)
    m.box((0,17,0),(29.8,5,21.6),carmine,.9)
    for j in range(7):
        m.box(((j-3)*4.3,18,0),(4.2,5.8,22.7),MILK if j%2 else 0xFF5365,.51)


def pie(out, ink):
    m=Model()
    m.lathe([(-10,17),(-9,20),(-3,23),(-1,24.5),(1,24.5),(1,22),(0,21)],
            [INK,0x35317D,0x5750A5,0x332E72,0x827DE5,0x282460],22)
    puck(m,0,.9,0,21.6,4,0x39104E,24)
    for j in range(35):
        t=2.4*j
        r=3.18*sqrt(j+1)
        dot(m,r*cos(t),2.1,r*sin(t),2.65,BERRY if j%2 else 0x4F176B)
    # Crimped pastry border and crossing bands over the fruit.
    for j in range(22):
        a=tau*j/22
        m.ball((20*cos(a),3.22,-20*sin(a)),(3.2,3.2,4.1),
               0xF3B351 if j%2 else TOAST,8,5,(0,j*360/22,18))
    for k in (0,1):
        a=Model()
        for x in (-12,0,12):
            length=2*sqrt(21**2-x*x)
            a.box((x,4.72+1.46*k,0),(5.25,2.74,length),0xFEDA6E if k else 0xE8A556,.73)
        m.add(a,rot=(0,k*90+9,0))
    out.add(m,rot=(20,0,0))


def gumball(m, ink):
    enamel=0xE32C3D
    m.lathe([(-26,13),(-24,15),(-22,15),(-21,13),(-5,10),(-4,11),
             (-3,11),(-2,9)], [CHERRY,enamel,RED,enamel,CHERRY,STEEL,SILVER],18)
    # A globe suggested by the curved specular highlights. No opaque
    # shell conceals the individually modeled candies.
    for j,(y,r,n) in enumerate([(-.6,8,8),(4,11,11),(9,12,12),(14,11,11),(19,8,8)]):
        for i in range(n):
            a=tau*(i+.43*j)/n
            x,z=r*cos(a),r*sin(a)
            shade=(RED,GOLD,0x836AF1,0x14CE69,0xF786C7,0x109EE8)[(5*i+j*3+j//2)%6]
            dot(m,x,y,z,3.67,shade)
            if i%2:
                m.ball((x+.72*3.5*cos(a),y+2.34,z+.72*3.5*sin(a)),
                       (.77,.85,.77),WHITE,5,3)
    for s in SIDES:
        points=[]
        for j in range(13):
            a=(j-6)*.157
            points.append((s*15.3*cos(a),9+15.3*sin(a),3.2*cos(a),.58))
        sweep(m,points,SILVER,6,streak=WHITE)
    puck(m,0,21,0,9.8,2.6,SILVER)
    puck(m,0,23,0,8,2.5,CHERRY)
    m.rod((0,24,0),(0,27,0),8,RED,16,4)
    puck(m,0,27,0,3.6,2,CORAL)
    m.box((0,-13,11.8),(12,12,2.8),SLATE,.87)
    m.box((0,-13,13),(10,10,1.5),STEEL,.57)
    disc(m,0,-13,14,3.5,2,SLATE)
    m.box((0,-13,15),(7,2,2),SILVER,.61,(0,0,29))
    panel(m,0,-9.3,13.77,4,.87,INK)
    m.box((0,-23,14.6),(8,5,2.4),INK,.76)
    m.box((0,-24,16),(7,3,2),STEEL,.61,(-17,0,0))


def bento(out, ink):
    a=Model()
    lacquer, dark, wood=0xB0393D,0x29272A,0x403E3C
    for y,w,h,c in ((-9,36,6,dark),(-5.8,36.6,1.6,INK),(-2,36,6.7,wood)):
        a.box((0,y,0),(w,h,w),c,.78)
    for s in SIDES:
        a.box((17*s,3,0),(2.45,10,36),dark,.53)
        a.box((0,3,17*s),(33,10,2.43),dark,.51)
        a.box((17*s,8,0),(2.8,1.8,36.4),lacquer,.48)
        a.box((0,8,17*s),(33,1.9,2.87),lacquer,.48)
    a.box((0,4,0),(1,5.6,32),lacquer)
    a.box((0,4,-2),(32,5.6,1),lacquer)
    a.ball((-8,6,7),(8,6.7,8.6),WHITE,12,6)
    for j in range(18):
        r=1.57*sqrt(j)
        a.ball((-8+r*cos(j*2.4),12.5-.057*r*r,7+r*sin(j*2.4)),(1.6,.95,1.1),
               MILK if j%2 else 0xF3EAD8,6,4,(0,51*j,0))
    for j in range(3):
        a.box((-12+4.4*j,6,-9),(4.5,9,10),0xF39329,1,(j*6,8,9))
    for j in range(11):
        x,z=8+5*cos(j*2.4),-8+4*sin(j*2.4)
        dot(a,x,7+j%3,z,3.34,LEAF if j%3 else LIME)
    for x in (4.5,11):
        a.rod((x,7,13),(x,10,1),3.1,TOAST,9,2.4)
        for k in range(4):
            dot(a,x+.58*cos(k*3),9+.72*k,12-k*3,2.38,VANILLA)
        for s in SIDES:
            a.rod((x,10,2),(x+1.7*s,12,-2),.5,CORAL,6,1.4)
    out.add(a,rot=(21,-17,0))


def scoop(m,x,y,z,r,shade):
    m.ball((x,y,z),(r,.88*r,r),shade,12,7)
    for j in range(9):
        a=tau*j/9
        m.ball((x+r*.79*cos(a),y-r*.4,z+r*.79*sin(a)),(.24*r,.28*r,.24*r),shade,7,4)


def icecream(m, ink):
    m.lathe([(-29,1),(-3,8.4),(-2,10),(0,10),(2,9)],
            [0xEFB868,CRUST,TOAST,HONEY],16)
    # Opposite helices emboss the diamond pattern all around the cone.
    for j in range(7):
        for s in SIDES:
            line=[]
            for i in range(11):
                r=2.06+.64*i
                t=j*tau/7+s*.205*i
                line.append((r*cos(t),-25+2.2*i,r*sin(t),.26+.018*i))
            sweep(m,line,0xAE6C32,5,ref=(0,1,0))
    scoop(m,0,3,0,10.3,0x75413E)
    scoop(m,-.52,12,0,9.47,0xF9ACBF)
    scoop(m,.46,19,0,7.47,MILK)
    cherry(m,1,26.5,0,3.68)


def espresso(m, ink):
    dark, scarlet=0x790A12,0xDB1A14
    m.box((0,-17,0),(34,8,26),dark,1.45)
    m.box((0,-16.5,1),(35,7,26),scarlet,1.23)
    feet(m,13,-21,9,4,2,CRUST)
    m.box((0,1,-7),(32,33,12),dark,1.5)
    m.box((0,2,-1),(26,28,3),scarlet,.8)
    panel(m,0,0,-13.1,21,20,CHERRY)
    for j in range(-3,4):
        panel(m,0,j*2,-13.44,16,.82,INK)
    m.box((0,14,-1),(35,14,25),scarlet,2.5)
    m.box((0,13,9),(34,12,6.5),0xF32220,1.8)
    m.box((3,21,-6),(17,4,11),dark,.9)
    for s in SIDES:
        disc(m,s*11,14,12,3,2,SLATE,12)
        disc(m,s*11,14,13.5,2.5,2,INK,12)
        m.box((s*11,14,14.6),(4,.72,.63),STEEL)
    disc(m,0,14,13,5,2.4,STEEL,18)
    disc(m,0,14,14.2,4.1,.9,WHITE,18)
    m.rod((0,14,14.9),(1.9,16.3,14.9),.36,CHERRY,5)
    for y,r,c in ((7,6,INK),(5,5,STEEL),(3,4,SILVER),(1,2,STEEL)):
        puck(m,0,y,5,r,2.4,c)
    m.rod((-1,4,8),(-13,3,19),1.97,INK,10)
    m.rod((-12,3,18),(-14,3,20),2.07,CRUST,10)
    m.path([(11,8,7),(12,1,8),(14,-6,6)],.95,SILVER)
    m.box((0,-12.8,5),(31,1.7,17),STEEL,.63)
    for i in range(-6,7):
        m.box((2.15*i,-11.97,6),(.81,.44,13),SILVER)
    cup=Model()
    cup.lathe([(-12,3.4),(-11,4.6),(-8,5.6),(-6,5.6),(-6,4.9),
               (-7,4.8),(-7.4,4.7)],[STEEL,WHITE,WHITE,MILK,COCOA,FUDGE],16)
    cup.ring((6,-8.4,0),2.5,1.37,1.6,WHITE,12)
    m.add(cup,(0,0,6))


def awning(m,x,y,z,count,w,d,a,b):
    for j in range(count):
        c=a if j%2 else b
        u=x+w*(j-(count-1)/2)
        m.box((u,y,z),(w-.07,2.4,d),c,.38,(15,0,0))
        m.box((u,y-d*.14-1,z+d*.47),(w-.1,3.5,1.5),c,.41)


def foodtruck(m, ink):
    aqua, teal, orange=0x5BCCBE,0x248F8B,0xEC7A43
    m.box((0,-9,0),(50,7,22),INK,1)
    m.box((0,-5,0),(51,11,22.6),aqua,1.35)
    m.box((-10,5,-4),(30,21,14),teal,1)
    m.box((-10,6,2),(28,15,2),SLATE,.54)
    for s in SIDES:
        # Tires and separate wheel arches on both sides of the chassis.
        for x in (-16,16):
            disc(m,x,-11,11*s,6.6,4,INK,16)
            disc(m,x,-11,13*s,4,1.2,SLATE,12)
            disc(m,x,-11,13.7*s,2.5,.8,STEEL,10)
            m.ring((x,-11,s*13.77),4.2,3.5,.78,0x5F6678,12)
        panel(m,7,-4,s*11.3,1,10,teal)
        panel(m,11,-1.8,s*11.5,4,1,INK)
        m.box((s*25,-10,0),(3,3,23.4),SILVER,.72)
        m.box((s*25.5,-5,8),(1.33,3,3),GOLD,.55)
        m.box((s*25.5,-5,-8),(1.34,3,3),GOLD,.55)
        m.box((-10+s*14,8,9),(2,17,5),aqua,.52)
    m.box((12,7,0),(15,17,22),teal,1.2)
    m.box((12,8,0),(10,9.3,22.7),INK,.82)
    m.box((19.4,8,0),(1,10,17),SLATE,.45)
    m.box((20,8,-4),(.47,7,2.3),STEEL,rot=(18,0,0))
    m.box((25.5,-5,0),(1,6,11),SLATE,.44)
    for y in (-7,-5,-3):
        m.box((26.1,y,0),(.76,1,10),SILVER)
    # Open serving hatch, raised counter, two condiment bottles.
    m.box((-10,1,10),(28,2,7),CRUST,.6)
    m.box((-10,2,10),(28,1,7.3),TOAST,.32)
    for j,c in enumerate((RED,GOLD)):
        puck(m,-20+j*3,4.5,8,1.26,4,c,8)
        m.rod((-20+j*3,6,8),(-20+j*3,8,8),1.15,c,8,.32)
    for j in range(3):
        m.box((-7+j*3,5,4),(2.5,5,1.35),MILK,.24)
        panel(m,-7+j*3,5,4.73,2.3,2.55,orange)
    m.box((-3,15,0),(46,3,24),teal,.6)
    for j in range(11):
        m.box((-23.5+4.1*j,16.7,0),(4,2.58,24.6),orange if j%2==0 else VANILLA,.41)
    awning(m,-10,13.7,14,7,4,9,VANILLA,orange)
    for x in (-14,-6):
        panel(m,x,7,-11,5,11,SLATE)
        panel(m,x,7,-11.5,3.5,9,0x447184)


def sundae(m, ink):
    # Long footed soda glass, with a banana curving up on each side.
    dish=Model()
    dish.lathe([(-15,8),(-14,10),(-13,10),(-12,6),(-10,5),(-9,9),
                (-5,14),(-1,16),(0,16),(0,14.8),(-2,13)],
               [SLATE,STEEL,SILVER,STEEL,0x899BC0,0x8091B2,SILVER,
                0xAAC4DF,WHITE,0x6783AA],18)
    for p in dish.points:
        p[0]*=1.48
        p[2]*=.76
    m.add(dish)
    for s in SIDES:
        z=s*8.65
        sweep(m,[(-24,8,z,.84),(-20,4,z,2),(-13,.6,z,3.07),(0,-.5,z,3.4),
                 (11,1,z,3.18),(19,6,z,2.58),(23,11,z,1.32)],0xFFCF56,8,streak=VANILLA)
        m.rod((23,11,z),(24,13,z),1.51,FUDGE,7)
    for j,c in enumerate((FUDGE,MILK,PINK)):
        x,y=(j-1)*12,6+(j%2)*4
        scoop(m,x,y,0,8.4,c)
        m.ball((x,y+5,0),(6.55,3.5,6.5),COCOA,12,6)
        for k in (-1,1):
            drip(m,x+k*3,y+5,5.1,1.13,3+(k+1)*1.3,COCOA)
        cherry(m,x,y+9.7,0,2.45)


def candyshop(m, ink):
    rose, mauve, peach=0xDF6390,0x99395D,0xF5A9BE
    m.box((0,-19,0),(47,4,39),STEEL,.8)
    m.box((0,-17,0),(45,1.4,38),0xDBCCE2,.4)
    m.box((0,-4,0),(33,26,28),MILK,.91)
    # Gable faces both ends. Each roof slope has overlapping rows of tiles.
    m.poly([(-16,8),(0,20),(16,8)],-13.9,13.9,WHITE)
    for s in SIDES:
        for j in range(5):
            x=s*(1.8+3.68*j)
            m.box((x,20.5-2.81*j,0),(5.2,2.25,32),
                  rose if j%2==0 else 0xEC85AF,.51,(0,0,-36*s))
        for z in (-9,0,9):
            m.box((16.4*s,-5,z),(1.17,16,8),CRUST,.42)
            m.box((17.1*s,-4,z),(.49,13,5.8),BLUE)
            m.box((17.5*s,-4,z),(.4,1.1,6),HONEY)
            m.box((17.75*s,-1,z+1),(.4,4,1),CYAN,rot=(23,0,0))
        a=Model()
        awning(a,0,4,0,9,3,6,MILK,rose)
        m.add(a,(18.7*s,0,0),(0,90*s,0))
        dot(m,0,21,15*s,2.74,WHITE)
        m.box((s*12,-14,16),(5,6,4),mauve,.7)
        for j,c in enumerate((LIME,RED,BUTTER)):
            x=s*(11+j)
            puck(m,x,-10.5+j,16,.49,9+j,CRUST,6)
            dot(m,x,-6+j*2,16,1.87,c)
    m.box((0,-7,14),(15,20,2),CRUST,.35)
    for x in (-3.4,3.4):
        panel(m,x,-4,15.32,5.5,11,BLUE)
        panel(m,x,-12,15.32,5.5,4,VANILLA)
        panel(m,x,-5,15.7,5.5,1.2,HONEY)
        disc(m,x,-9,16,.8,1.1,GOLD,8)
    awning(m,0,4,16,5,4,8,WHITE,peach)
    disc(m,0,12,14.4,4.9,2,LEAF,14)
    disc(m,0,12,15.6,3.84,.8,LIME,14)
    disc(m,0,12,16,2.28,.7,WHITE,12)
    for j in (-10,0,10):
        panel(m,j,-6,-14.1,6.5,15,peach)
        panel(m,j,-4,-14.48,5,9,mauve)


def soda(m, ink):
    chrome=0xD9D9E1
    m.box((0,-21,0),(31,6,23),SLATE,1.2)
    m.box((0,-20,0),(32,5,24),chrome,.82)
    m.box((0,-17.55,4),(27,1.4,14),INK,.5)
    for j in range(12):
        m.box((-12+2.18*j,-16.65,4),(1.28,.73,12),SILVER,.28)
    m.box((0,1,-5),(28,43,13),STEEL,1)
    m.box((0,-8,1),(25,18,2),chrome,.53)
    m.box((0,13,0),(29,23,22),SLATE,1.5)
    m.box((0,24,0),(29.7,2.4,22.7),chrome,.72)
    m.box((0,13,10.5),(27,21,2),INK,.45)
    for j,c in enumerate((0xFA4910,GOLD,0x0ACB9F)):
        x=(j-1)*8
        m.box((x,15,12),(6.7,14,1.9),c,.64)
        panel(m,x,20,13,4.9,1.12,WHITE)
        puck(m,x,5,12,2.48,6,STEEL,10)
        puck(m,x,1,12,1.68,3,INK,10)
        m.box((x,-.5,9),(3.4,8,1.2),SILVER,.33,(13,0,0))
    for s in SIDES:
        for y in range(7,18,2):
            m.box((s*14.5,y,-3),(.46,.87,9),INK)
    cup=Model()
    cup.lathe([(-16.6,3),(-15,3.44),(-9,4),(-7,4.4),(-6,4.9),(-5,4.8),
               (-5,4),(-6,3.8)], [CHERRY,RED,WHITE,CORAL,WHITE,WHITE,FUDGE],14)
    straw(cup,1,-6,-1,.38,4.67)
    m.add(cup,(-7,0,5))


def build(m, index, ink):
    builders = (
        waffle, pizza, toastie, cupcake, pretzel,
        donut, milkshake, sushi, dumpling, taco,
        burger, ramen, popstick, pancakes, tea,
        popper, pie, gumball, bento, icecream,
        espresso, foodtruck, sundae, candyshop, soda,
    )
    builders[index](m, ink)
