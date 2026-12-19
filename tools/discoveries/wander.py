"""Travel collectibles. The front looks along +Z and the vertical axis is +Y."""
from math import cos, sin, tau, radians
from mesh import Model
from figures import _carve
from finish import stamp


INK, NAVY, STEEL, SILVER = 0x191728, 0x21365C, 0x536880, 0xC6D8E1
WHITE, CREAM, LEMON = 0xFFFDFC, 0xFFF0C0, 0xFFEA65
BRASS, GOLD, ORANGE = 0xA85E16, 0xFFB72F, 0xF96A1B
WOOD, LEATHER, OAK = 0x652E23, 0xA74D21, 0xD4823F
RED, ROSE = 0xEA233F, 0xFF6792
BLUE, SKY, ICE = 0x2459CD, 0x48C0EA, 0xA2EFFF
LEAF = 0x38AF45
BOTH = (-1, 1)


def disc(m, x, y, z, r, d, c, n=12):
    m.rod((x,y,z-d/2), (x,y,z+d/2), r, c, n)


def column(m, x, z, profile, colors, n=12):
    p = Model()
    p.lathe(profile, colors, n)
    m.add(p, (x,0,z))


def sections(m, levels, colors, n=16):
    """Loft horizontal ellipses through (x,y,z,half-width,half-depth)."""
    prev = None
    for j,(x,y,z,w,d) in enumerate(levels):
        ring = [(x+w*cos(tau*i/n),y,z-d*sin(tau*i/n)) for i in range(n)]
        if prev:
            m.bridge(prev,ring,colors[j-1])
        else:
            m.face(ring[::-1],colors[0])
        prev = ring
    m.face(ring,colors[-1])


def bolts(m, x, y, z, r, count, color, size=.68):
    for i in range(count):
        a = tau*(i+.5)/count
        disc(m,x+r*cos(a),y+r*sin(a),z,size,.64,color,6)


def compass(m, ink):
    brass, rim, deep = 0x9C542D, 0xFFC557, 0x2E1D31
    # Turn the stepped brass case onto its edge; the glass is recessed.
    case=Model()
    case.lathe([(-5.2,16),(-4.8,18.6),(-3.2,20),(1.5,20.3),(2.6,20.1),
                (3.4,19.25),(3.74,17.43),(3,16.62),(2.08,16.39)],
               [WOOD,brass,0x79463A,GOLD,rim,LEMON,brass,deep],32)
    m.add(case,rot=(90,0,0))
    disc(m,0,0,2.11,16.42,.28,0x123471,32)
    disc(m,0,0,2.3,14.52,.28,0x0E4AB4,32)
    # Faceted wind rose. Each point is folded over a raised central rib.
    for j in range(8):
        a = tau*j/8
        def at(x,y,z):
            return x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z
        tip = at(0,13 if j%2 else 15,2.64)
        for s in BOTH:
            m.face([at(0,0,3.06),at(2.46*s,4,2.57),tip][::s], WHITE if s>0 else 0x8FAEE7)
        m.box(at(0,18.31,3.75),(.85,1.91,.55),WHITE,rot=(0,0,j*45))
    for s in BOTH:
        tip=(9.93*s,10.19*s,3.53)
        m.rod((0,0,3.88),tip,2.87,RED if s>0 else 0xB31328,4,.22)
    disc(m,0,0,4.95,2.85,2.33,WOOD)
    disc(m,0,0,6.22,1.7,.86,rim,8)
    # Loop, winding knob and engine-turned back plate.
    m.rod((12.4,14.28,0),(15.03,18.17,0),2.73,brass,10)
    m.ring((17,20.31,0),6.52,4.82,2.58,rim,16)
    m.ball((15.31,17.5,0),(3.4,3.12,3.31),rim,9,5)
    disc(m,0,0,-5.36,15.67,.92,brass,24)
    m.ring((0,0,-5.81),13.5,12.5,.67,rim,24)
    for j in range(4):
        m.box((0,0,-5.87+j*.06),(1.6,19,.58),GOLD,.17,(0,0,j*45))
    bolts(m,0,0,-5.83,14.6,8,WOOD)


def suitcase(m, ink):
    brown, edging, strap, buckle = 0x9F6248, 0x37142B, 0x532D3E, 0xEDBD69
    # Two independently rounded halves, brass latches and reinforced corners.
    m.box((0,0,0),(39.7,31.43,3),edging,1.2)
    for s in BOTH:
        m.box((0,0,5*s),(39,31,8.8),brown,1.41)
        for t in BOTH:
            x=9.15*t
            m.box((x,0,s*9.43),(3.15,31.4,1.35),strap,.38)
            for u in BOTH:
                m.box((17.1*t,13.1*u,s*7.6),(5.16,5.34,4.5),edging,.72)
                disc(m,16.12*t,12.5*u,s*9.9,.62,.52,buckle,7)
        for y in (-15.4,15.4):
            m.box((9.15*s,y,0),(3.12,1.22,19.83),strap,.32)
        m.box((9.15*s,6.42,10.18),(4.7,5,1.69),buckle,.4)
        m.box((9.15*s,6.54,11.05),(2.1,2.61,.37),edging,.12)
        m.box((9.15*s,6.08,11.29),(.86,2.17,.47),GOLD)
        m.box((9.15*s,16.33,0),(4.7,1.48,5.74),buckle,.32)
        m.box((5.13*s,16.21,0),(2.94,2.43,4.74),BRASS,.52)
        m.box((19.58*s,0,0),(1.37,30.1,2.22),edging,.37)
    _carve(m,[(-5,16,0,1.18),(-5,21.75,0,1.3),(-4,22.63,0,1.3),
              (4,22.63,0,1.3),(5,21.75,0,1.3),(5,16,0,1.18)],edging,8,streak=0x835569)
    # Five different travel labels, each painted from the original tile.
    for (x,y,w,h,crop) in [(-4,7.33,6.45,7.64,(24,23,30,30)), (3.9,9,4.25,5.2,(32,22,37,28)),
                            (-13.49,-1.41,4.5,6.62,(15,31,20,39)), (4.36,-5.41,5.42,8,(32,35,38,43)),
                            (-1.14,-10.2,6.3,6.2,(26,41,33,47))]:
        stamp(m,ink,(x,y,9.49),w,h,crop)
    m.box((0,4,-9.43),(12.5,7,1.43),strap,.48)
    m.box((0,4,-10.12),(10.21,4.69,.54),CREAM,.18)
    for y in (3.2,4.94):
        m.box((0,y,-10.44),(6.5,.51,.25),WOOD)


