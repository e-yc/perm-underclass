"""Sourdough branches: four kitchen prints, +Y up and +Z facing the player."""
from math import cos, sin, tau
from mesh import Model
from figures import _carve
from finish import stamp

WHITE, CREAM, MILK = 0xFFFDFA, 0xFFF5BF, 0xFFEADF
GOLD, SUN, HONEY = 0xE9AB10, 0xFFEE51, 0xFF9309
CHERRY, RED, WINE = 0xF22930, 0xC82B37, 0x852033
LEAF, LIME = 0x367128, 0x76B526
BOTH = (-1, 1)


def cookbook(m, ink):
    # Thick cloth covers around an inset block of pages. The page edges
    # continue across the head and foot but stop short of the rounded spine.
    m.box((1,0,0), (38.6,45,11.6), CREAM, .64)
    for s in BOTH:
        m.box((0,0,s*6.6), (42,48,2.55), WINE, .82)
        m.box((.15,.1,s*7.43), (41.2,47.1,1.3), RED, .5)
        for z in (-4,-1,2.4,4.4):
            m.box((1,s*22.48,z), (37,.18,.26), 0xDCC59B)
            if s == 1:
                m.box((20.27,0,z), (.21,43,.3), 0xEBCBA1)
        m.box((-15.9,0,s*8.1), (.88,46,.4),WINE,.17)
    m.box((-19.4,0,0), (6.3,48.6,16.95), RED, 2.25)
    for y in (-18,-15,15,18):
        m.box((-19.45,y,0), (6.82,1.2,17.4), WINE, .45)
    # Embossed, three-lobed chef's toque with a piped edge.
    m.box((2,-3,8.46), (14.3,11.8,1.5), 0x5F1E22, .54)
    m.box((2,-3,8.99), (13,10.8,1.36), CREAM, .41)
    for x,r,y in [(-5.25,4.7,4.5),(9.25,4.7,4.5),(2,6.82,6)]:
        m.ball((x,y,8.52), (r+.67,r+.44,1.4), 0x631724, 12,6)
        m.ball((x,y,9.08), (r,r,2.15), CREAM, 12,6)
    m.box((2,-8,9.74), (15.25,3.34,1.71), CREAM, .48)
    m.box((2,-6.33,9.73), (13.5,.61,.8), 0x9D5830)
    for x in (-1,5):
        m.box((x,-2.9,9.7), (.5,4.33,.28), 0xEBC888)
    # Two page markers tuck into the binding, with fresh herb sprigs.
    for s in BOTH:
        x=7*s
        m.box((x,-23.3,0), (4.3,3.8,5.8), 0x9D741B,.54)
        m.box((x,-24.75,0), (3.34,1.64,5.95), GOLD,.3)
        m.rod((x,-24,1), (x+s*1.2,-31.5,2), .54, LEAF, 6)
        for j in BOTH:
            m.ball((x+j*1.6,-28.8-j,1.8), (1.49,3.43,1.13), LEAF if j < 0 else LIME,7,5,(0,0,32*j))
    # An embossed rolling pin on the back board.
    m.rod((-6,-5,-8.06),(9,5,-8.06),2.62,WINE,10)
    m.rod((-9,-7,-8.43),(12,7,-8.43),.97,GOLD,8)
    m.rod((-5.7,-4.8,-8.71),(8.7,4.8,-8.71),2.13,0xE7AB51,9)


