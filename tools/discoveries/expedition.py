"""Glass Garden through Abyss Explorer. +Y up, +Z front."""
from math import cos, sin, tau
from mesh import Model
from figures import _carve
from finish import stamp


WHITE, CREAM, LEMON, GOLD, BRASS = 0xFFFEF7, 0xFFF1BF, 0xFFF586, 0xFFBA17, 0xA86A1C
DARK, INK, STEEL, SILVER = 0x192733, 0x201627, 0x536375, 0xCCDDE1
BOTH = (-1, 1)


def dial(m, x, y, z, r, d, c, n=12):
    m.rod((x, y, z-d/2), (x, y, z+d/2), r, c, n)


def greenhouse(m, ink):
    # Running bond brickwork, with a sill and a pair of raised planting beds.
    m.box((0,3,0), (36,5.7,30), 0x743931, .7)
    for layer in range(2):
        y = 1.52 + 2.93*layer
        for s in BOTH:
            for k in range(4+layer):
                edge = layer and k in (0,4)
                x = (k - 1.5 - .5*layer) * 9 + (2.25 if k == 0 else -2.25 if k == 4 else 0)*layer
                m.box((x,y,s*15), (4.3 if edge else 8.8,2.78,1.25),
                      (0xC76A41,0xDD8861,0xAF503B)[(k+layer)%3], .23)
            for k in range(4):
                m.box((s*18,y,(k-1.5)*7.5), (1.3,2.72,7.23), 0xAD5840 if k%2 else 0xC77750, .22)
    m.box((0,6.48,0), (39,1.9,33), SILVER, .55)
    for s in BOTH:
        m.box((0,8,s*7.5), (33,2,11), 0x6C442D, .4)
        for i in range(5):
            x, z = (i-2)*6.4, s*7.5 + 1.35*sin(4*i+s)
            h = 13.6 + ((i+s)*5 % 8)
            m.rod((x,8,z), (x,h,z), .68, 0x27883C, 6)
            for j in BOTH:
                m.ball((x+2*j,h-3+j,z), (3.8,1.8,2.4),
                       0x2DB94E if j > 0 else 0x177438, 6, 4, (0,0,36*j))
            m.ball((x,h,z), (2.5,2.8,2.35), 0x46AC42 if i%2 else 0xA11B83, 7, 4)
            if not i%2:
                m.ball((x-.45,h+1.6,z+.4), (1.85,1.55,1.75), 0xFA53BF, 6, 4)
    # Open sides let the plants show through. Three tinted roof lights
    # on each pitch, with white glazing bars and brass flashing at the eaves.
    for s in BOTH:
        for x in (-18,-6,6,18):
            m.box((x,19,s*15), (2,24.2,2), WHITE, .21)
            m.rod((x,30,15.7*s), (x,47,0), 1.32, WHITE, 8)
            m.box((x,29.5,s*15), (2.6,2.9,2.55), 0xCDA631, .26)
        m.box((s*18,19,0), (1.88,24,1.9), SILVER, .18)
        m.box((s*18,30.5,0), (2.15,1.8,31), GOLD, .2)
        for x in (-12,0,12):
            m.box((x,38.6,s*7.6), (11.5,21.8,1.4), 0x51BDBE, .37, (-42*s,0,0))
            m.box((x-3,39.02,s*8.25), (1.2,18,.27), 0xA2F7ED, 0, (-42*s,0,0))
        m.box((0,30.8,s*15.6), (39.5,2.1,2.65), 0xF8D958, .42)
        m.box((0,31.5,s*16.8), (38,.7,.7), LEMON)
    m.box((0,47,0), (39,2.45,3.5), 0xFADA55, .43)