def balloon(m, ink):
    # Twelve sewn gores, each scalloped between the load tapes.
    pink, yellow = 0xF05B5B, 0xFFE971
    prev = None
    for y,r in [(14,4.7),(17,5.8),(23,11.3),(30,16.64),(36,18.61),
                (42,18.39),(48,15.98),(53,10.52),(56,4),(56.23,1.1)]:
        ring=[]
        for i in range(48):
            a = tau*(i-2)/48
            k = r*(.958 if i%4 == 0 else 1)
            ring.append((k*sin(a),y,k*cos(a)))
        if prev is None:
            m.face(ring[::-1],BRASS)
        else:
            for i in range(48):
                warm = (i//4)%2
                c = (pink,yellow)[warm] if y>=36 else (0xC4344B,0xEAAF43)[warm]
                if y<18:
                    c=CREAM
                j=(i+1)%48
                m.face([prev[i],prev[j],ring[j],ring[i]],c)
        prev=ring
    m.face(prev,LEMON)
    column(m,0,0,[(55.65,4.31),(56.71,3.3),(57.15,2.3)], [GOLD,CREAM])
    # A wicker basket with an open top. Four ropes terminate at its corners.
    m.box((0,1,0),(9.56,2,8.76),WOOD,.38)
    for s in BOTH:
        m.box((0,4.8,4.08*s),(10,6.4,1.34),LEATHER,.36)
        m.box((4.47*s,4.8,0),(1.31,6.21,7.83),0x955026,.34)
        for j in range(3):
            for t in BOTH:
                m.box((t*2.34,2.38+j*1.84,s*4.79), (4.27,1.02,.38), OAK if (t+j)%2 else 0xBD733C)
        m.box((0,8.1,s*4.08),(10.78,1.4,1.82),0xD98847,.37)
        m.box((4.55*s,8.1,0),(1.86,1.55,8.3),OAK,.41)
        for t in BOTH:
            m.rod((4.4*s,6.6,4*t),(3.51*s,15.35,3.23*t),.42,WOOD,6)
            m.ball((4.42*s,7,4.15*t),(.72,1.25,.84),GOLD,6,4)
    column(m,0,0,[(11.51,.91),(12,2),(13.6,2),(14.6,4.87)],[LEMON,STEEL,BRASS])


def locomotive(m, ink):
    green, pine, apple = 0x367506, 0x183802, 0x6CBB2B
    soot, scarlet = 0x171417, 0xED2313
    # Running board, three axles and connecting rods.
    m.box((1,13,0),(39,4.8,16.3),soot,.7)
    m.box((1,11.18,0),(40.12,1.31,17),0x7E8083,.34)
    for x,y,r in [(-9.5,5.3,5.32),(4.6,6.96,7.06),(16.21,4.32,4.38)]:
        m.rod((x,y,-9.3),(x,y,9.3),1.37,STEEL,8)
        for s in BOTH:
            disc(m,x,y,s*8.3,r,2.46,soot,16)
            m.ring((x,y,9.61*s),r*.9,r*.72,1.09,scarlet,16)
            for j in range(4):
                m.box((x,y,s*(9.49+.07*j)),(r*1.57,.84,.7),0xBC0B11,rot=(0,0,45*j))
            disc(m,x,y,10.27*s,r*.27,1.26,scarlet)
    for s in BOTH:
        m.rod((-9.5,5.3,s*11.02),(4.6,6.96,s*11.02),.73,GOLD,8)
        for x,y in [(-9.5,5.3),(4.6,6.96)]:
            disc(m,x,y,s*11.51,1.21,.84,LEMON,8)
    # Barrel with reinforcing rings, brass smoke-box door and a headlamp.
    m.rod((-15.2,21.85,0),(8.6,21.85,0),7.89,green,16)
    for x in (-13,-3.1,5.6):
        m.rod((x-.54,21.85,0),(x+.54,21.85,0),8.13,pine,16)
    m.rod((-16.88,21.85,0),(-14.65,21.85,0),7.27,GOLD,16)
    m.rod((-17.54,21.85,0),(-16.52,21.85,0),5.83,soot,16)
    m.rod((-19.77,21.85,0),(-17,21.85,0),3.2,BRASS,12)
    m.rod((-20.18,21.85,0),(-19.26,21.85,0),2.35,LEMON,12)
    column(m,-9.7,0,[(28,3.7),(30.1,3.26),(31.1,2.32),(37,2.35),(39,4.43),
                     (40.18,4.63),(40.67,3.18),(38.4,3.07)],[BRASS,GOLD,0xAC7714,BRASS,GOLD,LEMON,soot])
    column(m,.5,0,[(28.32,2.8),(30.64,2.46),(32.41,1.91),(33,0)], [BRASS,GOLD,LEMON])
    m.ball((-15.11,30.16,0),(1.79,1.96,1.8),scarlet,8,5)
    m.rod((-15,27,0),(-15,29.8,0),.99,soot,6)
    # Open cab, bench, rear coupler and a slatted cowcatcher at the bow.
    m.box((13.34,20,0),(15.45,10.7,17),green,1.13)
    m.box((13.3,25.5,0),(14.84,.99,17.48),apple,.22)
    m.box((16.7,26.33,0),(5,1.88,12),WOOD,.44)
    for s in BOTH:
        for x in (7.41,19.74):
            m.box((x,31.22,7.34*s),(2.62,11.45,2.28),green,.28)
        m.rod((20.58,18,5.28*s),(22.62,18,5.28*s),1.26,RED,8)
        m.rod((-24.35,3.2,9*s),(-17.5,13.52,7.6*s),.91,STEEL,7)
    m.box((13.47,37.39,0),(17.55,3.6,20),pine,1.25)
    m.box((13.55,38.82,0),(16.39,1.64,18.4),green,.57)
    m.box((-24.24,3.22,0),(2.4,1.52,20),STEEL,.4)
    for j in range(-3,4):
        m.rod((-24.63,3.53,j*2.74),(-17.75,13.12,j*2.27),.56,SILVER,6)
    m.box((22.46,12.47,0),(5.84,1.74,2.9),soot,.48)


def sailboat(m, ink):
    red, boat, teak = 0xB33859, 0x35486D, 0x996342
    # Round bilges and a planked deck with a raised gunwale and rudder.
    sections(m,[(0,0,0,16,3),(0,1,0,18,4),(0,4.3,0,20.34,7.15),
                (0,9.2,0,22.66,8.35),(0,10.2,0,23.63,8.92),(0,11.4,0,23.66,8.96),
                (0,11.68,0,22.9,8.5)], [NAVY,boat,teak,WOOD,OAK,teak],24)
    for i in range(-3,4):
        m.box((0,11.72,i*2),(43*(1-(i/4.3)**2)**.5,.22,1.76),0xCB9268)
    for s in BOTH:
        for x in (-9,0,9):
            disc(m,x,7.18,s*(7.91-.079*abs(x)),1.04,.63,BRASS,10)
            disc(m,x,7.18,s*(8.26-.079*abs(x)),.64,.46,NAVY,10)
    m.box((-20.3,4.75,0),(1.97,7.9,1.73),WOOD,.25,(0,0,14))
    m.rod((0,11,0),(0,55,0),1.92,WOOD,10,1.12)
    m.rod((0,14,0),(-19,14,0),.81,teak,8)
    m.rod((0,16.4,0),(19.45,16.4,0),.81,teak,8)
    # The panels are cut from curved cloth. Both faces and the seams
    # follow the bow between the mast and the taut outer stay.
    for s in BOTH:
        base=14.3 if s<0 else 16.62
        prev=None
        for t in (0,.12,.32,.56,.66,.76,.87,.96):
            w=(1-t)*18.75
            y=base+(48-base)*t
            row=[]
            for side in BOTH:
                for j in range(7):
                    u=(j if side*s==1 else 6-j)/6
                    row.append((s*(1.34+w*u),y,side*.35+4.8*sin(tau*.5*u)*(1-t)))
            if prev:
                # From above, front seam runs towards +X.
                stripe=(s<0 and t==.66) or (s>0 and t in (.12,.87))
                m.bridge(prev,row,red if stripe else 0xFFEDC8)
            else:
                m.face(row[::-1],0xE5C69B)
            prev=row
        m.face(prev,CREAM)
        m.rod((s*21.8,11,0),(0,51,0),.24,0x8F755A,6)
    m.rod((21.4,11,0),(21.4,21,0),.45,WOOD,7)
    for x,y,c in [(0,53,0x3B6093),(21.4,20,red)]:
        m.poly([(x,y),(x,y-5),(x+6,y-2.42)],-.46,.46,c)


def maproll(m, ink):
    paper, tan, brown = 0xD9A464, 0xBA8142, 0x723830
    # Ragged upper and lower edges cut into the rolled parchment.
    top=[(-17,20),(-9,18.3),(-3,18.5),(1,18.1),(1.7,16.5),(2.3,19),
         (5.1,19.56),(10,18.7),(14,20),(17,19.86)]
    bottom=[(-17,-20),(-13,-19.5),(-7,-20),(-5,-18.3),(-4.6,-19.42),
            (4,-20),(5,-19),(9,-19.6),(10,-16.18),(11,-18.81),(17,-18.52)]
    m.poly(bottom+top[::-1],-.67,.61,paper)
    stamp(m,ink,(0,.25,.73),32.1,31.9,(16,13,48,45))
    # Wind the ends into two spirals with a visible cut edge and hollow cores.
    for s in BOTH:
        prev=None
        for j in range(40):
            a=tau*j/20
            r=4.18-.076*j
            x=19.16*s-s*r*cos(a)
            z=r*sin(a)
            side=[(x,y,z) for y in (-20.4,20.4)]+[(x+.56*s*cos(a),y,z-.56*sin(a)) for y in (20.4,-20.4)]
            if s>0:
                side.reverse()
            if prev:
                m.bridge(prev,side,tan if j%6 in (0,1) else paper)
            else:
                m.face(side[::-1],brown)
            prev=side
        m.face(prev,brown)
        for t in BOTH:
            y=19.85*t
            column(m,19.16*s,0,[(y-2.25,4.1),(y-1.78,4.58),(y+1.75,4.58),
                                (y+2.25,4.1),(y+2.25,2.23),(y+1.2,2.14)],
                   [brown,0xA24E38,brown,OAK,WOOD],14)
        m.box((13.28*s,0,-.71),(.78,34,.26),tan)
    m.ring((0,0,-.75),7.39,6.85,.4,0xAB6D38,20)
    for j in range(4):
        m.box((0,0,-.93-j*.08),(1.36,13-(j%2)*5,.34),0xA26A37,rot=(0,0,45*j))


def chest(m, ink):
    # Wooden coffer, with a scooped barrel lid resting on two rear hinges.
    oak, dark, trim = 0xA05E34, 0x4D241D, 0xE89D45
    m.box((0,1,0),(43,3,27),dark,.8)
    m.box((0,11,0),(41.85,17,25.87),dark,.87)
    for s in BOTH:
        for j in range(3):
            m.box((0,4.78+5.3*j,s*13),(42.59,4.89,1.32),oak,.34)
            m.box((s*21.02,4.7+5.3*j,0),(1.46,4.87,24.8),0x864526,.32)
        m.box((s*17.45,10.12,0),(4.2,20.89,28.35),trim,.59)
        for y in (2.7,18.8):
            for t in BOTH:
                disc(m,s*17.45,y,14.24*t,.82,.75,CREAM,7)
        m.rod((s*19,20,-13.13),(s*14.73,20,-13.13),1.83,BRASS,10)
    # A curved inner surface under individual staves and raised brass hoops.
    for i in range(10):
        a=tau*(i+.5)/20
        y,z=19.8+24*(1-cos(a))*.5,-12.5-10.3*sin(a)
        tangent=i*18+9-90
        m.box((0,y,z),(42.7,3.91,2.53),oak if i%2 else 0x8A4523,.31,(tangent,0,0))
        for s in BOTH:
            m.box((s*17.48,y,z),(4.21,4.09,3.63),trim,.32,(tangent,0,0))
    for s in BOTH:
        side=Model()
        side.poly([(10.5*sin(i*tau/24),31.77-12.01*cos(i*tau/24)) for i in range(13)],-1,1,dark)
        m.add(side,(20.88*s,0,-12.51),(0,90,0))
    m.box((0,43.8,-12.8),(44,2.3,3),trim,.45)
    m.box((0,44.68,-11.75),(7.6,4.31,2.8),BRASS,.5)
    m.box((0,46,-10.14),(4.08,2.47,1.45),LEAF,.56)
    for j in range(24):
        a=j*2.4
        r=16.6*(j/24)**.55
        x,y,z=r*cos(a),24-.24*r+.51*sin(j),.58*r*sin(a)
        m.ball((x,y,z),(3.91,2.6,3.4),GOLD if j%3 else 0xFFDE37,7,4)
        m.rod((x,y+1.4,z),(x+.23,y+2.93,z+.77),2.31,GOLD if j%2 else LEMON,9)
    for x,z,c in [(-10,4,0x17C36C),(7,-3,0x23C7B6)]:
        column(m,x,z,[(22,2.86),(25,3.2),(27.05,1.37)], [c,0x6BFFB8],6)
    m.box((0,14.2,14),(8.6,10.4,2.5),dark,1.08)
    m.box((0,14.46,15.23),(7.2,9.03,1.88),BRASS,.77)
    m.ball((0,14.53,16),(3.02,4.11,2.35),0x079948,8,5)
    m.ball((-.73,15.79,17.91),(1.28,1.79,.87),0x8BFFAF,6,4)


def anchor(m, ink):
    iron, edge = 0x393D66,0x798CC2
    a=Model()
    a.ring((0,21,0),5.89,3.15,4.31,iron,18)
    a.ring((0,21,2.16),5.18,4.38,.36,edge,18)
    a.rod((0,-20,0),(0,16,0),3.54,iron,8,2.24)
    a.rod((-12,12.34,0),(12,12.34,0),1.73,0xCB8C48,8)
    for s in BOTH:
        a.ball((s*11.77,12.34,0),(2.45,2.45,2.4),iron,8,4)
        a.box((s*8.27,12.34,0),(1.82,5.76,5.07),GOLD,.56)
        _carve(a,[(0,-20.4,0,3.31),(6.93*s,-19.44,0,3.16),(12.7*s,-16.62,0,2.46),
                  (16.69*s,-11.87,0,2.03),(18.44*s,-5.84,0,1.4)],iron,8,streak=edge)
        a.poly([(12*s,-8),(19.73*s,-2.23),(22.3*s,-13.2),(17*s,-11.7)],-2.62,2.62,iron)
        a.poly([(12*s,-8),(19.73*s,-2.23),(17*s,-11.7)],2.54,2.73,0x6374A0)
    a.rod((0,-20,0),(0,-25,0),3.7,iron,7,0)
    # Hemp line winds from the starboard end around the shank.
    line=[(7,12.94,1.68,1.1),(7.3,9,2.67,1.03),(1,6,3.93,.95)]
    for i in range(1,19):
        t=i*.485
        line.append((-4.15*sin(t),6-.64*i,4.14*cos(t),.95))
    _carve(a,line,0xC59555,6,ref=(0,1,0),streak=CREAM)
    m.add(a,rot=(0,0,15))


def sextant(m, ink):
    bronze=0xBC8121
    # An open arc with an engraved degree scale. The index arm passes
    # over the scale and carries a fine adjustment drum at its lower end.
    def at(deg,r,z):
        a=radians(deg)
        return r*sin(a),14-r*cos(a),z
    for i in range(-12,13):
        angle=i*4
        m.box(at(angle,32,0),(2.52,4.46,2.35),bronze,.23,(0,0,angle))
        m.box(at(angle,32.3,1.19),(2.46,2.62,.48),GOLD,rot=(0,0,angle))
        m.box(at(angle,32.54,1.5),(.57,2.28 if i%3==0 else 1.23,.24),WOOD,rot=(0,0,angle))
    for s in BOTH:
        m.rod((0,14,0),at(39*s,32,0),1.81,GOLD,8)
        m.rod(at(39*s,16,0),at(12*s,31.4,0),1.22,bronze,8)
        m.rod((s*4,8,-1.2),(s*4,-11,-1.2),1.08,BRASS,8)
    m.box((0,-1,-5),(5.28,21,6.84),INK,1.24)
    for y in (-9,8):
        m.box((0,y,-2),(8.6,2.11,7.64),bronze,.37)
    m.rod((0,14,2.34),at(-23,35.5,2.34),1.04,GOLD,8)
    disc(m,0,14,1.12,4.09,4.57,BRASS,12)
    disc(m,0,14,3.63,2.83,1.76,LEMON)
    disc(m,*at(-23,34,2.77),3.46,4.2,GOLD,14)
    disc(m,*at(-23,34,5.1),1.79,.84,BRASS)
    # Offset sighting telescope, dark eyecup and blue-coated objective.
    scope=Model()
    scope.rod((-8,0,0),(6.1,0,0),2.18,INK,12)
    for x,r,c in [(-8,2.82,SILVER),(-4,2.41,BRASS),(4,2.4,GOLD),(7,3.36,STEEL),(9.26,3.89,INK)]:
        scope.rod((x-1.31,0,0),(x+1.29,0,0),r,c,10)
    scope.rod((10.12,0,0),(10.94,0,0),2.85,ICE,10)
    m.rod((6,6,0),(12,12,-.67),1.26,GOLD,8)
    m.add(scope,(14,13,-1.3),(0,-11,28))
    m.box((-11.14,4,0),(8.2,1.82,8.1),GOLD,.38)
    m.box((-12.86,7.4,-.43),(2.71,7.33,6.14),INK,.56,(0,0,17))


def divingbell(m, ink):
    copper, shade, rim = 0xD38324,0x76301E,0xF3CD4D
    # Flared breastplate, seal and spun copper dome.
    sections(m,[(0,0,0,20,13),(0,1.85,0,20.5,13.3),(0,4.72,0,19.86,13),
                (0,10,0,13.8,11),(0,12,0,13.5,10.72)],
             [shade,rim,copper,shade],20)
    m.lathe([(9.5,12),(11.1,14.62),(12.66,14.7),(14.36,12.46),(15.12,14.47),
             (16.54,15.5),(21,17.36),(29,18.22),(36,17.84),(42,15.53),
             (47,10.83),(48.84,6.26),(49.71,6.6),(51.33,5.57),(52.54,3.72),(53.32,0)],
            [BRASS,rim,shade,BRASS,shade,BRASS,copper,0xEFA738,copper,GOLD,BRASS,shade,rim,copper,GOLD],20)
    for deg in (0,-83,83):
        p=Model()
        r=10.35 if deg==0 else 7.68
        disc(p,0,0,0,r+1.7,6.46,shade,18)
        disc(p,0,0,3.23,r+1.03,1.58,rim,18)
        disc(p,0,0,4,r-.6,1.51,0x46374A,18)
        p.ball((0,0,4.24),(r-1.82,r-1.82,2.3),0x89D8E6 if deg==0 else 0x36607D,16,7)
        p.ball((-2,2,6.17),(1.57,1.75,.86),WHITE,7,4)
        bolts(p,0,0,4.13,r+.14,10,BRASS,.49)
        m.add(p,(15.01*sin(radians(deg)),30.36,15.01*cos(radians(deg))),(0,deg,0))
    for s in BOTH:
        m.ball((12.74*s,30,12.65),(2.36,3.21,3.16),GOLD,8,5)
        m.ball((10.62*s,5.61,9.25),(2.84,2.79,1.84),rim,8,4)
    disc(m,0,29,-17.8,7.35,3.85,shade,16)
    disc(m,0,29,-20.27,5.4,2.6,GOLD)
    disc(m,0,29,-21.74,3.74,1.58,INK)
    for y in (-2,0,2):
        m.box((0,29+y,-22.52),(7.07,.69,.85),BRASS)


def fuselage(m, frames, colors, n=14):
    p = Model()
    sections(p,[(-y,x,0,h,d) for x,y,h,d in frames], colors, n)
    m.add(p,rot=(0,0,-90))


def wheel(m, x, y, z, r, w, hub=SILVER, tread=False):
    tire, sidewall = 0x211A2B, 0x352E40
    p=Model()
    p.lathe([(-w*.51,r*.54),(-w*.5,r*.79),(-w*.39,r*.97),(w*.36,r*.97),
             (w*.5,r*.8),(w*.51,r*.54)], [sidewall,tire,tire,sidewall,tire],16)
    m.add(p,(x,y,z),(90,0,0))
    s=1 if z>0 else -1
    disc(m,x,y,z+s*w*.47,r*.54,w*.2,hub)
    disc(m,x,y,z+s*w*.57,r*.28,w*.15,STEEL,8)
    if tread:
        for j in range(14):
            a=tau*j/14
            m.box((x+r*.95*cos(a),y+r*.95*sin(a),z),
                  (r*.18,r*.29,w*.89),0x393243,rot=(0,0,j*360/14))


def kayak(m, ink):
    p=Model()
    sun, hull, rim=0xFFBC0F,0xD06C03,0x915504
    # Chine, curled tips, deck and open coaming.
    stations=[(-27,3,.53,.48),(-24,1,2.14,2.8),(-17,.2,3.18,5.17),
              (-9,0,3.5,6.8),(1,0,3.7,7.33),(10,0,3.51,6.79),
              (18,.15,3.1,4.9),(24,1,2.12,2.34),(27,2.8,.52,.37)]
    fuselage(p,stations,[rim,hull,hull,hull,hull,hull,hull,rim],12)
    fuselage(p,[(x,y+h*.56,h*.66,d*.926) for x,y,h,d in stations],
             [GOLD,sun,0xF99D00,sun,sun,0xF99D00,sun,GOLD],12)
    sections(p,[(0,3,0,10,4.91),(0,5.02,0,10.33,4.96),(0,5.47,0,10,4.89),
                (0,5.53,0,9.08,4.17),(0,4.66,0,8.9,4.03)],
             [rim,0x252023,INK,0x121724,0x20252C],20)
    p.box((-3.57,4.97,0),(7,.97,5.89),0x37373B,.44)
    p.box((-6.42,5.65,0),(1.23,3.13,5.48),0x514D4A,.43,rot=(0,0,16))
    for s in BOTH:
        for x,h,d in [(12,3.44,6.23),(17,3.23,5.16)]:
            _carve(p,[(s*x,.2,-d,.35),(s*x,2,-d*.9,.4),(s*x,h,-d*.66,.39),
                      (s*x,h*1.28,0,.42),(s*x,h,d*.66,.39),(s*x,2,d*.9,.4),
                      (s*x,.2,d,.35)],rim,6,(1,0,0))
        p.box((s*23,3.72,0),(1.07,.75,3.35),WOOD,.24)
    m.add(p,rot=(42,-5,35))


def zeppelin(m, ink):
    gray,shade,tip=0xB4BBC8,0x676775,0x9E1B16
    fuselage(m,[(-25,0,.86,.85),(-21,0,2.35,2.4),(-14,0,5.4,5.31),(-6,0,7.7,7.61),
                (4,0,8.64,8.62),(13,0,8.23,8.11),(18,0,6.76,6.59),
                (20,0,5.91,5.83),(23,0,3.56,3.48),(24.1,0,1.28,1.23)],
             [tip,shade,gray,0xD4D7DB,gray,0xCFD3DA,gray,tip,RED],18)
    for i in range(4):
        p=Model()
        p.poly([(-22,1.7),(-24.7,7.5),(-20,7.4),(-14,3.47),(-13,1)],-.61,.61,tip)
        p.box((-22.48,7.3,0),(4.8,.57,1.38),RED,.15)
        m.add(p,rot=(i*90,0,0))
    for s in BOTH:
        for x,z in [(2,8.34),(6,8.44),(10,8.22),(14,7.68)]:
            disc(m,x,.34,z*s,1.55,1.12,INK,10)
            disc(m,x,.34,(z+.55)*s,1.06,.35,0x647988,10)
            disc(m,x-.35,.68,(z+.72)*s,.46,.19,ICE,6)
        for x in (-8,-1):
            m.rod((x,-5.71,s*2),(x,-10,s*1.83),.39,NAVY,6)
        m.box((3.4,4.1,s*7.48),(11,.53,.32),0xEBEEF4,.11)
    m.box((-4,-9.45,0),(11,1.3,6.5),shade,.43)
    m.box((-4,-11.5,0),(9.5,4.48,5.78),WHITE,1.18)
    m.box((-4,-13.55,0),(8.36,1.43,4.1),tip,.53)
    for s in BOTH:
        for i in [-7,-4,-1]:
            m.box((i,-11.25,s*2.81),(2.21,2.13,.57),NAVY,.23)
            m.box((i-.25,-10.98,s*3.08),(1.43,1.26,.29),SKY,.1)


def biplane(m, ink):
    p=Model()
    scarlet, ruby, yellow=0xEB362D,0x9F1324,0xFFD048
    fuselage(p,[(-21,1,.87,.91),(-16,1,1.78,1.71),(-4,.46,3.42,3.06),
                (4,0,4.53,4.36),(11,0,4.54,4.46),(13,0,3.66,3.49)],
             [ruby,scarlet,0xF63E35,scarlet,ruby])
    p.poly([(-20,1),(-20,7),(-18,9),(-15.48,8.9),(-12,1)],-.82,.82,scarlet)
    p.box((-17,1,0),(6.36,1.26,15),scarlet,.61)
    p.box((-18,6.97,0),(3.81,.96,1.75),CREAM,.19)
    p.ball((-2.71,3.47,0),(4.14,1.16,2.66),INK)
    p.ball((-4.7,3.9,0),(1.6,1.7,2.2),LEATHER)
    p.ball((.7,4.15,0),(1.23,1.88,2.45),SKY)
    for y,x,w in [(-2.4,4,37),(8.3,5,42)]:
        p.box((x,y,0),(10.1,1.62,w),yellow,.77)
        for s in BOTH:
            for z in [9,14]:
                p.box((x,y+.14,s*z),(9.47,1.54,.76),GOLD,.22)
            p.box((x,y+.07,s*(w/2-1.52)),(9.84,1.64,1.6),LEMON,.44)
    for s in BOTH:
        for z in [6,16]:
            for x in [1,7]:
                p.rod((x,-2.2,s*z),(x+1,8,s*z),.49,INK,7)
        p.rod((1,-2.63,s*16),(8,7.91,s*16),.19,STEEL,5)
        for x in [-1,9]:
            p.rod((x,-1,s*1.95),(5,-8.6,s*5),.63,INK,7)
        wheel(p,5,-8.73,s*5.27,3.17,2.62,GOLD)
    disc(p,5,-8.74,0,.75,11.5,STEEL,8)
    p.rod((11,0,0),(13.8,0,0),4.84,GOLD,14,4.46)
    p.rod((13.8,0,0),(15,0,0),3.76,INK,14)
    p.box((15.55,0,0),(1.36,18.44,2.28),0x453841,.63,rot=(24,0,0))
    for s in BOTH:
        p.box((15.58,7.57*s,3.37*s),(1.44,1.3,2.32),LEMON,.3,rot=(24,0,0))
    p.ball((16.11,0,0),(2.34,1.97,1.91),SILVER)
    m.add(p,rot=(12,-24,-11))


def chopper(m, ink):
    sun=0xFFD112
    fuselage(m,[(-17,-1,1.75,2.26),(-15,0,5.41,5.76),(-9,1,8.41,8.74),
                (-2,1,8.98,8.92),(6,1,7.13,6.36),(11,1.8,3.56,3.9),
                (19,3,1.62,1.65),(24,4,1.34,1.29)], [GOLD,sun,sun,sun,GOLD,sun,sun])
    m.ball((-9.67,3.56,0),(7.2,6.34,8.48),0x124F67,14,8)
    m.ball((-10.2,3.64,0),(7.27,6.15,8.36),0x42B8D8,14,8)
    m.rod((-17.27,1.11,0),(-11,9.95,0),.55,INK,7)
    for s in BOTH:
        m.box((-10.7,5.4,s*7.83),(2.4,2.3,.74),ICE,.36,rot=(0,0,-19))
        m.box((-1.47,2.3,s*8.28),(5.99,6.18,1.99),NAVY,.82)
        m.box((-1.68,2.59,s*9.17),(4.64,4.59,.68),SKY,.31)
        m.box((-2.41,3.47,s*9.46),(1.35,1.98,.36),ICE,.13)
        disc(m,-7.6,-2.23,s*8.08,1.64,.9,RED)
        for x in (-11,2):
            m.rod((x,-3.72,s*3.9),(x+2,-12,s*7),.69,STEEL,7)
        _carve(m,[(-18,-9.4,s*7,.64),(-16,-11.55,s*7,.77),(-14,-12,s*7,.8),
                  (8.66,-12,s*7,.78),(10,-11.78,s*7,.72)],INK,7)
    m.poly([(18,3),(22,10),(25,10),(24,-1),(22,-1)],-1.07,1.07,sun)
    disc(m,22.6,4.88,1.44,1.21,2.9,STEEL)
    for a in [45,-45]:
        m.box((22.6,4.88,2.93+a*.004),(1.12,10,.7),INK,.24,rot=(0,0,a))
    disc(m,22.6,4.88,3.52,.96,.76,RED)
    m.box((-1,9.61,0),(12.4,3.46,7.5),RED,1.63)
    column(m,-1,0,[(11,1.95),(12,1.93),(12.55,1.14),(15.1,1.14),(15.48,2)],
           [INK,STEEL,INK,STEEL])
    m.box((-1,15.61,0),(50,1.18,2.12),0x302F32,.5,rot=(0,28,0))
    m.ball((-1,16.27,0),(1.56,.96,1.25),RED)


def rover(m, ink):
    sand, ivory, gray=0xE8C8A1,0xFDEFD6,0x8F8B9A
    p=Model()
    p.box((0,8,0),(28,5.6,14.32),STEEL,1.37)
    p.box((0,15,0),(33,11.92,18),sand,1.68)
    p.box((0,21.1,0),(31.9,1.88,17.5),ivory,.8)
    for x in [-11,11]:
        disc(p,x,6.9,0,1.76,32,INK)
        for s in BOTH:
            wheel(p,x,6.87,13.81*s,6.67,7.37,gray,True)
            p.rod((x,6.89,s*10.1),(0,11.98,s*8),1.16,gray,8)
    for s in BOTH:
        for x in [-10.88,-7.9,-4.92]:
            p.box((x,15.88,s*9),(.98,4.54,.43),0x8A6C58,.12)
        p.box((16.51,13.52,s*5.56),(1.03,2.35,3.17),ivory,.45)
        p.box((-16.56,15,s*5.8),(.84,3,2.97),RED,.27)
    p.box((16.51,11.12,0),(3.84,1.65,7.65),gray,.66)
    p.box((-7,25.38,0),(4.2,11.34,4.05),gray,.48)
    p.box((-6.8,34,0),(11.94,9.1,15.1),sand,2.24)
    p.box((-1.57,34,0),(2.84,8.18,14.78),ivory,1.24)
    p.box((-.52,34,0),(1.72,6.83,13.74),0x191422,.83)
    for s in BOTH:
        p.rod((0,34,3.35*s),(1.11,34,3.35*s),2.17,NAVY,10)
        p.rod((1.04,34,3.35*s),(1.45,34,3.35*s),1.41,ICE,10)
        p.rod((1.4,34.64,3.61*s),(1.63,34.64,3.61*s),.77,WHITE,7)
        disc(p,-8,34,7.47*s,2.5,.92,gray)
    column(p,10,-3,[(21,2),(23,2),(24.22,.83),(30,.83)], [gray,STEEL,INK])
    dish=Model()
    dish.lathe([(0,1.02),(1.3,3.45),(2.45,4.84),(2.86,4.72),(.98,1)], [STEEL,gray,SILVER,ivory])
    dish.rod((0,0,0),(0,3.65,0),.48,STEEL)
    dish.ball((0,3.68,0),(.91,.89,.91),RED,8,4)
    p.add(dish,(10,29.67,-3),(19,0,-24))
    p.box((2,22.16,2),(8.53,1.07,9.53),gray,.49)
    for j in [-1,0,1]:
        p.box((2+2.56*j,22.73,2),(2.12,.28,8.22),NAVY)
    m.add(p,rot=(0,-38,0))


def tent(m, ink):
    pumpkin, fire, peak, edge = 0xF7751D,0xE85919,0xFFA83A,0x331331
    p=Model()
    p.box((0,.75,0),(31.3,1.5,30.25),edge,.57)
    # Sag the canvas between the two poles. Dark inner cloth is visible through the door.
    for s in BOTH:
        ribs=[]
        for z,b in [(-15.27,0),(-8,1.46),(1,2.28),(8,1.48),(15.27,0)]:
            rib=[(s*(x-b*.41),y-b*drop,z) for x,y,drop in
                 [(0,25,1),(4.3,18,.86),(10.06,8.9,.71),(16.71,1.64,.47),
                  (16.01,.97,.45),(9.48,8.32,.72),(3.81,17.5,.86),(0,24.11,1)]]
            ribs.append(rib[::s])
        for a,b in zip(ribs,ribs[1:]):
            for k in range(len(a)):
                c=[edge,peak,pumpkin,fire,edge,WOOD,WOOD,WOOD][k if s==1 else (-k)%8]
                p.face([a[k-1],b[k-1],b[k],a[k]],c)
        p.face(ribs[0],edge)
        p.face(ribs[-1][::-1],edge)
        p.poly([(s*15.48,1),(s*10.23,8),(0,24),(s*4.16,8),(s*10.3,1)],14.21,14.93,pumpkin)
        _carve(p,[(0,23.3,15,.7),(s*4.75,8,15,1.39),(s*9.42,1.14,15,1.04)],peak,7)
        p.box((s*5.1,7.72,15.02),(3.21,1.15,3),LEATHER,.37,rot=(0,0,19*s))
        for t in BOTH:
            p.rod((0,25,14.94*t),(20*s,1,18.2*t),.28,edge,5)
            p.rod((20.5*s,0,18.2*t),(19.25*s,3.3,18.2*t),.57,STEEL,6)
    p.poly([(-15.8,1),(0,24.72),(15.8,1)],-15,-14.27,fire)
    p.poly([(-12,1),(0,21),(12,1)],6,6.53,0x381A31)
    p.box((0,2,6.3),(13,1.75,13.7),0x6C3446,.78)
    p.rod((0,1,-14.5),(0,26,-14.5),.56,INK,6)
    _carve(p,[(0,25-b,z,.61) for z,b in [(-15.51,0),(-8,1.46),(1,2.28),(8,1.48),(15.51,0)]],
           edge,6,(1,0,0))
    p.ball((0,25.06,15.23),(1.01,1.05,1.09),edge,8,4)
    # Rolled sleeping mat with webbing and a spiral end.
    disc(p,18,4,0,4.21,22.56,0x4188D4,14)
    for s in BOTH:
        disc(p,18,4,s*7.79,4.38,1.26,NAVY,14)
        disc(p,18,4,s*11.24,3.41,.38,BLUE,14)
        disc(p,18,4,s*11.43,2.07,.36,0x5197DD,12)
        disc(p,18,4,s*11.56,1.01,.45,NAVY,8)
    m.add(p,rot=(7,-26,0))


def backpack(m, ink):
    fern, olive, deep, russet, trim=0x78AC3C,0x396143,0x283C38,0x6F3737,0xB27169
    m.box((0,17.36,0),(27.51,34.31,15.95),olive,3.83)
    m.box((0,18.25,5.55),(25.5,31.28,9.92),fern,3.07)
    m.box((0,30.52,5.22),(26.49,8.26,11.63),fern,3.08)
    m.box((0,27.21,8.55),(23.43,1.22,4.8),0xA0CB53,.56)
    m.box((0,8.58,9.52),(21.4,13,7.48),0xBD4269,1.96)
    m.box((0,11.93,11.29),(21.87,6,5.38),0xF05D87,1.14)
    m.box((0,8.98,13.4),(19.9,1.06,1.69),0x8E2751,.44)
    m.box((0,4.52,13.11),(16.3,2.15,.68),ROSE,.32)
    # Side pouches, quick-release buckles and padded shoulder straps.
    for s in BOTH:
        m.box((s*13.33,10.96,-.31),(6.65,18.43,11.51),olive,1.87)
        m.box((s*13.42,18.67,-.32),(6.96,4.22,11.92),russet,1.06)
        m.box((s*16.71,18.54,-.32),(.68,2.06,10.85),trim,.32)
        m.box((7*s,21.14,11.21),(3.17,21.43,1.68),trim,.71)
        m.box((7*s,10,14.07),(3.04,10.33,1.6),russet,.49)
        m.box((7*s,11.04,15.02),(4.93,3.7,1.11),0xF8CF9F,.5)
        m.box((7*s,11.04,15.52),(2.97,1.82,.64),russet,.22)
        _carve(m,[(7*s,3,-5.21,1.45),(7.61*s,10,-10.14,1.66),
                  (7.5*s,22,-14.46,2.29),(6*s,29,-13.43,2.28),(6*s,33,-6.61,2.14)],
               russet,8,(1,0,0),trim)
    m.rod((-19.81,40,0),(19.81,40,0),6.93,0xF9D940,16)
    for s in BOTH:
        m.rod((s*5.26,40,0),(s*8.54,40,0),7.21,russet,16)
        m.box((s*6.9,34.86,7.98),(3.19,4.94,10.02),russet,.6,rot=(29,0,0))
        for j,(r,c) in enumerate([(5.44,ORANGE),(4.37,0xFFDB66),(3.27,BRASS),(1.75,OAK)]):
            x=19.76+j*.29
            m.rod((s*x,40,0),(s*(x+.43),40,0),r,c,13)
    _carve(m,[(-7,46,0,.97),(-5,48.59,0,1.03),(5,48.59,0,1.03),(7,46,0,.97)],russet)


def lantern(m, ink):
    enamel, crimson, plum, pink=0xEB1044,0xB7113E,0x63041E,0xFF3053
    m.lathe([(0,10.36),(.76,11.33),(2.2,11.15),(2.92,9.36),(8,9),
             (9.2,8.13),(9.77,5.21),(10.46,4.31),(12,4.06)],
            [plum,enamel,pink,crimson,enamel,plum,INK,STEEL],16)
    m.lathe([(11.9,6),(13.12,8.27),(14.48,8.73),(18.09,9.04),(23.12,8.54),
             (27,6.85),(30,5.66)], [0xEA8E05,LEMON,0xF9D30A,0xFFFF14,0xFBF711,LEMON],16)
    m.lathe([(29.15,6.07),(29.89,7),(31.79,6.42),(33,5.31),(34.51,7.63),
             (35.56,8.47),(36.53,7.79),(38.22,5.36),(41,4.81),
             (41.49,5.66),(42.66,5.44),(43,3.82)], [plum,pink,crimson,plum,enamel,
             pink,crimson,plum,enamel,crimson,pink],16)
    for s in BOTH:
        _carve(m,[(s*7.2,8,0,1.48),(s*11.46,10.51,0,1.48),(s*12.21,13,0,1.21),
                  (s*9.94,35.8,0,1.26),(s*8.42,37.41,0,1.27),(s*5.3,37.41,0,1.11)],
               crimson,8,streak=pink)
        disc(m,s*10.54,32,0,1.37,3.31,STEEL,8)
        disc(m,s*10.54,32,1.68,.84,.65,WHITE,8)
        for t in BOTH:
            _carve(m,[(s*11.74,24,t, .38),(s*6.68,18,t*6.7,.38),
                      (0,12.96,t*8.41,.38),(-s*5.2,11,t*6.68,.38)],0x6B420C,6,(0,1,0))
    _carve(m,[(-10.62,32,-1,.51),(-12.62,42,-1,.59),(-10,48,-1,.61),
              (-5.61,51.19,-1,.59),(5.61,51.19,-1,.59),(10,48,-1,.61),
              (12.62,42,-1,.59),(10.62,32,-1,.51)],0x443942,7)
    m.box((0,51.15,-1),(11.92,1.79,1.87),crimson,.8)
    m.box((-3.07,23.44,7.89),(1.69,4.39,.45),WHITE,.18,rot=(-17,-15,-10))
    m.box((-1.22,25.69,7.36),(1.39,1.29,.58),WHITE,.22)


def cabin(m, ink):
    ice,snow,blue,bark=0xB3DAF9,0xEEF6FC,0x6790C5,0x582A2A
    m.box((0,0,0),(43,4,45),blue,1.21)
    m.box((0,1.63,0),(42.78,2.9,44.73),snow,1.23)
    m.box((0,11.5,0),(28,18,32),bark)
    for j in range(6):
        y=4.46+j*3
        wood=0x72372D if j%2 else 0x894336
        for s in BOTH:
            m.rod((-16.31,y,s*14.94),(16.31,y,s*14.94),1.65,wood,8)
            disc(m,s*12.93,y+.76,0,1.67,35.3,bark,8)
            disc(m,s*12.93,y+.76,s*17.67,1.33,.27,0xBE8060,8)
            m.rod((16.28*s,y,s*14.94),(16.49*s,y,s*14.94),1.32,OAK,8)
    for s in BOTH:
        m.poly([(-14.1,20),(0,34.66),(14.1,20)],s*15-1.3,s*15+1.3,bark)
        for j in range(4):
            w=12.21-2.72*j
            m.rod((-w,22.1+j*2.81,s*15.52),(w,22.1+j*2.81,s*15.52),1.35,WOOD,8)
        # Eaves, fascia and a rounded snow drift along the ridge.
        for dx,y,h,c in [(8.42,26.28,3.32,NAVY),(8.98,27.79,3.33,blue),
                         (9.06,29.31,3.65,ice),(8.06,31.16,2.65,snow)]:
            m.box((s*dx,y,0),(26.3,h,39.96-h*.21),c,h*.43,rot=(0,0,-45*s))
        m.box((s*14.37,12.01,0),(2.09,11.16,14.13),bark,.52)
        m.box((s*15.51,12.21,0),(.41,8.71,11.21),0xFFC15A,.19)
        m.box((s*15.82,12.1,0),(.57,1.16,11.86),WOOD)
        m.box((s*15.84,12.11,0),(.58,9.12,1.41),WOOD)
        m.box((s*15.46,17.35,0),(2.16,1.31,15),snow,.41)
    disc(m,0,37.81,0,2.28,39.35,snow,10)
    m.box((-6.7,35.34,-7.42),(6.43,14.33,6.33),bark,.43)
    for y in (35.65,38.32,41.56):
        m.box((-6.7,y,-7.42),(6.68,1.86,6.46),0x914B37,.23)
    m.box((-6.7,42.94,-7.42),(7.44,1.57,7.3),WOOD,.53)
    m.box((-6.7,43.69,-7.42),(4.88,.22,4.85),INK)
    m.box((0,10.51,16.51),(11.8,15.77,1.52),0x372022,.53)
    m.box((0,10.21,17.36),(9.31,14.17,.96),0x894336,.24)
    for x in (-1.78,1.78):
        m.box((x,13.4,17.95),(2.74,4.67,.42),LEMON,.2)
    disc(m,3.39,8.55,18.47,.67,1.56,GOLD,8)
    m.box((0,3.7,19.52),(11.61,1.68,5.15),LEATHER,.42)
    m.box((0,4.46,-17.88),(31.74,3.35,3.2),ice,1.43)


def windmill(m, ink):
    chalk,white,dust,bark,plum=0xE5E3ED,0xF7F5FA,0xA39EAD,0x593B34,0x702240
    m.lathe([(0,10.61),(1.49,11.32),(2.87,10.81),(9,10.42),(9.74,10.61),
             (10.33,10.32),(22,9.63),(22.78,9.84),(23.47,9.44),(30.55,8.72),
             (30.81,10.76),(32.16,10.81),(35,8.71),(39,5.12),(42,.51)],
            [bark,dust,white,dust,dust,chalk,dust,dust,white,bark,plum,plum,0x9C304F,plum],16)
    m.box((0,5.07,10.63),(5.38,9.41,.93),bark,.42)
    m.box((0,4.9,11.17),(3.66,8.66,.51),0x885F52,.24)
    disc(m,.97,5.15,11.49,.39,.46,BRASS,8)
    for i in range(4):
        p=Model()
        p.box((0,17.22,9.75),(4.74,6.89,1.11),dust,.48)
        p.box((0,17.21,10.29),(3.13,5.42,.73),NAVY,.31)
        p.box((0,17.21,10.68),(3.26,.69,.41),WHITE)
        p.box((0,17.24,10.66),(.51,5.41,.37),WHITE)
        m.add(p,rot=(0,i*90,0))
    disc(m,0,34,8,1.21,12,WOOD)
    for j in range(4):
        p=Model()
        p.box((0,10.13,0),(1.49,20.56,1.45),bark,.38)
        p.box((-4.46,14.22,0),(1.11,12.51,1.23),0xBD947C,.32)
        for i in range(5):
            p.box((-2.19,8.64+2.82*i,.15),(5.57,1.09,1.2),
                  0xBE947E if i%2 else OAK,.19)
        p.box((-2.31,14.15,-.38),(.71,12.41,1.01),0x8F6A60)
        m.add(p,(0,34,13.4+j*.04),(0,0,39+j*90))
    disc(m,0,34,13.69,2.19,3.71,WOOD,12)
    disc(m,0,34,15.63,1.23,.74,0xC39272,8)


def bridge(m, ink):
    rose, red, plum, cable, sea = 0xDA7070,0xA23651,0x61203D,0x364E5C,0x72ADD7
    m.box((0,.43,0),(53,2.41,15.43),0x47829D,1.14)
    m.box((0,1.21,0),(52.17,1.78,14.53),sea,.81)
    for x,z,l in [(-6,4.24,6),(3,5.61,7),(-20,5,4),(-2,-3.9,9),(5,-1,2),(23,1.42,3)]:
        m.box((x,2.11,z),(l,.29,.83),ICE,.09)
    m.box((0,11.17,0),(50.37,1.81,8.94),plum,.45)
    m.box((0,12.15,0),(50.53,.42,8.48),STEEL)
    for x in range(-22,23,5):
        m.box((x,12.41,0),(2.77,.16,.47),CREAM)
    for s in BOTH:
        x=s*15.62
        m.box((x,2.44,0),(7.18,2.79,12.43),plum,.88)
        m.box((x,4.03,0),(5.93,1.52,11.46),red,.35)
        m.box((x,8.21,0),(3.07,7.37,8.19),red,.36)
        for y in (10.06,21.25,25.57,29.85):
            m.box((x,y,0),(2.49,1.57,11.22),red,.4)
        for t in BOTH:
            z=t*4.73
            m.box((x,17.53,z),(2.32,27.94,2.1),red,.34)
            m.box((x-.49,17.5,z+.89*t),(.68,26.9,.52),rose,.17)
            m.box((x,30.07,z),(3.14,1.43,2.74),rose,.24)
            m.box((x,32.02,z),(1.63,3.06,1.7),red,.37)
            m.ball((x,33.61,z),(.81,.8,.81),ROSE,8,4)
            m.box((s*22.92,6.63,t*3.75),(1.33,9.19,1.35),red,.27)
    for s in BOTH:
        z=4.71*s
        m.box((0,12.25,z),(51.08,1.32,1.09),rose,.27)
        # Two catenaries and the approach cables support the roadway.
        span=[(i*15.62/8,14.71+13.88*(i/8)**2,z,.42) for i in range(-8,9)]
        _carve(m,[(-24.18,12.41,z,.41),(-20,18.24,z,.42),*span,
                  (20,18.24,z,.42),(24.18,12.41,z,.41)],cable,6)
        for x,y,_,_ in span[2:-1:2]:
            m.rod((x,12,z),(x,y,z),.28,cable,5)
        for t in BOTH:
            m.rod((20*t,12,z),(20*t,18.24,z),.33,cable,5)


def glass(m,x,y,z,w,h,sky=0x66ACBC, glint=0xABDEE1):
    s=1 if z>0 else -1
    m.box((x,y,z),(w,h,.92),0x27273D,.37)
    m.box((x,y,z+s*.43),(w-1.56,h-1.56,.36),sky,.17)
    m.box((x-w*.17,y+h*.12,z+s*.63),(w*.17,h*.39,.27),glint,.1,rot=(0,0,-36))


def bus(m, ink):
    sun, honey, dark, glassblue=0xF9C451,0xB05E2F,0x27283D,0x66ABB4
    m.box((-.42,6.17,0),(45.51,4.25,14.69),dark,1.02)
    m.box((-4.33,13.41,0),(37.62,19.85,16.21),sun,1.24)
    m.box((17,9.42,0),(13.01,9.64,15.79),sun,1.22)
    m.box((18.18,13.67,0),(10.34,2.26,13.89),0xFFCC65,.79)
    m.box((-3.61,24.29,0),(39.68,3.44,17.42),honey,1.22)
    m.box((-4.08,24.92,0),(39.28,2.33,17.59),sun,1.07)
    m.box((-4.08,26.01,0),(34.07,.53,13.52),0xFFE694,.22)
    m.box((14.62,18.57,0),(1.32,8.71,15.49),dark,.46)
    for s in BOTH:
        m.box((15.16,18.69,3.56*s),(.78,6.72,6.24),glassblue,.28)
        m.box((15.74,19.59,3.63*s),(.52,2.14,3.27),ICE,.22)
        m.box((16.17,19.43,s*8.95),(1.37,3.13,1.43),dark,.55)
        m.rod((14.1,20.4,s*6.5),(16.28,20.51,s*9.41),.45,STEEL,6)
        for i in (2.51,6.16):
            m.rod((15.72,24.16,i*s),(16.69,24.16,i*s),.96,RED if i>3 else ORANGE,8)
        z=8.04*s
        for x in (-18.24,-9.43,-.62):
            glass(m,x,18.56,z,8.33,8.58,glassblue,ICE)
        m.box((-9.45,10.87,z),(27.4,1.62,1.21),dark,.32)
        m.box((8.66,12.61,z),(9.14,19.46,.82),honey,.23)
        for x in (6.65,10.78):
            m.box((x,12.71,z+s*.42),(3.67,17.79,.61),sun,.21)
            m.box((x,16.46,z+s*.78),(2.82,9.43,.29),dark,.14)
            m.box((x,16.46,z+s*.95),(2.21,8.28,.19),glassblue)
        m.box((8.55,3.79,z),(9.28,1.38,3.68),dark,.52)
        m.box((-23.12,16.86,3.68*s),(1.05,8.31,6.39),dark,.41)
        m.box((-23.65,16.86,3.68*s),(.43,6.74,5.04),glassblue,.18)
        m.box((-23.38,8.26,5.86*s),(.96,2.17,2.63),RED,.33)
        m.rod((23.13,9.94,5.43*s),(23.96,9.94,5.43*s),1.63,dark,10)
        m.rod((23.86,9.94,5.43*s),(24.24,9.94,5.43*s),1.09,CREAM,10)
        m.box((s*22.89,4.84,0),(3.29,2.26,17.61),dark,.74)
    m.box((23.38,9.89,0),(1.02,5.87,7.18),dark,.49)
    for j in range(3):
        m.box((23.91,8.42+j*1.46,0),(.38,.58,5.84),STEEL)
    for x in [-13.71,17.12]:
        disc(m,x,5.11,0,1.59,17.17,STEEL,8)
        for s in BOTH:
            wheel(m,x,5.13,8.23*s,5.28,3.81,0x6C6B88)


def taxi(m, ink):
    sun, marigold, glassblue=0xFFE157,0xF6AB01,0x39354F
    m.box((0,5.14,0),(43,4.3,16.76),INK,1.37)
    m.box((0,9.12,0),(45.85,9.41,17.52),marigold,2.1)
    m.box((-13.8,12.69,0),(18.49,4.76,14.85),sun,1.76,rot=(0,0,4.6))
    m.box((17.73,13.03,0),(10.88,3.51,16.6),sun,1.11)
    # Sloping windscreen, pillars and checker cab livery.
    m.poly([(-11.27,13.36),(-5.68,22.14),(9.53,22.14),(15.87,13.36)],-7.32,7.32,glassblue)
    m.box((1.87,22.19,0),(18.39,2.64,15.88),sun,1.25)
    for s in BOTH:
        m.box((-8.36,17.91,s*7.22),(1.43,10.87,1.47),sun,.43,rot=(0,0,-34))
        m.box((12.74,17.71,s*7.21),(2.17,10.72,1.46),sun,.46,rot=(0,0,35))
        m.box((1.94,17.68,s*7.35),(1.47,8.73,1.39),marigold,.37)
        m.box((-8.67,18.34,s*4.85),(.75,4.54,1.92),SILVER,.32,rot=(0,0,-34))
        m.box((-4.71,18.72,s*7.4),(1.26,4.39,.52),0x89849E,.23,rot=(0,0,-35))
        m.box((0,13.15,8.12*s),(42.54,2.34,1.71),sun,.73)
        m.box((1.36,11.4,8.74*s),(27.11,2.17,.41),WHITE,.16)
        for j in range(18):
            m.box((-11.4+j*1.5,10.89+(j%2)*1.02,9*s),(1.51,1.08,.28),INK)
        for x in (-1.04,10.15):
            m.box((x,9.42,s*8.81),(2.83,.68,.68),STEEL,.28)
        m.box((2.01,8.88,s*8.77),(.39,5.39,.21),BRASS)
        m.box((23.02,9.38,s*5.8),(1.25,2.51,3.67),RED,.49)
        m.rod((-22.13,10.4,s*6.3),(-23.82,10.4,s*6.3),2.15,INK,12)
        m.rod((-23.76,10.4,s*6.3),(-24.26,10.4,s*6.3),1.56,CREAM,12)
        m.box((22.58*s,5.43,0),(3.55,2.18,18.96),SILVER,.91)
        for x in (-14.81,14.68):
            wheel(m,x,5.02,s*8.19,5.16,4.29,SILVER)
    m.box((-23,9.02,0),(1.5,4.73,8.81),INK,.68)
    for i in (-3,-1,1,3):
        m.box((-23.77,9.38,i),(.44,3.16,.74),SILVER,.19)
    m.box((-2.98,24.89,0),(4.42,4.01,9.16),INK,.93)
    m.box((-3.21,25.15,0),(4.61,2.67,7.42),LEMON,.63)
    for j in (-2,0,2):
        m.box((-5.52,25.03,j),(.28,1.67,.84),INK)
    for s in BOTH:
        m.box((-2.98,24.99,s*4.51),(3.14,2.26,.48),LEMON,.21)


def bike(m, ink):
    aqua, sea, clay, brown=0x09A297,0x035B4C,0xB9762A,0x75400D
    for x in (-15,15):
        # Sweep the tire section around the axle, leaving room for open spokes.
        profile=[(-1.25,6.1),(-1.27,7.36),(-.78,8.09),(.76,8.09),(1.27,7.36),(1.25,6.1)]
        tread=[[(x+r*cos(tau*i/24),8.09+r*sin(tau*i/24),z) for i in range(24)]
               for z,r in profile]
        for j,c in enumerate([INK,INK,0x494854,INK,0x494854,INK]):
            m.bridge(tread[j-1],tread[j],c)
        m.ring((x,8.09,0),6.35,5.51,1.72,SILVER)
        for j in range(8):
            a=tau*j/8
            m.rod((x,8.09,0),(x+5.81*cos(a),8.09+5.81*sin(a),0),.34,WHITE,5)
        disc(m,x,8.09,0,1.35,5.73,STEEL,8)
        disc(m,x,8.09,0,.76,6.28,SILVER,8)
    for s in BOTH:
        for x,y in [(-2,8.11),(-5.51,21.78)]:
            m.rod((-15,8.09,s*2.18),(x,y,s*.37),.76,sea,7)
        _carve(m,[(15,8.09,s*2.13,.81),(13.15,16.77,s*1.55,.82),
                  (11.94,21.84,s*.51,.91)],aqua,7)
    for a,b in [((-2,8),(-6.12,23)),((-6,21.43),(11.91,21.43)),
                ((-2,8),(12.21,20.11)),((12.54,18.38),(11.34,24.15))]:
        m.rod((*a,0),(*b,0),.87,aqua,8)
    # Arched mudguard, chain case and crank arms.
    _carve(m,[(-15+9.14*cos(a*.27),8.09+9.14*sin(a*.27),0,.61)
              for a in range(4,12)],aqua,7)
    m.box((-14.87,18.37,0),(11,.83,4.66),sea,.38)
    m.box((-9.67,9.34,2.79),(11,3.18,1.07),sea,.49)
    disc(m,-2,8.1,0,2.51,4.67,sea,12)
    disc(m,-2,8.1,2.29,1.78,1.07,SILVER,10)
    for s in BOTH:
        m.rod((-2,8.1,s*2.87),(-2+s*1.89,8.1+s*2.26,s*3.08),.41,STEEL,6)
        m.box((-2+s*1.89,8.11+s*2.26,s*4.31),(2.21,1.05,3.01),INK,.37)
    m.rod((-6.13,22.44,0),(-6.7,25.43,0),.72,SILVER,8)
    m.ball((-7.02,25.36,0),(4.69,1.39,2.14),0xAC1C19,12,6)
    m.rod((11.34,23.11,0),(10.73,27.68,0),.71,SILVER,8)
    disc(m,10.73,27.54,0,.69,9.33,SILVER,8)
    for s in BOTH:
        m.rod((11.28,27.54,s*4.43),(7.36,27.54,s*4.43),.77,0xAC1C19,8)
    column(m,17.04,0,[(18.45,3.42),(19.06,3.62),(25.73,4.84),(26.34,4.91),
                       (26.37,4.21),(19.27,3.09)], [brown,clay,brown,GOLD,brown],12)
    for y in [20.15,22.1,24.08]:
        r=3.91+(y-20)*.18
        column(m,17.04,0,[(y,r),(y+.61,r+.11)],OAK,12)
    for j in range(12):
        a=tau*j/12
        m.rod((17.04+3.36*cos(a),19,3.36*sin(a)),
              (17.04+4.8*cos(a),26,4.8*sin(a)),.24,GOLD,5)


def liner(m, ink):
    navy,dark,rust,pearl,soot=0x242C3F,0x0A1122,0x852523,0xF1F0F1,0x210A20
    # Flare the bow above the waterline, with a tall fo'c'sle and stern rail.
    sections(m,[(-3,0,0,20,4.27),(-2.31,1.02,0,21.63,5.2),
                (-1,3.79,0,24.37,6.64),(0,4.46,0,25,6.91),
                (.61,10.74,0,26.7,7.46),(1,11.54,0,27.08,7.49),(1,11.96,0,27,7.38)],
             [rust,0xC73536,dark,navy,dark,0x926B41],24)
    for s in BOTH:
        for x in range(-19,23,4):
            z=7.28*(1-((x-.48)/26.13)**2)**.5
            disc(m,x,8.4,s*z,.51,.56,SILVER,8)
    for x,y,w,d,n in [(-2.25,13.31,37,11.21,13),(-2.51,16.75,27,9.17,9),
                      (1.23,19.94,18.56,7.61,6)]:
        m.box((x,y,0),(w,3.68,d),pearl,.82)
        m.box((x,y+1.82,0),(w+.52,.51,d+.88),SILVER,.21)
        for s in BOTH:
            for i in range(n):
                m.box((x+(i-(n-1)*.5)*2.41,y,d*.5*s),(1.53,1.32,.41),soot,.13)
        m.box((x+w/2,y,0),(.48,1.64,d-1.69),navy,.22)
    for x in (-6.03,2.31):
        p=Model()
        p.lathe([(0,2.55),(1.8,2.42),(7.73,2.04),(10.24,2.09),(10.29,1.43),(8.86,1.44)],
                [rust,0xCA3535,dark,soot,INK],12)
        m.add(p,(x,20.74,0),(0,0,7))
    for x,h in [(-18.21,26),(17.62,30)]:
        m.rod((x,11,0),(x,h,0),.59,0x815A39,7,.35)
        disc(m,x,h-3.35,0,.37,7.78,WOOD,6)
        m.ball((x,h,0),(.63,.71,.63),GOLD,7,4)
        for s in BOTH:
            m.rod((x,h-1.51,0),(x*1.39,12,s*2.33),.18,soot,5)
            m.rod((x,h-2.7,0),(x*.41,21.26,s*2.18),.18,soot,5)
    for x in (-11,-3,5):
        for s in BOTH:
            m.ball((x,16.97,5.75*s),(3.31,.88,1.12),0xCF6536,10,5)
            m.box((x,17.36,s*5.78),(5.62,.64,1.68),CREAM,.24)


MODELS = (
    compass, suitcase, balloon, sailboat, locomotive,
    maproll, chest, anchor, sextant, divingbell,
    kayak, zeppelin, biplane, chopper, rover,
    tent, backpack, lantern, cabin, windmill,
    bridge, bus, taxi, bike, liner,
)


def build(m, index, ink):
    MODELS[index](m, ink)