def cake(m, ink):
    # Porcelain plate, sponge and buttercream.
    m.lathe([(0,20),(1,22),(2.25,25.6),(3,25.9),(3.55,25.1),
             (3.01,21),(3,18)], [0xBA9292,0xDAB5AF,MILK,WHITE,MILK,0xE8CCCC],32)
    m.lathe([(2.9,17.5),(3.83,19.3),(6.84,19.75),(7.38,19.91),
             (17.7,19.86),(20.2,19.52),(21,18.52)],
            [0xBA6949,0xE8A879,0xFBC592,MILK,0xF86FA1,0xFDA5CB],32)
    # Pipe a continuous scalloped edge around the cake. Each drip has a
    # different length, a rounded lip, and an underside that meets the cream.
    rows = [[],[],[],[],[]]
    for i in range(60):
        a = tau*i/60
        depth = (5.3+1.54*cos(5*a)) * (.5+.5*cos(12*a))**1.6
        y=16.2-depth
        for row,(h,r) in zip(rows, [(y+.5,19.45),(y,20.05),(y+.42,20.5),
                                      (20.1,20.43),(21.13,19.25)]):
            row.append((r*cos(a),h,-r*sin(a)))
    for a,b,c in zip(rows,rows[1:],(0xC5487C,0xE45791,0xFA71A4,0xFFAED1)):
        m.bridge(a,b,c)
    m.face(rows[-1],0xFFAACD)

    # Strawberries with leafy tops, spaced between three striped candles.
    for i in range(5):
        a = tau*i/5+.22
        x,z = 14*sin(a),14*cos(a)
        m.ball((x,23.23,z), (3.47,4.36,3.3), 0xD9231C,9,5,(0,0,-23))
        m.ball((x-.43,24.2,z+1.53), (1.75,2.25,1.7), 0xF33822,7,4)
        for s in BOTH:
            m.ball((x+1.37+s*1.1,26.45,z), (2.4,.95,1.55),LEAF if s<0 else LIME,7,4,(0,0,29*s))
        m.rod((x+1.3,26.25,z), (x+2,28.2,z+.27),.6,LEAF,6)
    for x,z,y,c,lit in [(-7.1,-3,38.4,0x810E80,0xC759BE),
                        (7.1,-3,38.4,0xF28205,0xFFDA2D),(0,5,36,0x175AC5,0x72C2FC)]:
        m.rod((x,20.5,z),(x,y,z),1.66,c,9)
        m.box((x-.55,(y+21.2)*.5,z+1.49),(.69,y-21.34,.38),lit)
        m.rod((x,y-.61,z),(x,y+.28,z),1.71,lit,10)
        m.rod((x,y,z),(x,y+2.3,z),.38,0x522035,6)
        flame=Model()
        flame.lathe([(1.2,.4),(1.95,1.65),(3.86,2.43),(6,1.5),(10,0)],
                    [0xC4540B,HONEY,0xFFB617,SUN],9)
        flame.ball((-.23,3.91,1.5),(.96,2.15,1.13),SUN,8,4)
        m.add(flame,(x,y,z),(0,0,-x*.69))