def amber(m, ink):
    # A polished viewing face surrounded by irregular amber facets.
    wine, plum, rose = 0x43112F, 0x66253C, 0xAC6463
    m.box((0,3,0),(43,6,20),wine,1.35)
    m.box((0,6,0),(42.2,1.8,19.5),rose,.56)
    m.box((0,8,0),(28,4,15),plum,1)
    for s in BOTH:
        m.box((0,3,s*10),(31,2.4,1.2),plum,.22)
        m.box((0,3.72,s*10.55),(23,.53,.52),rose)
        m.box((0,9,s*7.5),(21,3,3),wine,.6)
        m.box((0,10.15,s*7.7),(15,1.7,2.8),rose,.5)
    outline = [(-15,10),(14,10),(20,15),(24,24),(19,36),(11,43),(5,46),
               (-4,45),(-14,40),(-22,32),(-24,23),(-21,16)]
    prev = None
    for z,k,c in [(-10,.66,0xB54805),(-7,.92,0xE66A06),(-1,1,0xA73604),
                  (6,.94,0xE05600),(9.5,.83,0xFF8311),(10,.77,0xFFCC10)]:
        ring = [(x*k,27+(y-27)*k,z) for x,y in outline]
        if prev is None:
            m.face(ring[::-1], c)
        else:
            for i in range(len(ring)):
                m.face([prev[i-1],prev[i],ring[i]], c)
                m.face([prev[i-1],ring[i],ring[i-1]], 0xFFAC06 if (i+z)%4 < 1 else c)
        prev = ring
    m.face(prev, 0xFAC50B)
    # The fossil is inlaid in the polished face. Retain its pixel contour.
    fossil = {(x,y):color for (x,y),color in ink.items()
              if 17 <= x < 49 and 17 <= y < 38 and color >> 16 < 185 and (20 <= x < 45 or y < 29)}
    stamp(m, fossil, (0,28,10.12), 30,19.7, (17,17,49,38))
    for x,y,w,h in [(6.6,37.8,4.5,1.6),(11.3,35.6,2,1.7),(-12,34,1.4,1.6)]:
        m.box((x,y,10.1),(w,h,.44),0xFFFBAC,.15)
    # Prehistoric three-toed track on the back of the stone.
    m.ball((0,23,-10),(6,4,.76),wine,10,4)
    for j in (-1,0,1):
        m.ball((6*j,30-abs(j)*2,-10),(2.4,4.4,.7),plum,8,4,(0,0,-33*j))


def hatch(m, ink):
    moss, jade, mint = 0x30574B, 0x59A080, 0xA3D7BD
    # A broken shell with a real inner wall and a chipped, uneven rim.
    outer = [(0,6),(1.7,10),(6,14.7),(12,17.2),(17,18)]
    rings = [[(r*cos(tau*i/20), y, -r*sin(tau*i/20)) for i in range(20)] for y,r in outer]
    m.face(rings[0][::-1],0xBA9274)
    for i in range(1,len(rings)):
        m.bridge(rings[i-1],rings[i],0xCDA680 if i < 3 else CREAM)
    rim = [(x,18.5+(i%2)*(3+i%3),z) for i,(x,y,z) in enumerate(rings[-1])]
    inner = [(.9*x,y-.15,.9*z) for x,y,z in rim]
    m.bridge(rings[-1],rim,CREAM)
    m.bridge(rim,inner,WHITE)
    m.bridge(inner,[(.78*x,11,.78*z) for x,y,z in inner],0x9A725D)
    m.ball((0,12,0),(14.2,4,14.2),0x966850)
    # Curled tail, tummy and tiny forearms.
    _carve(m,[(-7,18,-3,5.3),(-16,20,-4,4.1),(-20,25,-4,3.4),(-20,31,-3,2),(-18,35,-2,.3)],jade,8,streak=mint)
    m.ball((0,21,0),(11.5,12.7,10.7),moss,12,7)
    m.ball((3,21,5),(8,10,7),CREAM,10,6)
    for s in BOTH:
        m.ball((s*10,20.1,10),(5.1,3.2,3.6),jade,9,5,(0,0,-19*s))
        for j in (-1,0,1):
            m.ball((10*s+1.8*j,19.3,12.7),(.95,1.35,1.2),moss,6,4)
    m.ball((1,39,0),(15.5,13.5,13),jade,14,8)
    m.ball((12,36,0),(10.7,7.8,10.3),jade,12,7)
    m.ball((12,31.4,0),(9.2,3.8,9.6),moss,12,5)
    for s in BOTH:
        m.ball((13,31,8.65*s),(6.6,1.55,1.55),INK,10,4,(0,0,-7))
        m.ball((13,30.85,9.32*s),(4.9,.8,1.2),0xDC7780,8,4,(0,0,-7))
        m.ball((20.6,37.8,4.5*s),(1,1.3,.93),moss,7,4)
        # Concentric glassy eyes, with the catchlight on the pupil.
        for z,x,r,c in [(11,-2,6.7,INK),(11.9,-2,6.1,WHITE),(12.8,-1,5.45,0x726898),(13.6,-.55,4.36,0x150E29)]:
            m.ball((x,40,z*s),(r*.91,r,2.25),c,12,6)
        m.box((-1.4,42.1,15.75*s),(2.7,2.8,1.1),WHITE,.4)
    for i in range(3):
        m.ball((-11+4*i,31-i*3,-8),(2,2.2,2),mint,7,4)
    # The brass key projects from the shell's right shoulder.
    m.rod((11,18,8),(19,15,12),1.45,BRASS,8)
    m.ring((19,15,12),3.6,1.65,2.2,GOLD,12)
    m.ring((16.3,19.4,12.2),3,1.1,2,GOLD,12)


def beacon(m, ink):
    navy, cobalt, foam = 0x1F2C53, 0x284FCB, 0xBEDBFF
    red, dark, stone = 0xD41034, 0x84101A, 0xFFD8BA
    # Low tidal shelf with a breaking wave over the rocks.
    water = Model()
    water.lathe([(0,22),(.7,25),(1.6,26),(2.8,24),(3.15,21)],
                [0x132E9C,cobalt,0x3683FF,foam],24)
    for p in water.points:
        p.z *= .78
    m.add(water)
    for i in range(13):
        a = i*tau/13
        m.ball((15*cos(a),4.95,11*sin(a)), (5+i%3,2.85+.58*(i%4),4.3+i%2),
               (navy,0x2F518B,0x384F72)[i%3],7,4,(8,i*31,4))
        if i%3:
            m.ball((21*cos(a),2.94,15.9*sin(a)),(2.34,.58,1.5),foam,6,4)
    # Stone pier, red bands, keeper's walk and roof.
    m.lathe([(3,13),(14.5,10),(15.2,11.5),(16.3,11.5),(16.8,11),
             (16.8,7.3),(23,6.9),(29,6.4),(34.4,5.95),(38.6,5.55),
             (39,7.4),(40.4,7.8),(41.1,7.8),(41.4,4.8),
             (43,4.8),(43.3,4.25),(48.7,4.25),(49.2,6.2),
             (50.5,6.2),(54.7,1.1),(56,1.1),(56.8,0)],
            [0x996037,dark,dark,red,0xED2542,stone,red,stone,red,
             dark,dark,red,0x812236,0xCB765E,BRASS,0xFFB02B,0x881524,
             red,0xB91132,red,0xFF555C],16)
    for y,z in [(19.7,7.1),(31.9,6.21)]:
        m.box((0,y,z),(1.65,2.9,.63),0x602438,.22)
        m.box((0,y+.31,z+.33),(.86,1.38,.26),0xFFAB29)
    m.box((0,20,-7.08),(3.5,6.4,1),0x64363A,.32)
    m.box((0,20,-7.53),(2.6,5.6,.45),0x8A4B29,.18)
    dial(m, .7,20,-7.91,.35,.42,GOLD,7)
    # Brass mullions divide the curved glazing inside the keeper’s walkway.
    for i in range(12):
        a = i*tau/12
        x,z = 7.4*cos(a),7.4*sin(a)
        nxt = a+tau/12
        m.rod((x,40.5,z),(x,44,z),.36,dark,6)
        m.rod((x,43.7,z),(7.4*cos(nxt),43.7,7.4*sin(nxt)),.4,red,6)
        if i%2 == 0:
            m.rod((x*.59,43,z*.59),(x*.59,49,z*.59),.51,0x814315,6)
        else:
            m.box((4.18*cos(a),46.2,4.18*sin(a)),(3.25,3.8,.45),LEMON,.16,(0,90-i*30,0))
    stamp(m,ink,(0,46.16,4.5),3.2,3.5,(30,13,34,16))