def mixer(m, ink):
    plum, shadow, blush, pink = 0x740C37, 0x430B26, 0xA44261, 0xE68AA7
    pewter, metal, chrome = 0x625F63, 0xB5B6BC, 0xDFE1E6
    # Casting, rubber feet and the flare at the base of the motor support.
    for x in (-13,14):
        for s in BOTH:
            m.box((x,-.67,6*s),(5,1.65,4),0x2D1624,.38)
    m.box((-.8,2,0),(37.6,5.1,21),plum,2.19)
    m.box((0,2.34,10.14),(23,1.15,.54),blush,.22)
    column = Model()
    column.lathe([(1.9,8.8),(4.54,8.37),(9.7,5.4),(24,4.46),(35.5,5.2),(37.7,6.4)],plum,14)
    for p in column.points:
        p.z *= 1.14
    m.add(column,(-11.8,0,0))
    for s in BOTH:
        m.box((-13.4,19,5.45*s),(1.62,16,.77),blush,.31,(0,0,-2.4))
        m.rod((-12,30,s*4),(-12,30,s*6),1.93,shadow,10)
        m.rod((-12,30,s*5.77),(-12,30,s*6.45),1.33,metal,10)
    # Tilt-head mixer housing. The inlaid chrome belt follows the round nose
    # and motor cap, including the rear face.
    prev = None
    for x,r in [(-19,3.8),(-18,6.39),(-15,8),(-11,8.38),(8,8.39),
                (12,7.75),(15,6.6),(16.3,5),(16.9,3.3)]:
        row=[(x,40.7+r*cos(i*tau/20),r*sin(i*tau/20)) for i in range(20)]
        if prev is None:
            m.face(row[::-1],shadow)
        else:
            for j in range(20):
                c=plum
                if j in (6,15):
                    c = chrome if x >= 12 else metal
                elif j in (3,4,17,18):
                    c = blush
                elif 8 <= j <= 13:
                    c = shadow
                m.face([prev[j-1],prev[j],row[j],row[j-1]],c)
        prev=row
    m.face(prev,plum)
    for s in BOTH:
        m.box((-1,44.36,s*7.47),(19,.67,.88),pink,.28)
        m.box((-6,40.4,s*8.31),(11.3,3.66,.74),shadow,.34)
        m.box((-6,40.4,s*8.74),(9.9,1.74,.5),metal,.18)
        m.rod((-8,40,s*8.6),(-8,40,s*9.8),1.82,shadow,10)
    for j in range(3):
        m.box((-19.03,39+1.65*j,0),(.43,.87,5.45),0x271426,.15)
    m.rod((15.83,42,0),(18.36,42,0),3.34,pewter,12)
    m.rod((17.5,42,0),(19.2,42,0),2.79,chrome,12)
    # The wire whisk drops into a hollow, rolled-rim stainless steel bowl.
    bowl=Model()
    bowl.lathe([(4.22,5.9),(5.1,6.53),(6,6.26),(6.44,5.77),(8,6.13),
                (10,9.31),(12.7,11.06),(17.6,12.39),(26.3,12.87),(27,13.57),
                (28,13.56),(28.43,12.29),(27.2,11.93),(17.9,11.52),(13,10.11),(9.5,6.73)],
               [pewter,chrome,metal,pewter,pewter,pewter,metal,metal,pewter,chrome,WHITE,metal,pewter,metal,pewter],24)
    bowl.lathe([(30,2.26),(31.5,4.63),(32.7,5.76),(34.33,5.89),(35.6,6.45)],
               [shadow,plum,chrome,plum],14)
    bowl.rod((0,24.6,0),(0,31.5,0),1.04,chrome,10)
    for i in range(5):
        a=tau*i/5
        _carve(bowl,[(r*cos(a),y,r*sin(a),.34) for y,r in
                     [(25.5,.45),(22.9,2.66),(18,4.05),(14,3.6),(12.6,.36)]],
               chrome,6,ref=(-sin(a),0,cos(a)))
    _carve(bowl,[(12.5,25.6,1,1.49),(16.3,25.3,1,1.45),(17.3,23.4,1,1.42),
                 (17.3,15.6,1,1.42),(15.65,13.9,1,1.4),(11,13.9,1,1.42)],chrome,8,streak=metal)
    for s in BOTH:
        for j,y,h,w in [(-2,22.2,6.83,2.09),(0,19,4.95,1.55)]:
            a=(j+.43)*tau/24
            bowl.box((12.58*sin(a),y,s*12.58*cos(a)),(w,h,.51),WHITE,.17,(-3*s,15*(j+.43)*s,0))
    m.add(bowl,(5.28,0,0))