def sonar(m, ink):
    # The wedge profile gives the radar display and key deck distinct pitches.
    shell, edge, lip = 0x30294F, 0x666AC0, 0x9799F4
    wall = Model()
    wall.poly([(-18,0),(12,0),(12,35),(10,37),(0,37),
               (-6.8,11),(-18,5)],-16.5,16.5,shell)
    m.add(wall,rot=(0,90,0))
    m.box((0,36.85,-5.6),(34,1.67,11.7),edge,.54)
    m.box((0,37.42,-.17),(32,.77,1),lip,.16)
    for s in BOTH:
        for z in (-8,13):
            m.box((s*12,-.6,z),(6,1.4,5),INK,.33)
        for j in range(4):
            m.box((s*16.53,22+2.5*j,-5),(1,1.25,9),DARK,.25)
        dial(m,s*12.5,31,-12.1,1.05,.92,SILVER,7)
    m.box((0,16,-12.1),(23,21,1.5),INK,.55)
    for y in (10,13,16,19,22):
        m.box((0,y,-13),(20,1.72,1),STEEL,.25)
    # Telescoping antenna and its polished end stop.
    x,z = 12.8,-7.4
    m.rod((x,37,z),(x,40,z),2.12,lip,10)
    m.rod((x,39,z),(x,52,z),.86,SILVER,8)
    m.rod((x,39.7,z),(x,46,z),1.23,STEEL,8)
    m.ball((x,52,z),(2.85,3.14,2.85),edge,10,6)
    m.ball((x-.95,53,z+1.36),(1.08,1.12,1.22),WHITE,7,4)
    # Preserve the original radar phosphor, in its own recessed round bezel.
    a=Model()
    a.box((0,0,0),(34.14,27.15,1.82),edge,.58)
    a.box((0,0,.85),(32.6,26.35,.86),0x252041,.38)
    for s in BOTH:
        for t in BOTH:
            dial(a,s*13,t*10,1.54,1.45,.82,0x0F0C22,8)
            dial(a,s*13,t*10,2,.64,.44,WHITE,6)
    dial(a,0,0,1.8,12.73,1.6,0x120F23,24)
    a.ring((0,0,2.6),11.96,10.66,1.35,0x18704D,24)
    dial(a,0,0,2.64,10.75,.8,0x4AC691,24)
    phosphor = {(x,y):c for (x,y),c in ink.items()
                if ((x-28.5)/8.6)**2+((y-29.5)/10.85)**2 < .93}
    stamp(a,phosphor,(0,0,3.17),21,21,(20,19,38,41))
    dial(a,0,0,3.4,1.65,.56,shell,10)
    dial(a,0,0,3.76,.8,.33,0x8EB4FF,8)
    m.add(a,(0,23.93,3.45),(-14.65,0,0))
    # Orange switches in two banks on the projecting control deck.
    keys = Model()
    keys.box((0,0,0),(34,13,2.25),edge,.59)
    keys.box((0,0,1),(31.9,11.2,.85),shell,.38)
    for x,y,w in [(-10,-2.4,8.6),(-8,2.4,9.5),(1,2.4,3.5),(0,-2.4,4.8),(10,2.4,6),(8,-2.4,4.9)]:
        keys.box((x,y,1.72),(w+1.3,4.32,1.1),BRASS,.36)
        keys.box((x,y,2.33),(w,3.44,1.85),0xFFA458,.43)
        keys.box((x-.25*w,y+.8,3.27),(.36*w,.83,.2),CREAM)
    m.add(keys,(0,8,12.5),(-61.8,0,0))


def sub(m, ink):
    orange, yellow, brown = 0xE78306, 0xFFD208, 0x843609
    red, scarlet, glass, aqua = 0xBA1427, 0xFF3941, 0x267CB2, 0x42E4D9
    # The pressure hull broadens at the cabin, then pinches in at the shaft.
    prev = None
    for x,y,r in [(-19,14,2.2),(-15,12,6),(-8,10,9.4),(1,10,10.7),
                  (11,10,9.2),(18,10,6.4),(21,10,3.7),(21.8,10,1.35)]:
        row = [(x,y+r*cos(tau*i/16),r*1.06*sin(tau*i/16)) for i in range(16)]
        if prev is None:
            m.face(row[::-1],brown)
        else:
            for i in range(16):
                light = cos(tau*(i-.5)/16)
                c = yellow if light>-.16 else orange if light>-.9 else 0xF15A0D
                m.face([prev[i-1],prev[i],row[i],row[i-1]],c)
        prev = row
    m.face(prev,brown)
    # Bubble canopy and conning tower. The nose wrap extends around both sides.
    m.ball((2,19,0),(10.8,8.55,8.2),orange,14,8)
    m.ball((1.35,20.7,0),(9.8,7.66,8.12),yellow,14,8)
    m.ball((6.8,21.4,0),(7.8,6.15,8.35),brown,14,7)
    m.ball((7.34,21.67,0),(7.66,5.65,8.45),glass,14,7)
    m.ball((7.76,23,0),(7.32,4.42,8.5),aqua,14,7)
    for s in BOTH:
        m.ball((6,24.5,s*7.56),(1.55,1.34,1.36),WHITE,7,4)
        _carve(m,[(10,8.4,s*9.5,1.44),(16,8.46,s*7.5,1.44),(20,9,s*5.5,1.49),
                  (22,10,-s*.21,1.58)],red,8,ref=(0,1,0),streak=scarlet)
        m.box((14.2,9.07,8.74*s),(7.4,1.47,1.02),scarlet,.34,(0,s*18,0))
        for x,y,z,r in [(-10,11,9.52,2.73),(-.8,9,11.22,3.52)]:
            dial(m,x,y,z*s,r,2.14,brown)
            dial(m,x,y,(z+.71)*s,r*.92,1.5,scarlet)
            dial(m,x,y,(z+1.38)*s,r*.68,.84,glass)
            dial(m,x-.55,y+.47,(z+1.77)*s,r*.46,.51,aqua,9)
            dial(m,x-.85,y+.93,(z+2.02)*s,r*.21,.3,WHITE,8)
        m.poly([(-16,13),(-9,10),(-12,6),(-18,5)],min(6*s,8*s),max(6*s,8*s),orange)
    # Signal lamp, brass aerial, and three scimitar propeller blades.
    for y,h,r,c in [(26,2.6,3.4,brown),(27.7,2.2,3,GOLD),(29.2,2.7,2.5,scarlet),(31,5.4,.91,orange)]:
        m.rod((-1,y,0),(-1,y+h,0),r,c,10)
    m.ball((-1,36.7,0),(1.45,1.32,1.45),GOLD,8,4)
    m.rod((-23,14,0),(-16,14,0),1.9,red,10)
    m.ball((-23,14,0),(1.6,2.64,2.64),orange,8,5)
    for j in range(3):
        a=tau*j/3+.18
        m.ball((-22.7,14+4.6*cos(a),4.6*sin(a)),(1.23,4.12,1.91),
               GOLD if j else yellow,8,5,(j*120+10,0,19))


def build(m, index, ink):
    models = {5: greenhouse, 6: amber, 7: hatch, 8: beacon, 9: sonar, 10: sub}
    models[index](m, ink)