def cottage(m, ink):
    dough, crust, toast = 0xC98639, 0x854105, 0x68310C
    raspberry, jam = 0xC20F38, 0x880E20
    # The walls are one gabled solid with gingerbread trim.
    m.poly([(-15,0),(15,0),(15,24),(0,42),(-15,24)],-16,16,dough)
    for s in BOTH:
        m.box((15*s,11.81,0),(1.44,23.62,32.25),crust,.35)
        m.box((15.65*s,11.81,0),(.38,21.75,30.61),0xAD6526)
        for t in BOTH:
            m.rod((15*s,.27,16*t),(15*s,24,16*t),1.09,WHITE,8)
            for i in range(4):
                m.rod((15*s,2.7+i*5.33,16*t),(15*s,5.4+i*5.33,16*t),1.24,raspberry,8)
    # Round candy-glass windows with deep jambs and snowy crossbars.
    def window(x,y,z,turn):
        pane=Model()
        pane.rod((0,0,-.7),(0,0,.71),7.4,toast,12)
        pane.rod((0,0,.62),(0,0,1.18),5.79,0x39A3EA,12)
        pane.ring((0,0,1.23),6.71,5.46,1.52,WHITE,12)
        pane.box((0,0,1.49),(11.4,1.23,.74),crust)
        pane.box((0,0,1.63),(1.32,11.42,.89),crust)
        pane.box((0,-6.7,1.02),(15.62,1.14,3.71),MILK,.32)
        m.add(pane,(x,y,z),(0,turn,0))
    for s in BOTH:
        window(15.82*s,12,0,s*90)
    window(0,12,-16,-180)

    # A sugar-beaded arch, chocolate planking and a brass candy doorknob.
    arch=[(-7.2,.1),(7.2,.1)]+[(7.2*cos(i*tau/24),12+7.2*sin(i*tau/24)) for i in range(13)]
    m.poly(arch,15.93,17.28,toast)
    for j in range(-2,3):
        h=17.5-.47*j*j
        m.box((j*2.38,h/2,17.41),(2.23,h,.52),crust,.16)
    rope=[(-7.2,.2,17.35,1.47)]+[(x,y,17.35,1.47) for x,y in reversed(arch[2:])]+[(7.2,.2,17.35,1.47)]
    _carve(m,rope,raspberry,9,streak=jam)
    for s in BOTH:
        for y in (2.2,6.6,11.3):
            m.ball((s*7.2,y,18.55),(.67,.94,.63),WHITE,6,4)
    for i in (2,4,6,8,10):
        a=i*tau/24
        m.ball((7.2*cos(a),12+7.2*sin(a),18.58),(.62,.86,.61),WHITE,6,4)
    m.ball((4.1,7.7,17.97),(.89,)*3,GOLD,8,4)
    m.rod((0,26.96,15.93),(0,26.96,17.13),3.57,toast,12)
    m.ring((0,26.96,17),3.01,1.94,1.33,CREAM,12)
    stamp(m,ink,(0,26.96,17.26),2.85,2.84,(18,30,21,33))

    # Layered jam shingles on both slopes. Their snowy tips step down the
    # roof and are bordered with thick piped icing at both gables.
    for s in BOTH:
        roof=Model()
        roof.box((0,0,0),(29.5,2.73,39.5),toast,.52)
        roof.box((0,1.24,0),(29.86,1.06,39.67),WHITE,.38)
        for i in range(4):
            for j in range(5):
                x=s*(-10.32+6.74*i)
                z=(j-2)*7.08
                roof.box((x,1.87,z),(6.44,1.45,6.74),jam)
                roof.ball((x-.54*s,2.34,z),(3.28,1.44,3.32),raspberry,7,4)
                roof.box((x+1.67*s,3.3,z-.85),(1.61,.51,1.37),0xF46673,0,(0,0,-21*s))
        for t in BOTH:
            roof.box((0,1.64,19.1*t),(30.5,4.23,3.87),WHITE,1.18)
        roof.box((s*14.58,1,0),(3.43,3.21,40),WHITE,.79)
        m.add(roof,(9.2*s,32.44,0),(0,0,-50*s))
    m.box((0,44.6,0),(5.2,4,41),WHITE,1.29)
    m.box((-8.7,39,-7.3),(7.5,12.13,8.4),crust,.6)
    m.box((-8.7,44.7,-7.3),(9.3,3.1,10.18),WHITE,.92)
    m.box((-8.7,46.1,-7.3),(6.2,1,7.3),toast,.29)
    m.ball((-8.7,46.4,-7.3),(3.09,2.31,3.15),raspberry,8,5)


def build(m, index, ink):
    models = {16: cookbook, 17: mixer, 18: cake, 19: cottage}
    models[index](m, ink)
