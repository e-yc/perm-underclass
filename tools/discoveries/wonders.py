"""Architectural wonders. Centers are automatic; up is +Y and front is +Z."""
from math import cos, sin, tau, radians
from mesh import Model
from figures import _carve
from wander import disc, sections, column


BOTH = (-1, 1)
INK, SHADE, STONE, STEEL = 0x17172C, 0x343C58, 0x9B9DAA, 0x606C81
SILVER, SNOW, WHITE, IVORY = 0xC2D1DD, 0xE1F4FF, 0xFFFEFA, 0xFFEFCD
SAND, TAN, EARTH, WOOD = 0xE9BB7F, 0xB47B51, 0x86472A, 0x542633
GOLD, LEMON, BRASS = 0xFFBC21, 0xFFF06D, 0xB26316
RED, SCARLET, WINE = 0xED3A27, 0xFF6540, 0x921F35
NAVY, BLUE, SKY, ICE = 0x143473, 0x227BD8, 0x30C8F3, 0x94F4FF
PINE, LEAF, LIME = 0x136349, 0x35AA43, 0x90DD49


def terrace(m, rows, x=0, z=0):
    """Four-sided taper, (height, half-width, half-depth, surface above)."""
    for i,(y,w,d,c) in enumerate(rows):
        row=[(x+sx*w,y,z+sz*d) for sx,sz in [(-1,1),(1,1),(1,-1),(-1,-1)]]
        if i:
            m.bridge(prev,row,rows[i-1][3])
        else:
            m.face(row[::-1],c)
        prev=row
    m.face(prev,c)


def around(m, side, n=4, radius=0, y=0, angle=0):
    for j in range(n):
        a=angle+j*360/n
        m.add(side,(radius*sin(radians(a)),y,radius*cos(radians(a))),(0,a,0))


def arch(m, x, y, z, r, h, frame, glass, pointed=False):
    """Recessed arched window and projected masonry surround."""
    top=[(x+r*cos(a*tau/16),y+h+r*(1.57 if pointed else 1)*sin(a*tau/16))
         for a in range(9)]
    if pointed:
        top=[(x+r,y+h),(x+.72*r,y+h+.83*r),(x,y+h+1.81*r),
             (x-.72*r,y+h+.83*r),(x-r,y+h)]
    shape=[(x-r,y),(x+r,y),*top]
    m.poly(shape,z-.51,z+.28,glass)
    _carve(m,[(a,b,z+.37,r*.24) for a,b in shape[1:]+[shape[0]]],frame,5)
    m.box((x,y,z+.36),(r*2.81,r*.37,r*.83),frame)


def jewel(m, x, y, z, r, c):
    column(m,x,z,[(y-r*.84,.14*r),(y,r),(y+.6*r,.73*r),(y+r*1.46,0)],
           [BRASS,c,LEMON],7)


def lighthouse(m, ink):
    basalt, violet, ruby, red = 0x423A58,0x706782,0x7F0733,0xF64341
    sections(m,[(0,0,0,17,13),(0,2,0,20,15),(0,6,0,14.6,11.54),
                (0,7,0,9.3,8.2)], [INK,basalt,violet],12)
    for j in range(15):
        a=j*tau/15
        r=12.78+sin(a*5)*1.44
        m.ball((r*sin(a),3+(1.63 if j%3==0 else .17),.83*r*cos(a)),
               (5+j%3,3.41+j%4*.53,4.85),[basalt,0x554C69,violet][j%3],7,4,(0,j*29,0))
    m.lathe([(6,7.22),(7.82,7.18),(8.07,6.66),(15.8,6.16),(21.58,5.77),
             (28.82,5.24),(34.16,4.82),(39.11,4.41),(41.2,4.42),(42.63,5.73),
             (43.32,6.33),(44.82,6.33),(45.28,5.83)],
            [ruby,ruby,red,WHITE,red,WHITE,red,ruby,0xD70839,ruby,0x4A3B58,SILVER],16)
    arch(m,1.23,10.27,6.23,1.07,1.23,ruby,INK)
    m.box((1.22,11.46,6.62),(1.27,1.26,.26),SNOW)
    for j in range(3):
        p=Model()
        arch(p,0,15.19+j*7,5.99-j*.55,.94,1.99,ruby,INK)
        m.add(p,rot=(0,100+90*j,0))
    # Fresnel lens in a steel cage. A light iron rail wraps the balcony.
    m.lathe([(45,3.83),(46,3.91),(46.58,2.82),(48.6,3.17),(50.68,2.84),
             (51.07,4.05),(52.18,4.17),(52.58,4.58),(53.19,4.43),
             (55.68,1.39),(56.12,.63),(58.19,.52)],
            [SILVER,0xFFAE54,LEMON,0xFFFAAC,0xFF9D3A,ruby,ruby,ruby,red,SCARLET,ruby],16)
    for j in range(8):
        a=(j+.5)*tau/8
        x,z=sin(a),cos(a)
        m.rod((3.58*x,45,3.58*z),(3.58*x,52,3.58*z),.34,SHADE,6)
        m.rod((5.74*x,45,5.74*z),(5.74*x,47.02,5.74*z),.21,STEEL,5)
        b=a+tau/8
        m.rod((5.74*x,47,5.74*z),(5.74*sin(b),47,5.74*cos(b)),.19,SILVER,5)
    m.ball((0,58.41,0),(.83,.84,.83),RED,7,4)


def pagoda(m, ink):
    jade, dark, teal, red=0x176567,0x0D3F4F,0x61BDB7,0xDC3539
    terrace(m,[(0,14,14,STONE),(1.72,14,14,IVORY),(2.43,13.14,13.14,WHITE)])
    for i in range(3):
        m.box((0,i*.68+.31,16.4-i*1.23),(9,.69,2.75),SILVER if i%2 else WHITE,.21)
    for j in range(4):
        y=2.31+10.43*j
        w=10.55-1.18*j
        facade=Model()
        facade.box((0,3.8,0),(w*2,7.83,w*2),WINE,.55)
        p=Model()
        p.box((0,4,w),(1.94*w,5.91,.61),0xFCB046 if j==0 else IVORY)
        for t in (-.91,-.36,.36,.91):
            p.box((t*w,3.64,w+.31),(1.19,7.44,1.14),red,.16)
        p.box((0,6.57,w+.42),(2*w+1.79,1.09,1.43),WOOD)
        p.box((0,2.31,w+.5),(2*w,.68,.82),red)
        p.box((0,4.24,w+.45),(w*.58,4.79,.72),0x652032)
        p.box((0,5.9,w+.92),(w*.67,.71,.48),GOLD)
        around(facade,p)
        # Lift the corners of each roof while carving a concave sweep up to the ridge.
        prev=None
        for h,r,lift,c in [(6,w+3.41,2.12,dark),(6.79,w+4.12,2.75,dark),
                           (7.39,w+4.22,2.76,teal),(8.14,w+.71,1.12,jade),
                           (9.16,w-2.07,.48,0x278989),(11.02,w-4.28,0,jade)]:
            row=[]
            for side in range(4):
                for k in range(-4,4):
                    u=k/4
                    x,z=r*u,r
                    for _ in range(side):
                        x,z=z,-x
                    row.append((x,h+lift*u**4+.21*(k%2),z))
            if prev:
                facade.bridge(prev,row,c)
            else:
                facade.face(row[::-1],c)
            prev=row
        facade.face(row,jade)
        for s in BOTH:
            for t in BOTH:
                facade.ball((s*(w+3.53),8.42,t*(w+3.53)),(.78,.85,.78),GOLD,6,4)
        m.add(facade,(0,y,0))
    m.lathe([(43,3.27),(45.8,2.25),(46.9,1.01),(55.36,.59),(56.51,0)],
            [BRASS,GOLD,BRASS,LEMON],10)
    for j in range(4):
        y=47+j*2.08
        m.rod((0,y,0),(0,y+.82,0),1.8-j*.24,GOLD,10,1.41-j*.19)
    jewel(m,0,56.78,0,1.19,GOLD)


def colosseum(model, ink):
    m=Model()
    brown, sand, shade, pale=0xA87862,0xDFBF81,0x735050,0xF3E5C4
    # The exposed seating steps descend all the way to a grassy arena.
    prev=None
    for y,w,d,c in [(0,24,18,shade),(1.27,24.11,18.1,brown),(1.41,22,16,sand),
                     (11.42,22,16,shade),(11.4,20.43,14.43,pale),(9.16,20.43,14.43,brown),
                     (9.16,18.24,12.24,pale),(6.83,18.24,12.24,brown),(6.83,16.12,10.12,pale),
                     (4.41,16.12,10.12,brown),(4.41,14,8,sand),(1.37,14,8,shade),
                     (1.37,12.97,7.31,0x83B969)]:
        row=[(w*sin(tau*i/36),y,d*cos(tau*i/36)) for i in range(36)]
        if prev:
            m.bridge(prev,row,c)
        else:
            m.face(row[::-1],shade)
        prev=row
    m.face(prev,0x92CC70)
    # Each bay has a pier and seven wedge-shaped voussoirs.
    for j in range(18):
        def at(t, y, offset=0):
            a=(j+t)*tau/18
            return ((24+offset)*sin(a),y,(18+offset)*cos(a))
        def block(left, right, y0, y1, top, offset, c, edges=(0, 2)):
            a=[at(left,y0,-1.99),at(right,y1,-1.99),at(right,top,-1.99),at(left,top,-1.99)]
            b=[at(left,y0,offset),at(right,y1,offset),at(right,top,offset),at(left,top,offset)]
            # Adjacent stones share their cut edges. Leave out buried end faces.
            for k in (1,3,*edges):
                m.face([a[k-1],a[k],b[k],b[k-1]],c)
            m.face(a[::-1],shade)
            m.face(b,c)
        block(-.113,.113,1,1,10.86,.1,brown)
        block(-.146,.146,1.18,1.18,2.31,.31,sand)
        block(-.138,.138,7.13,7.13,7.74,.45,pale)
        for i in range(7):
            a,b=i*tau/14,(i+1)*tau/14
            block(.5-.39*cos(a),.5-.39*cos(b),7.4+2.82*sin(a),7.4+2.82*sin(b),
                  10.94,.11 if i==3 else 0,sand if i%2 else 0xBD8968,
                  (0,2) if i==3 else (0,) if i==0 else (2,) if i==6 else ())
        for a in (0,.5):
            block(a,a+.5,10.78,10.78,11.56,.65,pale,())
        p=Model()
        r=2.58+.48*cos((j+.5)*tau/9)
        p.poly([(-r,1.28),(r,1.28),*((r*cos(i*tau/16),7.24+2.75*sin(i*tau/16)) for i in range(9))],
               -.68,.11,0x162D45)
        m.add(p,at(.5,0,-1.79),(0,(j+.5)*20,0))
    # Interior service entrances piercing the arena wall.
    for j in range(12):
        a=tau*j/12
        p=Model()
        arch(p,0,1.4,0,.89,1.55,brown,0x392729)
        m.add(p,(13.92*sin(a),0,7.86*cos(a)),(0,j*30+180,0))
    model.add(m,rot=(17,0,0))


def pyramid(m, ink):
    gold, yellow, adobe, shade=0xFAC670,0xFDFB96,0xF4A752,0xAC5B35
    for j in range(5):
        y=j*6.41
        w=22-j*3.47
        terrace(m,[(y,w,w,shade),(y+.81,w-.37,w-.37,adobe),
                   (y+6.29,w-3.32,w-3.32,gold),(y+6.58,w-3.56,w-3.56,gold)])
        side=Model()
        for k in range(1,6-j):
            x=(k-(6-j)*.5)*7.11+(1.54 if j%2==0 else -2.09)
            side.box((x,y+3.58,w-1.8),(.52,6.21,.39),0xC67946,rot=(-28.1,0,0))
        side.box((0,y+5.74,w-2.94),(2*w-6.69,1.53,.34),gold,rot=(-28.1,0,0))
        around(m,side)
    terrace(m,[(32,5.31,5.31,BRASS),(34.24,5.46,5.46,GOLD),(34.98,5.25,5.25,yellow),
               (36.06,4.21,4.21,GOLD),(42.42,.18,.18,yellow)])
    for s in BOTH:
        m.box((s*4.21,5.45,19.13),(1.72,10.91,6.01),gold,.39)
    m.box((0,5.14,21.94),(7,9.9,.51),0x191009)
    m.box((0,11.26,19.32),(11.7,2.35,7.48),adobe,.55)
    m.box((0,12.36,19.13),(12.73,1.09,7.92),gold,.34)
    m.box((0,11.91,23.31),(10.71,.76,.35),yellow)
    for i in range(3):
        m.box((0,.47+i*.81,24.92-i*1.42),(9.31,.96,2.9),gold if i%2 else IVORY,.24)


def torii(m, ink):
    red, cherry, redwood, soot=0xC93F3C,0xDE6555,0x7E2C31,0x222230
    for s in BOTH:
        column(m,15*s,0,[(0,3.21),(5.61,3.21),(6.47,2.79),(7.03,2.72),
                         (38.44,2.21),(39.1,2.92),(40.62,2.93)],
               [soot,SHADE,redwood,red,redwood,red],12)
        for t in BOTH:
            m.box((s*12,36.21,t*.31),(1.07,2.76,3.42),cherry,.16)
    m.box((0,34.47,0),(46.64,3.19,3.94),red,.21)
    m.box((0,40.01,0),(45.54,2.14,4.87),redwood,.37)
    m.box((0,41.37,0),(49.22,2.35,5.89),red,.45)
    for s in BOTH:
        m.box((s*24,42.44,0),(5.84,2.06,5.78),cherry,.38,rot=(0,0,s*18))
    m.poly([(-28,48),(-20,44.69),(0,43.92),(20,44.69),(28,48),
            (26.41,44),(20,41.97),(-20,41.97),(-26.41,44)],-3.52,3.52,soot)
    for s in BOTH:
        m.box((s*24.46,46.93,0),(9.22,.84,7.44),SHADE,.28,rot=(0,0,s*21))
        m.box((0,38.26,s*3.05),(5.98,9.46,1.68),INK,.42)
        m.box((0,38.31,s*3.81),(3.76,7.22,.55),BRASS,.19)
        m.box((0,38.32,s*4.11),(2.82,6.38,.49),soot,.18)
        for y in (36.27,38.19,40.14):
            m.box((0,y,s*4.42),(1.69,.79,.36),GOLD,.14)
    rope=[(i,28.81+3.66*(i/14)**2,0,.46) for i in range(-14,15,2)]
    _carve(m,rope,0xCD963E,6,streak=LEMON)
    for x in (-9,-3,3,9):
        y=28.85+3.66*(x/14)**2
        m.poly([(x-.33,y),(x+.61,y),(x+.34,y-1.71),(x+1.23,y-1.46),
                (x+.21,y-4.56),(x-.54,y-4.52),(x-.09,y-2.34),(x-1.1,y-2.54)],-.31,.31,IVORY)


def ziggurat(m, ink):
    fern, moss, lime, stone, sun = 0x133930,0x73A84C,0xBAD976,0x565369,0xE0B38E
    m.box((0,.23,0),(44,2.24,44),fern,.72)
    m.box((0,1.21,0),(43.83,1.43,43.71),moss,.61)
    m.box((0,5.06,0),(35.41,7.33,35.41),0x392134,.58)
    face=Model()
    for i in range(-2,3):
        face.box((i*6.98,5.53,17.61),(4.5,5.31,1.12),0x83404A,.37)
        face.box((i*6.98,5.36,18.14),(3.23,4.21,.51),0x352033,.23)
    around(m,face)
    m.box((0,9.23,0),(38,2.16,38),fern,.48)
    m.box((0,10.05,0),(37.88,1.19,37.88),moss,.33)
    for j in range(4):
        y,w=10.51+j*4.71,17.04-j*2.38
        terrace(m,[(y,w,w,SHADE),(y+.61,w,w,stone),(y+4.52,w-1.89,w-1.89,STONE),
                   (y+4.8,w-2.22,w-2.22,sun)])
        for t in BOTH:
            m.box((w*t-1.18*t,y+2.54,0),(.55,4.52,2*w-4.41),TAN,rot=(0,0,25*t))
        m.box((0,y+2.53,w-1.11),(2*w-4.06,4.33,.58),sun,rot=(-25,0,0))
        for s in BOTH:
            for i in range(j%2+1):
                m.box((s*(w-3.41-i*3.64),y+1.7,w-.84),(2.31,1.21,.59),TAN,rot=(-25,0,0))
    m.box((0,29.38,0),(18.61,1.86,18.61),fern,.42)
    m.box((0,30.17,0),(18.41,.94,18.41),moss,.24)
    # Central ramp with stone treads and red stepped parapets.
    for j in range(18):
        z=21.64-j*.91
        y=2.46+j*1.61
        m.box((0,y,z),(6.38,2.37,2.24),sun if j%2 else IVORY,.18)
        for s in BOTH:
            m.box((s*3.92,y+.35,z),(1.71,2.88,2.38),0x8B444E,.23)
    m.box((0,33.48,0),(11.21,6.47,11.21),0x773342,.46)
    a=Model()
    a.box((0,33.23,5.62),(4.4,5.82,.51),INK)
    for s in BOTH:
        a.box((s*3.97,33.45,5.62),(1.57,6.29,1.26),0xD5525C)
    around(m,a)
    terrace(m,[(36,6.22,6.22,WINE),(37.23,7.28,7.28,0xFF6772),
               (38.31,7.04,7.04,0xBD414E),(41.68,1.81,1.81,0xDF4251)])
    for j in range(12):
        a=j*tau/12
        for y,w in [(10,18.38),(30.1,8.71)]:
            if j%3==0 and y<20: continue
            x,z=w*sin(a),w*cos(a)
            k=w/max(abs(x),abs(z))
            m.ball((x*k,y,z*k),(1.33,1.41+(j%4),1.49),
                   [fern,moss,lime][j%3],6,4)


def clocktower(m, ink):
    brown, shadow, tan, face=0xB27741,0x5A3021,0xC98D55,0xFFF6E7
    m.box((0,.51,0),(18,2.31,18),0x92AA4A,.64)
    terrace(m,[(1.34,8,8,STEEL),(5.91,7.71,7.71,SILVER),(6.45,6.82,6.82,tan),
               (12.98,6.64,6.64,shadow),(13.61,6.81,6.81,brown),(33,6.36,6.36,tan),
               (34.43,7.44,7.44,shadow),(35.43,7.48,7.48,brown),(46.56,7.39,7.39,shadow),
               (47.28,7.81,7.81,GOLD),(48,7.68,7.68,BRASS)])
    p=Model()
    for x in (-5,-2.5,0,2.5,5):
        p.box((x,23.4,6.58),(1.07,19.46,1.11),tan,.18)
        p.box((x,11.16,6.72),(1.18,3.61,.46),EARTH)
    for s in BOTH:
        p.box((s*6.77,40.88,7.18),(1.32,11.67,1.09),BRASS,.21)
        jewel(p,s*6.78,48.9,7.03,.91,GOLD)
    for r,z,c in [(6.31,7.36,shadow),(5.66,8.11,GOLD),(5.11,8.64,face)]:
        disc(p,0,40.94,z,r,1,c,16)
    for k in range(12):
        a=tau*k/12
        p.box((4.31*sin(a),40.94+4.31*cos(a),9.21),
              (.42,.99 if k%3==0 else .59,.26),WOOD,rot=(0,0,-30*k))
    p.rod((0,40.94,9.41),(-2.42,43.48,9.41),.47,INK,6)
    p.rod((0,40.94,9.52),(2.86,39.42,9.52),.31,INK,6)
    disc(p,0,40.94,9.52,.71,.58,BRASS,8)
    around(m,p)
    jade,light,dark=0x499298,0x70C0C8,0x215B69
    for j in range(4):
        y,w=47.92+2.48*j,7.82-1.62*j
        terrace(m,[(y,w,w,dark),(y+.61,w,w,jade),(y+2.61,w-1.79,w-1.79,light)])
    m.rod((0,57.62,0),(0,60.82,0),1.72,jade,8,0)
    jewel(m,0,60.84,0,.73,GOLD)


def opera(model, ink):
    m=Model()
    ivory, tile, frame, tan = 0xF1F0F7,0xD4D4D7,0x685E7C,0xDFB89E
    terrace(m,[(0,23,16,frame),(1.66,23,16,tan),(3.42,21.67,14.67,EARTH),
               (5.14,21.11,14.11,tan)])
    for j in range(4):
        m.box((2,1.46+j*.93,17.38-j*1.1),(30.22,.96,3.74),tan if j%2 else 0xE4C7AF,.21)
    m.box((0,7.26,-.81),(39.61,5.31,21.22),0x936F76,1.21)
    for s in BOTH:
        m.box((s*19.84,7.14,-.81),(.51,3.46,17.11),frame)
        for j in range(9):
            m.box(((j-4)*4.05,7.24,s*10.2-.81),(3.44,3.68,.86),SHADE)
            m.box(((j-4)*4.11,7.44,s*10.31-.81),(1.07,4.31,.97),tan)
    # Curved shell panels meet over a glass wall whose apex leans over the entrance.
    def sail(x, z, h, w, length, turn):
        p=Model()
        prev=None
        for j in range(7):
            k=j/6.1
            arch=[]
            for i in range(-6,7):
                u=i/6
                crest=1-abs(u)**1.71
                arch.append((k*length-h*.35*crest*(1-k),h*crest*(1-k**1.8)+.34,
                             u*w*(1-k*.41)))
            row=arch+[(a+.18,y-.84,b) for a,y,b in arch[::-1]]
            if prev:
                for i in range(26):
                    c=ivory if i<=6 else tile if i<=13 else frame
                    p.face([prev[i-1],prev[i],row[i],row[i-1]],c)
            else:
                p.face(row[::-1],ivory)
                p.face([(a+.61,y-.43,b) for a,y,b in arch[::-1]],SHADE)
                for i in range(2,11,2):
                    a,y,b=arch[i]
                    p.rod((.37,0,b),(a+.42,y-.39,b),.23,SILVER,5)
            prev=row
        p.face(row,tile)
        m.add(p,(x,9.76,z),(0,turn,0))
    for z,h in [(-5.61,19),(5.22,15.31)]:
        for j in range(3):
            sail(-14.38+7.21*j,z,h*(.62+j*.19),5.42,11.14,0)
        sail(13.94,z,h*.63,5.17,8.11,180)
    model.add(m, rot=(0,31,0))


def milldam(m, ink):
    cloud, steel, black, spray = 0xADB0BE,0x747685,0x464A5D,0x64BAF9
    m.box((0,1.14,0),(48.43,2.66,28.13),0x3078A8,.62)
    m.box((0,2.28,0),(48.31,1.66,28.23),spray,.61)
    for i in range(3):
        x=14.66*(i-1)
        d=2.22 if i==1 else 0
        # An outward-curving spillway of concrete with a flume of water.
        p=Model()
        p.poly([(-10,1),(12,1),(9.26,8),(4,17),(3,25),(-10,25)],-7.52,7.52,black)
        m.add(p,(x,0,d),(0,-90,0))
        m.box((x,25.42,d-3.61),(14.97,2.31,14.51),cloud,.73)
        # Inspection gantries and hydraulic intake screens on the reservoir side.
        m.box((x,15.41,d-10.03),(10.42,13.91,.61),SHADE,.21)
        for k in range(5):
            m.box((x+1.91*(k-2),15.32,d-10.41),(.61,13.06,.49),steel)
        for y in (8.13,22.61):
            m.box((x,y,d-10.54),(11.68,1.04,1.66),cloud,.27)
        m.box((x,5.22,d-10.12),(12.78,3.46,.81),0x4895CA,.36)
        m.box((x,24.31,d+3.71),(12.19,3.68,4.04),steel,.57)
        flow=Model()
        flow.poly([(3,23.89),(4.05,24.2),(5.68,16.43),(10.24,8.28),(12.43,5.2),
                   (13.34,2.58),(10.38,2.54),(5.37,10.28),(1.31,16.3)],-5.92,5.92,0x4895CA)
        m.add(flow,(x,0,d),(0,-90,0))
        for k in (-1,0,1):
            _carve(m,[(x+3.59*k,19.21+k,4.95+d,.7),(x+3.38*k,15,6.19+d,1.41),
                      (x+3.46*k,8.53,10.32+d,1.67),(x+3.42*k,4.61,12.61+d,1.68)],
                   spray if k else ICE,6)
            m.ball((x+3.52*k,4.17,12+d),(2.85,2.06+(k==0),2.38),SNOW,8,4)
        for j in range(4):
            m.box((x-5.53+j*3.71,27.18,d-9.44),(.47,2.68,.52),GOLD)
        m.box((x,28.36,d-9.44),(14.92,.53,.71),BRASS)
    for i in range(4):
        x=14.66*(i-1.5)
        for j in range(4):
            m.box((x,5.23+j*5.71,1-j*1.36),(3.68,6.28,23.17-j*2.11),black,.34)
            m.box((x,8.26+j*5.71,11.28-j*2.42),(3.94,1.49,4.96),cloud,.41)
        m.box((x,26.05,-2),(4.14,2.36,15.78),STEEL,.68)
        if i in (0,3):
            for z in (-8.42,2.31):
                m.box((x,30,z),(1.47,7.41,1.37),GOLD,.31)
            m.box((x,33.82,-1.22),(2.16,1.73,17.6),GOLD,.47)
            m.rod((x,33.11,4.64),(x,28.44,4.64),.27,INK,5)
            m.box((x,28.21,4.64),(1.59,1.56,1.62),BRASS,.39)


def sphinx(m, ink):
    sun,honey,bronze,stripe=0xFDE270,0xF8BA5B,0xB7662C,0x4D9DBB
    p=Model()
    p.ball((0,8,-3),(10.11,8.54,18.87),honey,14,8)
    for s in BOTH:
        p.ball((s*7.14,6.21,-12.3),(6.63,6.48,10.34),honey,10,6)
        p.ball((s*7.86,5.41,4),(4.42,5.82,7.41),0xD79449)
        p.box((s*6.4,3.36,11.8),(7.64,6.77,19.68),honey,2.21)
        for j in (-1,0,1):
            p.ball((s*6.51+j*2.34,2.84,20.51),(1.58,2.91,3.26),sun,8,5)
        p.ball((s*10,3.02,-7.21),(2.91,2.86,6.28),0xD79449)
    _carve(p,[(0,8,-19,1.34),(7,6,-21.67,1.31),(12,4,-18,1.22),
              (13.7,3.61,-11,1.2),(13,4.61,-8,1.89)],bronze,8,(0,1,0))
    sections(p,[(0,6,7,8.43,8.11),(0,13,7.13,9.17,7.86),
                (0,23,9.63,6.42,6.64),(0,26,9.31,6.71,6.48)], [honey,0xDFA04E,bronze])
    # Flared striped nemes. Twin lappets fall in front of the shoulders.
    sections(p,[(0,y,7.62,w,d) for y,w,d in [(18,11,5),(20,12,6),(22,11.81,6.32),
                (24,11.42,6.83),(26,11.07,7.3),(28,10.36,7.51),(30,9.56,7.64),
                (32,8.31,7.44),(34,6.82,6.81),(35.34,4.04,4.64)]],
             [sun,stripe]*4+[sun])
    for s in BOTH:
        for k in range(7):
            p.box((s*(5.21+k*.29),8.21+k*2.12,16.11-k*.56),
                  (3.55,2.68,3.63),stripe if k%2==0 else sun,.71,rot=(-14,0,-s*8))
    p.box((0,26.54,13.32),(13.54,11.94,10.6),honey,2.84)
    p.box((0,28.46,16.49),(11.56,6.52,5.19),sun,1.68)
    for s in BOTH:
        disc(p,3.09*s,28.13,19.25,1.09,1.01,INK,10)
        p.box((3.21*s,29.36,19.15),(3.65,.66,.78),bronze,.27,rot=(0,0,9*s))
        disc(p,s*7.83,29.64,13.11,2.36,2.79,bronze,10)
        disc(p,s*7.83,29.64,14.62,1.49,.67,GOLD,10)
        p.ball((s*1.81,24.41,19.46),(2.74,2.13,2.76),sun,10,5)
    p.box((0,22.08,18.09),(6.5,2.23,5.37),honey,1.07)
    p.box((0,24.78,21.82),(2.28,1.23,1.39),EARTH,.53)
    p.box((0,32.01,16.09),(12.51,1.86,5.77),0x31596B,.73)
    jewel(p,0,33.12,18.86,1.94,GOLD)
    m.add(p,rot=(0,-29,0))


def volta(m, ink):
    copper, red, dark, stone = 0xEE8A47,0xD5462E,0x80272C,0x705043
    m.lathe([(0,18.31),(.89,22.43),(2.12,22.71),(2.88,21.57),(2.9,18.31),
             (3.7,17.81),(6.72,14.31),(7.31,13.28)],
            [0x22546F,0x4089A9,0x4089A9,0x9AD9DC,0x4089A9,stone,PINE],20)
    for i in range(15):
        a=tau*i/15
        m.ball((14*sin(a),5.12,14*cos(a)),(3.61,2.83+.63*sin(i),3.26),
               (TAN,0x875B46,stone)[i%3],7,4,(0,i*24,0))
        m.ball((12*sin(a),7.14,12*cos(a)),(2.96,1.33,2.53),LEAF if i%2 else LIME,6,4)
    m.lathe([(7,10.35),(11,10.22),(11.48,11.21),(13.24,11.25),(13.71,9.17),
             (29.92,7.64),(30.64,9.66),(32.07,10.18),(33.26,10.28),(38.16,3.92),
             (39.31,3.11),(40,1.15)],
            [dark,WOOD,red,copper,TAN,dark,WOOD,red,copper,red,dark],14)
    p=Model()
    p.box((0,9.56,10.11),(2.18,3.12,.62),red,.29)
    arch(p,0,18.27,8.71,1.39,3.21,EARTH,0x32242A)
    p.box((0,20.31,9.17),(1.49,2.83,.37),copper)
    around(m,p,6,angle=18)
    column(m,4.31,-.78,[(34.36,2.04),(40.21,1.78),(40.68,2.31),(42,2.31),
                         (42.21,1.41),(41.64,1.39)],[dark,copper,red,copper,INK])
    for s in BOTH:
        for i in range(11):
            p=Model()
            p.ring((0,0,0),1.35,.66,.61,0x4089A9 if i%2 else SILVER,8)
            m.add(p,(s*(8.41+.48*i),29.52-i*2.35,5.32),(0,65*(i%2),10*s))
    # Pitched copper blades with a bright raised web, geared hub and axle.
    disc(m,0,29,8.51,1.58,9.21,WOOD)
    blade=Model()
    blade.rod((0,1.28,0),(0,14.71,0),.76,dark,7)
    blade.box((.43,10.28,0),(4.88,10.64,1.79),dark,.66,rot=(0,19,0))
    blade.box((.24,10.37,.69),(3.76,9.81,1.26),copper,.42,rot=(0,19,0))
    blade.box((-.54,10.45,1.46),(1.36,8.17,.54),LEMON,.24,rot=(0,19,0))
    for i in range(4):
        m.add(blade,(0,29,12.34),(0,0,34+i*90))
    disc(m,0,29,12.73,2.93,3.41,WOOD)
    disc(m,0,29,14.52,1.87,1.26,red)
    disc(m,0,29,15.17,.98,.76,GOLD,8)


def fountain(m, ink):
    marble, steel, sky, lake=0xF4F4F4,0x6A7478,0x75D3FB,0x2789BF
    m.lathe([(0,11.47),(1.58,12.68),(3.34,12.51),(4.21,10.27),(5.18,9.91),
             (7.24,6.63),(8.62,6.11),(10,7.18),(12,7.44)],
            [steel,SILVER,marble,steel,marble,SILVER,steel,SILVER],18)
    # The jets spring above each stone lip, then fall into the next basin.
    for i,(y,r) in enumerate([(11,18.02),(28.31,10.94),(40.3,6.83)]):
        m.lathe([(y,r*.39),(y+r*.12,r*.61),(y+r*.28,r*.91),(y+r*.47,r),
                 (y+r*.56,r*1.03),(y+r*.59,r*.86),(y+r*.47,r*.79),
                 (y+r*.49,r*.61)],
                [steel,STONE,SILVER,marble,marble,steel,lake],20)
        m.lathe([(y+.52*r,r*.85),(y+.54*r,r*.81),(y+.55*r,r*.54)],
                [sky,lake],20)
        end=[29.17,41.18,47.83][i]
        m.lathe([(y+.46*r,r*.39),(y+.64*r,r*.24),(end-2.46,r*.18),(end,r*.28)],
                [marble,SILVER,steel],12)
        if not i: continue
        for j in range(5):
            a=(j+.23*i)*tau/5
            v=sin(a)
            w=cos(a)
            ground=(20.61,34.31)[i-1]
            _carve(m,[(v*(r-2),y+.57*r,w*(r-2),.63),(v*r,y+.67*r,w*r,.79),
                      (v*(r+1.17),y+.59*r,w*(r+1.17),.81),
                      (v*(r+2.19),ground+.31,w*(r+2.19),.58)],sky,6,(w,0,-v),ICE)
            m.ball((v*(r+2.17),ground,w*(r+2.17)),(1.48,.71,1.4),SNOW,7,4)
    m.ball((0,49,0),(3.28,3.21,3.27),GOLD,12,6)
    m.ball((-.79,50.39,2.54),(.84,.92,.63),LEMON,7,4)


def steeple(m, x, y, z, w, h, base, mid, light):
    for j in range(4):
        u=w*(1-j*.236)
        v=max(.16,u-w*.262)
        terrace(m,[(y,u,u,base),(y+.69,u,u,light),(y+h*.25,v,v,mid)],x,z)
        y+=h*.25
    m.rod((x,y-.46,z),(x,y+2.33,z),.37,base,6,.18)


def cathedral(m, ink):
    stone, peach, brick, tile, slate=0xE1A284,0xFBD2BE,0x6F413B,0x30497C,0x5F8CB3
    m.box((0,.05,0),(44,1.89,38),0x385A46,.81)
    m.box((0,.81,0),(42.31,1.21,37),0x90AC4F,.53)
    m.box((0,10.08,-2),(29,18.48,25.41),stone,.73)
    m.poly([(-16.72,18),(0,33.1),(16.72,18)],-16,11.7,tile)
    rear=Model()
    for x in (-8.17,0,8.17):
        arch(rear,x,6.33,14.71,1.87,6.28,brick,NAVY,True)
        rear.box((x,9.31,15.08),(.57,6.42,.41),slate)
    m.add(rear,rot=(0,180,0))
    m.poly([(-8.22,1),(-8.22,19),(0,27.81),(8.22,19),(8.22,1)],9,14.41,peach)
    m.poly([(-9.24,18.9),(0,28.91),(9.24,18.9),(8.74,17.65),(0,27.21),(-8.74,17.65)],8.1,15.24,slate)
    arch(m,0,1.47,14.56,3.31,3.67,brick,0x441732,True)
    disc(m,0,16.14,14.68,4.84,1.55,BRASS,16)
    disc(m,0,16.14,15.54,4.16,.74,NAVY,16)
    for j in range(8):
        a=tau*j/8
        disc(m,2.67*sin(a),16.14+2.67*cos(a),16.02,.94,.62,SKY if j%2 else LEMON,8)
    disc(m,0,16.14,16.14,1.73,.72,GOLD,10)
    for i in range(3):
        m.box((0,i*.45+.71,18-i*.93),(10,.97,3.64),peach,.22)
    for s in BOTH:
        x=11.61*s
        h=33.31 if s<0 else 28.46
        m.box((x,h*.5,8.2),(8.54,h,9.41),stone,.34)
        for y in (18.48,h-.76):
            m.box((x,y,8.2),(9.37,1.43,10.18),peach,.34)
        arch(m,x,10.36,12.94,1.71,4.05,brick,NAVY,True)
        p=Model()
        arch(p,0,h-8.56,4.57,1.42,3.43,peach,0x382340,True)
        m.add(p,(x,0,8.2))
        m.add(p,(x,0,8.2),(0,90*s,0))
        steeple(m,x,h,8.2,5.92,19 if s<0 else 16,tile,slate,0x99C7EB)
        p=Model()
        for k in range(3):
            arch(p,5.81*k-5.81,6.62,14.46,1.32,6.12,brick,NAVY,True)
        m.add(p,(0,0,-5.91),(0,s*90,0))
        for k in range(6):
            m.ball((s*17.45,2.51,k*5.47-13.16),(2.89,2.71+k%3,3.14),
                   PINE if k%2 else 0x8EB549,7,4)


def dome_cap(m, x, y, z, r):
    column(m,x,z,[(y,.71*r),(y+.22*r,.86*r),(y+.58*r,r),(y+.91*r,.96*r),
                  (y+1.23*r,.76*r),(y+1.57*r,.27*r),(y+1.74*r,.1*r),
                  (y+1.84*r,.09*r)], [STONE,SILVER,SNOW,WHITE,WHITE,IVORY,GOLD],16)
    jewel(m,x,y+1.96*r,z,r*.14,GOLD)


def dome(m, ink):
    pearl,mist,shadow=0xE1E1E2,0xC8C6D2,0x767180
    m.box((0,1.29,0),(33,3.39,33),mist,.67)
    m.box((0,2.81,0),(33.54,1.43,33.54),WHITE,.61)
    m.box((0,10.34,0),(27,14.41,27),WHITE,.42)
    m.box((0,17.82,0),(28.11,2.33,28.11),pearl,.39)
    side=Model()
    side.box((0,11.84,13.6),(10,17.44,2.05),pearl,.44)
    side.box((0,20.22,13.61),(11.18,1.62,2.54),WHITE,.31)
    arch(side,0,3.7,14.64,3.57,6.55,WHITE,shadow,True)
    arch(side,0,3.73,15.11,2.29,4.68,mist,SHADE,True)
    for s in BOTH:
        arch(side,s*8.74,5.21,13.55,1.68,6.53,mist,shadow,True)
        side.box((s*12.28,10.78,13.49),(1.24,13.74,1.27),pearl,.27)
    around(m,side)
    dome_cap(m,0,18.39,0,11.13)
    m.rod((0,39.81,0),(0,44.12,0),.51,BRASS,7,.31)
    m.ball((0,44.17,0),(1.39,1.18,1.33),LEMON,8,5)
    for x in (-14.16,14.16):
        for z in (-14.16,14.16):
            column(m,x,z,[(3,2.81),(12.26,2.32),(12.94,2.94),(14,2.94),
                          (14.43,2.26),(21.17,2.12),(22.21,3.21),(23.59,3.21),(24,2.29)],
                   [pearl,mist,WHITE,mist,pearl,shadow,WHITE,pearl],10)
            dome_cap(m,x,23.42,z,2.81)


def spire(m, ink):
    silver, violet, charcoal, red=0xC7C5D2,0x7D7F8E,0x333044,0xC05A5A
    m.lathe([(0,8.12),(1.69,9.24),(3.12,7.14),(4.47,4.11),(7.33,2.66),
             (11.23,1.22),(29.36,1.24),(33.71,3.15),(35.41,5.21),(37.67,5.33),
             (38.07,7.08),(40.23,9.45),(41.21,9.61),(42.76,9.17),(43.68,6.34),
             (44.63,5.31),(44.81,3.66),(46.21,3.12),(46.89,1.9),(49.61,.97),
             (50.81,.86),(59,.34)], [charcoal,silver,violet,STEEL,silver,violet,charcoal,
             violet,charcoal,silver,red,red,charcoal,silver,STEEL,violet,silver,charcoal,
             silver,charcoal,red],18)
    leg=Model()
    _carve(leg,[(0,2.13,6.61,1.01),(0,6.81,3.07,.98),(0,13.12,1.4,.58),
                (0,25.12,1.29,.48),(0,32.41,2.79,.71),(0,35.21,4.33,1.03)],silver,6,(1,0,0))
    around(m,leg,4,angle=31)
    p=Model()
    p.box((0,42.15,9.17),(2.19,1.11,.57),0x95BFDD,.18)
    p.box((0,36.52,5.2),(1.23,1.47,.44),silver)
    around(m,p,18,angle=10)
    m.ball((0,58.92,0),(.93,1.09,.91),red,8,4)


def statuelib(m, ink):
    jade,deep,patina,light=0x437C6B,0x28594E,0x74BCAD,0xB5E6DC
    rose,base=0xA9858F,0x604048
    terrace(m,[(0,11,10,base),(1.66,10.87,9.91,rose),(2.26,9.63,8.59,base),
               (3.92,9.31,8.41,rose),(4.64,8.17,7.45,base),(8.81,8.13,7.31,rose),
               (9.35,9,8.21,base),(10.49,9.24,8.31,rose),(11.67,7.11,6.32,base)])
    for j in range(4):
        p=Model()
        d=7.31 if j%2==0 else 8.09
        for i in range(-2,3):
            p.box((i*2.63,6.43,d),(1.41,3.29,.63),rose,.24)
        m.add(p,rot=(0,90*j,0))
    # Twisted pleats sweep into the sash. The ivory-green facets catch the light.
    prev=None
    for x,y,r,t in [(0,11.32,5.48,0),(.43,15,4.98,.1),(.21,20,4.73,.31),
                    (0,24,5.36,.48),(-.27,28.51,4.3,.81),(-.23,32.22,3.54,1.09),
                    (0,35.18,5.71,1.4),(0,37.16,3.87,1.6)]:
        row=[]
        for j in range(24):
            a=tau*j/24+t
            k=r*(1.08 if j%2 else .88)
            row.append((x+k*sin(a),y,.81*k*cos(a)))
        if prev:
            for j in range(24):
                m.face([prev[j-1],prev[j],row[j],row[j-1]],(patina,jade)[j%2])
        else:
            m.face(row[::-1],deep)
        prev=row
    m.face(row,patina)
    for j in range(3):
        _carve(m,[(-5.21,28-j*3,0,.71),(-3.24,28.42-j*3,3.32,.76),
                  (.28,31-j*2.71,3.64,.86),(4.06,35-j*2.71,2.78,1.29)],
               light if j==0 else jade,6)
    # Raised torch, robe sleeve, tablet and curled fingers.
    _carve(m,[(-3.17,34,0,3.58),(-5.39,36.83,.35,2.94),(-7.15,38.91,1,2.11)],
           jade,8,streak=light)
    _carve(m,[(-6.31,37.56,1,1.71),(-8.54,42.86,1.13,1.84),
              (-9.66,48.69,1.91,1.11)],patina,8,streak=light)
    m.ball((-9.8,49.21,2),(1.75,1.94,1.51),light,8,5)
    column(m,-10,2,[(47,.84),(50.13,.91),(50.76,2.01),(52.16,2.77),
                    (52.84,2.69),(53.27,1.93)], [deep,jade,deep,light,jade],10)
    _carve(m,[(-10,52.81,2,1.52),(-10.16,54.84,2,2.44),(-9.31,57.16,2,1.44),
              (-10.13,59.73,2,.17)],0xFF7709,9)
    m.ball((-10.35,54.53,3.93),(1.22,1.69,.72),LEMON,8,4)
    _carve(m,[(4.31,34,0,2.71),(5.79,29.18,1.62,2.06),(7.54,30.24,3.46,1.6)],
           jade,7,streak=light)
    m.box((6.96,32.06,3.52),(4.91,7.53,1.94),deep,.51,rot=(0,0,-18))
    m.box((7.03,32.1,4.36),(3.54,5.93,.64),patina,.27,rot=(0,0,-18))
    m.ball((7.47,29.73,4.34),(1.74,1.43,1.32),light,8,5)
    m.rod((0,36.1,0),(0,40,0),2.16,jade,8)
    m.ball((0,41.09,0),(3.53,4.31,3.18),deep,12,7)
    m.box((0,40.21,1.42),(5.08,5.42,4.67),patina,1.66)
    for s in BOTH:
        m.box((s*1.17,41.11,3.73),(1.21,.38,.39),deep)
    m.box((0,40.44,3.81),(.84,1.53,.79),light,.31)
    m.rod((0,42.3,0),(0,43.48,0),4.17,light,12,3.81)
    for i in range(-3,4):
        a=i*tau/14
        m.rod((3.01*sin(a),43.11+1.21*cos(a),.6),
              (7.04*sin(a),43.11+5.74*cos(a),.36),.84,jade,6,.08)


def aquarium(m, ink):
    brass,amber,light,lagoon=0x89371B,0xF9E017,0xA4FEE6,0x43CDD4
    m.lathe([(9,10.1),(10,14),(12.19,16.16),(14,16.29),(15.22,15.88),
             (16.61,14.54),(17.02,13.23)], [INK,brass,0xDB8420,amber,LEMON,0x0C8A9E],16)
    # Cut-away observation dome, with a separate inner wall and a lit reef.
    prev=None
    for y,r,c in [(15,14,BLUE),(20,16.31,lagoon),(25,16.24,lagoon),(31,14,lagoon),
                  (35.62,9.82,light),(38.31,5.58,light),(39.16,.64,WHITE)]:
        row=[(r*sin(a*tau/24),y,r*cos(a*tau/24)) for a in range(24)]
        if prev:
            for i in range(24):
                if y<=25 and i in (0,1,2,3,22,23): continue
                a,b,d,e=prev[i-1],prev[i],row[i],row[i-1]
                m.face([a,b,d,e],c)
                m.face([(x*.96,h,z*.96) for x,h,z in [e,d,b,a]],0x176780)
        prev=row
    m.face(row,WHITE)
    for s in BOTH:
        _carve(m,[(s*9.8,15,9.83,.74),(s*11.56,20,11.57,.74),
                  (s*11.52,25,11.52,.74)],ICE,7)
        for j in range(4):
            m.ball((s*(7+j),31-j*.91,11.41-j*.39),(.66+j*.16,1.19,.75),WHITE,7,4)
    _carve(m,[(16.24*sin(i*tau/24),25,16.24*cos(i*tau/24),.58) for i in range(-3,4)],
           ICE,6,(0,1,0))
    for x,z,c,h in [(-6,9,0xDB78E3,6.14),(7,9.11,0xFD656A,5.1),(-2,5.88,0xFF8245,4.21)]:
        _carve(m,[(x,15.83,z,1.13),(x,18,z,1.11),(x-.17,16.62+h,z,.81)],c,7)
        for s in BOTH:
            _carve(m,[(x,18.62,z,.74),(x+2.41*s,19.67,z,.84),
                      (x+2.14*s,21.22+s,z,.64)],c,7)
    m.ball((1.74,21.96,9.26),(2.96,1.58,1.24),GOLD,10,5)
    m.poly([(-3,23.64),(-.31,22),(-3,20.27)],8.94,9.51,SCARLET)
    disc(m,3.42,22.12,10.36,.36,.47,INK,7)
    for j in range(5):
        a=360*j/5
        p=Model()
        p.box((0,7.92,13),(6.13,11.41,6.22),brass,1.27,rot=(-16,0,0))
        p.box((0,4.05,14.18),(5.22,6.43,5.46),amber,1.08)
        p.box((0,1.23,14.71),(7.04,2.78,6.29),INK,.76)
        p.box((0,4.46,16.89),(3.82,1.26,.63),LEMON,.24)
        m.add(p,rot=(0,a,0))
        hub=Model()
        disc(hub,0,15.31,15.41,5.84,3.77,brass)
        disc(hub,0,15.31,17.14,5.02,1.66,amber)
        disc(hub,0,15.31,18,3.99,.71,INK)
        disc(hub,0,15.31,18.51,2.78,.82,0x1978A1)
        disc(hub,0,15.31,19.19,1.61,.62,ICE,8)
        m.add(hub,rot=(0,a+36,0))


def lodge(m, x, y, z, w, h, wall, roof, small=False):
    m.box((x,y+h*.5,z),(w,h,w*.88),wall,.43)
    terrace(m,[(y+h-.44,w*.61,w*.59,WOOD),(y+h+.31,w*.62,w*.61,roof),
               (y+h+w*.64,w*.18,w*.17,roof),(y+h+w*.81,.31,.32,SCARLET)],x,z)
    m.box((x,y+.41*h,z+w*.44),(w*.32,h*.84,.61),INK,.23)
    m.box((x,y+.51*h,z+w*.46),(w*.18,h*.39,.68),LEMON if small else EARTH,.21)
    for s in BOTH:
        m.box((x+s*w*.48,y+.57*h,z),(1.01,h*.43,w*.31),WOOD,.21)
        if small:
            m.box((x+s*w*.53,y+.57*h,z),(.63,h*.27,w*.18),GOLD)
    m.box((x,y,z),(1.18*w,.96,1.13*w),WOOD,.23)
    if not small:
        m.box((x,y+.55*h,z-.44*w),(w*.42,h*.42,.53),WOOD,.22)
        m.box((x,y+.55*h,z-.46*w),(w*.26,h*.3,.48),GOLD,.18)


def garden(m, ink):
    roots,rock,moss,green = 0x302331,0x59434A,0x84B534,0x1E5132
    terrace(m,[(0,14,14,roots),(2,18,18,rock),(10.55,19,19,green),
               (12,18.57,18.57,moss)])
    for s in BOTH:
        for j in range(5):
            x=s*(5.91+j*3.26)
            m.ball((x,6,17.55),(3.68,5.66,3.73),rock if j%2 else roots,7,4)
            m.ball((s*17.94,7,j*7.27-14.31),(4.14,5.78,5.27),rock if j%2 else roots,7,4)
            m.ball((x,11.58,17.47),(3.16,2.16,3.01),moss if j%2 else green,7,4)
    m.box((0,15.11,-4),(30,7.17,23),green,.74)
    m.box((0,18.91,-4),(31,1.37,23.31),moss,.57)
    m.box((-3,21.56,-9.22),(18.34,5.93,13.44),green,.64)
    for j in range(7):
        x=j*4.08-12.24
        m.ball((x,18.46,-15.53),(2.76,2.31,2.93),LEAF if j%2 else moss,7,4)
        _carve(m,[(x,18.82,-15,1.21),(x+.6,15.86,-17.53,1.26),
                  (x,11.87,-19.43,1.74),(x+.4,9-j%3,-19.71,.82)],PINE,6)
    lodge(m,-3,24.18,-9.32,12.73,11.34,0xE0AC97,0xDE6050)
    lodge(m,-8,19.4,3,10.57,8.54,0xDAAC93,0x983345)
    lodge(m,5.91,19.44,.34,11.07,9.42,0xFCE2BC,0xDE6050)
    for j in range(9):
        m.box((1,12.48+j*.81,18.25-j*1.39),(6.91,1.63,2.36),SAND if j%2 else IVORY,.31)
    for side in BOTH:
        for k in range(8):
            x=side*(14+2.68*sin(k*5))
            z=k*4.41-15
            y=19.64+4.61*cos(k*.48)
            m.ball((x,y,z),(3.72,3.94,4.06),[moss,PINE,green][k%3],7,4)
            m.rod((x,y-1,z),(x+side*1.31,12,z),1.07,PINE,6,1.43)
        for k in range(3):
            x=side*(5.72+k*.58)
            z=6.92+k*3.56
            m.ball((x,18.94-k*1.97,z),(2.71,2.44,2.84),moss if k%2 else LEAF,7,4)
    for i in (-1,0,1):
        _carve(m,[(1+2.12*i,12.25,16.14,1.61),(1+2.12*i,11.63,19.41,1.61),
                  (1+2.12*i,1.38,20.17,1.5)],ICE if i==0 else SKY,7,(1,0,0))
        m.ball((1+i*2.71,.86,20.77),(3.84,1.84,3.29),SNOW,7,4)


def fortress(m, ink):
    stone, shade, ice, aqua=0x8EC5DD,0x4E6D94,0xF9FBFC,0x6DE9FC
    sections(m,[(0,0,0,20,18),(0,2,0,24,21),(0,3.19,0,23.31,20.77)],
             [shade,stone],14)
    sections(m,[(0,3.06,0,23.31,20.64),(0,3.92,0,21.11,18.52)],[ice],14)
    def tower(x, z, w, h):
        terrace(m,[(3,w,w,stone),(h-6,w*.94,w*.94,shade),(h-4.62,w*1.16,w*1.16,stone),
                   (h,w*1.17,w*1.17,ice)],x,z)
        for s in BOTH:
            for t in BOTH:
                m.box((x+s*w*.86,h+.42,z+t*w*.86),(.65*w,2.87,.65*w),ice,.37)
        p=Model()
        p.poly([(-w*.22,h-13),(0,h-14),(w*.22,h-13),(0,h-8.46)],w-.41,w+.22,NAVY)
        for a in range(4):
            m.add(p,(x,0,z),(0,90*a,0))
        m.rod((x,h-.12,z),(x,h+w*1.84,z),w*1.14,0x1467BC,7,0)
        m.rod((x-1.11,h+.36,z+1),(x-1.34,h+w*1.61,z+1.38),w*.96,aqua,6,0)
    tower(0,-4,9.61,35.58)
    m.box((0,12.72,5),(28,18.61,11.62),stone,.73)
    for s in BOTH:
        tower(s*11.44,7.27,4.38,22.31)
        tower(s*11.48,-9.61,3.44,17.67)
    m.poly([(-6.47,3),(-6.47,14.61),(0,21.24),(6.47,14.61),(6.47,3)],9.17,13.11,shade)
    arch(m,0,4.01,13.2,4.46,5.68,ice,0x081B3C,True)
    m.box((0,4.07,16.31),(8.55,1.09,7.71),stone,.44)
    for s in BOTH:
        for j in range(4):
            x=s*(8.72+j*2.23)
            z=14.21-j*2.31
            m.rod((x,3.18,z),(x+s*(j%3),8.31+(j*7)%10,z+.72),2.74,
                  [aqua,BLUE,ICE][j%3],6,0)
            m.ball((x,3.96,z),(2.56,1.73,2.91),ice,7,4)


def treehouse(m, ink):
    shade,bark,fern,pear=0x4F2223,0x915034,0x135024,0x78B929
    _carve(m,[(0,.81,0,7.13),(0,4,0,5.41),(1.31,12,-1,3.77),
              (-1,22,-1.31,4.21),(-2,31,0,2.43),(0,39,0,1.64)],shade,9,streak=bark)
    for i in range(9):
        a=tau*i/9
        x,z=sin(a),cos(a)
        _carve(m,[(2*x,8,2*z,2.34),(5*x,3.89,5*z,2.31),(10*x,1,10*z,1.69),
                  (14*x,.7,14*z,.42)],bark if i%3==0 else shade,7,(z,0,-x))
    for i,(x,y,z) in enumerate([(-14,19,7),(-4,31,5),(9,26,9),(17,18,3),
                                (-13,23,-9),(6,28,-8)]):
        _carve(m,[(0,12,0,2.29),(.66*x,y-6,.59*z,2.57),(x,y,z,1.63),
                  (x,y+6,z-3,.61)],shade,7,streak=bark)
        lodge(m,x,y,z,7.86,5.84,bark,0x722836,True)
        for j in range(3):
            m.ball((x-2.97+j*2.86,y+8.82+1.86*sin(j*1.61),z-3.47),
                   (5.33,4.11,5.43),[fern,0x3B8720,pear][(i+j)%3],7,4)
    for j in range(11):
        a=tau*j/11
        x,z=19*sin(a),12*cos(a)
        if z>1.5:
            x,z=x*.84,z*.19
        y=23.21+3.24*sin(3*a)
        m.ball((x,y,z),(6.21,5.47,5.84),fern if j%2 else 0x367A2C,7,4)
        m.ball((x,y+4.37,z),(5.07,3.13,4.62),pear if j%2 else LEAF,7,4)
    m.ball((-2,43,1.31),(10.51,5.97,9.61),LEAF,9,5)
    m.ball((-1.31,46.38,2.01),(7.23,3.81,7.44),pear,8,4)
    for x,y,z,w in [(-14,18.61,10.62,23),(9,25.61,12.62,9)]:
        def point(t):
            return x+w*t,y+(7 if w>10 else -7)*t-8.33*sin(t*tau/2),z+1.51*sin(t*tau/2)
        for k in range(12):
            a,b=point(k/12),point((k+1)/12)
            m.rod(a,b,.34,TAN,5)
            m.box(a,(1.21,.64,3.71),bark)
        for side in BOTH:
            for k in (0,4,8,12):
                xx,yy,zz=point(k/12)
                m.rod((xx,yy,zz+1.66*side),(xx,yy+1.52,zz+1.66*side),.23,TAN,5)
            _carve(m,[(a,b+1.52,c+side*1.66,.28)
                      for a,b,c in (point(k/12) for k in range(13))],TAN,5)


def skyring(m, ink):
    glass,aqua,navy,bronze,terra=0x3D697B,0x7CE3D7,0x090831,0xC18D7E,0x5F3B4F
    m.lathe([(4,8.33),(6.31,13.76),(8.61,18.46),(9.33,21.25),(14.31,21.25),
             (15.43,19.65),(15.68,16.61)], [navy,glass,terra,terra,bronze,SAND],24)
    parks=Model()
    parks.box((0,11.68,21.21),(5.11,5.81,.89),bronze,.28)
    parks.box((0,13.17,21.68),(2.77,.72,.43),0xFED6A9)
    parks.box((0,10.81,21.68),(.66,1.92,.41),terra)
    around(m,parks,24,angle=7.5)
    column(m,0,0,[(15.47,16.36),(15.9,16.03),(16.08,15.77)],[PINE,LEAF],20)
    # Offset towers with three different silhouettes and horizontal glass bands.
    for x,z,h,w,sign in [(0,-4,33,7.6,1),(-8,1.5,21,5.21,-1),(7,-2,24.31,5.81,-1),
                         (1.33,6,13.31,6.23,1),(-6,-8,15.34,4.31,1),(9,5,8.52,3.92,1)]:
        y=16+h
        m.box((x,16+h*.5,z),(w,h,w),navy,.46)
        m.box((x-w*.23,16+h*.5,z+w*.46),(w*.52,h-.47,w*.17),glass,.29)
        for i in range(int(h/2.1)):
            k=17.31+i*2.04
            m.box((x-w*.08,k,z+.52*w),(w*.74,1.38,.48),aqua if sign>0 else 0x56C4C2)
            m.box((x+w*.49,k,z),(.43,.87,w*.64),glass)
            if i%2==0:
                m.box((x-w*.5,k,z),(.39,1.13,w*.71),aqua)
                m.box((x,k,z-w*.5),(w*.76,1.07,.39),glass)
        m.box((x,y,z),(w*.87,.87,w*.92),glass,.27)
        m.box((x-.29,y+.69,z),(.74*w,.86,.73*w),aqua,.33)
    for j in range(12):
        a=tau*j/12
        x,z=sin(a),cos(a)
        m.ball((14.21*x,16.71,14*z),(1.71,1.61+j%3,1.88),LIME if j%2 else PINE,7,4)
        if j%2: continue
        column(m,12.51*x,12.51*z,[(.52,.18),(2.61,1.91),(3.31,2.21),(4.31,2.14),
                                 (4.96,2.83),(7.15,2.61),(8.63,3.61)],
               [aqua,ICE,navy,glass,navy,terra],8)


def atlasidol(m, ink):
    bronze, tan, copper, dark, stone=0x9D5727,0xD18D43,0xC57836,0x512E23,0x414259
    m.lathe([(0,12.28),(.89,13.51),(2.11,13.31),(2.74,11.89)],
            [SHADE,stone,BRASS],14)
    # One shin is folded under the statue, the opposite leg is forward and grounded.
    _carve(m,[(-3.64,12.46,-1,2.81),(-7.11,5.11,3,3.41),
              (-8.61,4.1,-3.11,2.27),(-10.76,4.11,-7.31,1.54)],bronze,9,(1,0,0),tan)
    m.ball((-7.21,5.36,2.31),(2.95,2.81,3.01),copper,9,5)
    m.box((-10.16,3.23,-7.16),(4.06,2.14,6.16),dark,.82)
    _carve(m,[(3.16,12,-1.17,3.31),(6,12.4,1.91,3.38),
              (9.61,12.13,5.44,2.42),(9.26,8.33,4.91,2.47),(9.36,3.95,5.88,1.34)],
           copper,10,(1,0,0),tan)
    m.ball((9.52,11.77,5.69),(2.62,2.51,2.63),tan,9,5)
    m.box((9.54,3.29,7.2),(4.35,2.17,7.21),bronze,.93)
    m.box((9.54,3.03,7.61),(4.81,1.21,7.62),dark,.43)
    # Fluted leather skirt over a draped bronze tunic and broad belt.
    sections(m,[(0,9.44,.21,7,5.67),(0,13.56,0,5.13,4.26),(0,15.31,0,4.87,3.91),
                (0,18.16,.51,5.21,3.68),(0,22.67,1.41,7.64,4.63),
                (0,24.73,1.69,6.71,3.87),(0,25.81,1.74,3.77,3.61)],
             [dark,BRASS,0xA5552D,0x844425,0xA5552D,bronze])
    for i in range(12):
        a=tau*i/12
        m.rod((4.83*sin(a),13.61,3.71*cos(a)),(6.56*sin(a),9.61,.31+5.76*cos(a)),
              .67,dark if i%2 else copper,6,1.29)
    disc(m,0,14.44,4.12,1.64,.81,SILVER,10)
    disc(m,-4.61,23.22,5.27,1.55,.85,dark,10)
    disc(m,-4.61,23.22,5.72,1.12,.61,GOLD,8)
    for i in range(3):
        _carve(m,[(-5.31,25-i*.77,3.58,.74),(-1,21.16-i*.67,6.05,.75),
                  (4.67,18-i*.91,3.51,.86)],tan if i==0 else BRASS,6)
    # The forearms touch the globe on either side. Cuffs cover the wrists.
    for s in BOTH:
        _carve(m,[(s*4.14,22.63,1.77,3.42),(s*8.74,23.12,1,3.37),
                  (s*13.73,23.83,-.84,2.27),(s*13.84,28.11,-.67,2.17),
                  (s*13.04,33.64,.26,1.42)],copper,9,streak=tan)
        m.ball((s*7.11,23.11,1.51),(3.66,3.16,3.43),0x844425,8,5)
        m.rod((s*8.14,23.19,1.26),(s*9.32,23.46,.78),3.54,BRASS,10,3.39)
        m.rod((s*13.58,29.44,-.41),(s*13.05,31.58,0),2.18,dark,8,1.92)
        m.rod((s*13.27,31,0),(s*13.05,31.61,0),2.09,GOLD,8,1.97)
        m.ball((s*12.91,33.61,.49),(1.96,2.91,2.13),tan,9,5)
        for j in (-1,0,1):
            m.rod((s*13.56,33.63,j*.82),(s*13.19,36.53,j*1.26),.58,copper,6,.36)
    m.rod((0,24.68,2),(1.21,27.51,5.77),2.76,bronze,8)
    m.ball((1.11,27.36,6.51),(3.34,3.89,3.76),dark,10,6)
    m.box((1.22,26.83,8.44),(4.98,4.88,3.46),tan,1.36,rot=(14,0,0))
    for s in BOTH:
        m.box((1.21+s*1.12,27.17,10.29),(1.26,.57,.51),dark,.16,rot=(0,0,11*s))
    m.box((1.24,26.54,10.61),(.89,1.44,.74),copper,.22)
    m.box((1.14,24.96,9.86),(3.42,1.82,1.63),dark,.67)
    for j in range(9):
        a=tau*j/9
        m.ball((1.11+2.31*sin(a),29.46+.41*cos(3*a),6.72+2.48*cos(a)),
               (1.44,1.51,1.58),0x3C251F,7,4)
    # A blue celestial sphere rests between the shoulders and raised hands.
    m.ball((0,37.41,-3.2),(13.22,13.11,13.24),0x388DE1,20,12)
    for j in range(8):
        a=tau*j/8
        x,z=13.16*sin(a),13.16*cos(a)
        m.ball((x,37.41,z-3.2),(.59,.63,.63),ICE,6,4)
    m.ball((-5.34,44.41,6.51),(3.56,2.16,1.01),0x99E9F8,10,5,(-31,-26,-22))
    m.ball((-8.34,42.16,5.91),(.97,1.19,.83),SNOW,7,4)


def temple(m, ink):
    stone,mid,marble,warm=0x506573,0xA9BAC6,0xFEFDFD,0xF8E393
    m.ball((0,7,0),(20,9.31,17.11),mid,12,6)
    for i in range(11):
        a=tau*i/11
        m.ball((17.11*sin(a),7.14+2.41*sin(4*a),14.47*cos(a)),(7.13,6.13,7.73),
               SNOW if i%3==0 else marble,9,5)
        m.ball((13.61*sin(a),11.81+1.76*sin(3*a),12.13*cos(a)),(5.83,4.16,5.19),
               marble if i%2 else SILVER,8,4)
    for j in range(3):
        m.box((0,13.74+j*1.45,0),(27-j*1.66,1.61,29-j*1.96),
              mid if j==0 else marble,.4)
    m.box((0,22.21,-2.16),(11.87,10.73,12.36),mid,.46)
    m.box((0,21.78,4.23),(6.41,9.41,.81),stone,.31)
    m.box((0,21.84,4.68),(4.96,8.68,.41),BRASS,.19)
    for j in range(4):
        m.box((0,11.46+1.17*j,17.83-j*1.46),(12.1,1.21,3.46),marble,.26)
    for x in (-9.44,-3.14,3.14,9.44):
        for z in (-10.45,-3.49,3.49,10.45):
            if abs(x)<6 and abs(z)<7: continue
            column(m,x,z,[(17,1.94),(18.47,1.94),(18.97,1.49),(28.28,1.26),
                          (29.06,2.01),(30.21,2.02)], [marble,mid,marble,mid,marble],10)
    m.box((0,30.56,0),(24.32,1.89,25.14),stone,.46)
    m.box((0,31.66,0),(25.31,1.87,26.61),marble,.38)
    m.poly([(-13.14,32),(0,40.44),(13.14,32)],-13.81,13.81,warm)
    for s in BOTH:
        m.box((6.93*s,36.76,0),(16.76,1.69,29.18),0xCFB86A,.47,(0,0,-32*s))
        m.poly([(-8.46,33.31),(0,38.51),(8.46,33.31)],13.76*s-.59,13.76*s+.59,0xDCA548)
        disc(m,0,35.71,14.47*s,1.76,.61,LEMON)
        jewel(m,11.77*s,33.69,13.13,1.17,GOLD)
    jewel(m,0,41.31,0,2.23,GOLD)


def worldtree(m, ink):
    honey,bright,lemon,copper=0xFCB416,0xFEF401,0xFEF67A,0xAF5D4F
    sections(m,[(0,0,0,16.35,13.42),(0,1.15,0,20.32,15.16),
                (0,2.22,0,18.31,14.31),(0,3,0,10.33,8.11)],[copper,honey,bright],16)
    trunk=[(0,2,0,6.91),(-3,8,1,4.82),(-.74,14,0,3.74),
           (2.91,21,-.81,4.31),(1.14,29,0,3.14),(-2.34,35.41,2,2.89),(0,43,0,1.68)]
    _carve(m,trunk,honey,10,streak=copper)
    for j in range(9):
        a=tau*j/9
        x,z=sin(a),cos(a)
        _carve(m,[(x-1.61,11,1+z,2.31),(x*4.47-1.26,5.21,z*4.51,2.19),
                  (x*10.11,2.69,z*8.39,1.59),(x*17.7,1.8,z*13,.52)],copper if j%2 else honey,7,(z,0,-x))
    for j in range(4):
        _carve(m,[(x+.95*r*sin(j*1.57+y*.16),y,z+.95*r*cos(j*1.57+y*.16),.99)
                  for x,y,z,r in trunk],copper if j%2 else GOLD,6)
    for j in range(12):
        a=tau*j/12
        x,z=17.64*sin(a),13.64*cos(a)
        y=35.44+5.23*sin(3*a)+3.16*cos(5*a)
        _carve(m,[(1.72,21.61+j%4*2,0,2.08),(x*.5,y-6.72,z*.4,1.63),
                  (x*.86,y-5.11,z*.87,1.41),(x,y,z,.81)],honey,7,(cos(a),0,-sin(a)),copper)
        m.ball((x,y,z),(6.78,5.34,6.39),bright if j%2 else honey,8,5)
        m.ball((x-1.11,y+3.31,z+.81),(4.38,3.56,4.88),bright,8,4)
        m.ball((x-2.21,y+4.96,z+2.62),(1.74,1.91,1.84),lemon,7,4)
        if j%2==0:
            m.ball((x*.56,y+7.74,z*.52),(6.91,5.66,6.69),bright,9,5)
    m.ball((0,46.88,0),(9.11,6.67,8.98),bright,10,6)
    m.ball((-.61,50.81,.57),(4.58,3.71,5.11),lemon,8,5)
    # A ringed miniature sun hanging from the outer branch.
    m.rod((15.26,15.86,6.91),(15.26,30.91,6.91),.32,BRASS,6)
    m.ball((15.26,13.44,6.91),(3.86,3.93,3.85),lemon,12,6)
    p=Model()
    p.ring((0,0,0),5.34,4.14,.54,GOLD,18)
    m.add(p,(15.26,13.44,6.91),(66,0,21))


def infinitecity(m, ink):
    marble,stone,dusk,aqua=0xFBFBF9,0xD5D7BA,0xA3A184,0x56C3B9
    # A ribbon of rising steps traces three sides of the court, then returns over itself.
    p=Model()
    for j in range(4):
        wall=Model()
        for x in (-12,0,12):
            wall.box((x,7.41,14.52),(4.17,15.61,6.31),stone,.37)
        for x in (-6,6):
            wall.box((x,12.41,14.52),(8.64,5.81,6.31),stone,.31)
            for s in BOTH:
                wall.box((x+s*3.71,5.53,17.63),(.91,11.43,.76),aqua,.24)
                wall.box((x+s*3.13,10.15,14.51),(3.15,1.29,6.36),stone,.41,rot=(0,0,s*42))
            wall.box((x,11.12,17.61),(4.73,1.16,.73),aqua,.32)
        wall.box((0,14.6,14.48),(29.71,2.66,7.54),marble,.53)
        p.add(wall,rot=(0,j*90,0))
    for j in range(4):
        segment=Model()
        rise=3.63*j
        for i in range(8):
            x=-12.46+i*3.54
            y=15.41+rise+i*.45
            segment.box((x,y,14.21),(3.64,4.63,8.84),dusk)
            segment.box((x,y+2.49,14.21),(3.62,.94,8.89),marble)
            for s in BOTH:
                segment.box((x,y+2.97,14.21+s*4.12),(3.71,.94,.86),stone)
        segment.box((14.42,19.04+rise,14.22),(8.94,5.77,8.96),stone,.29)
        segment.box((14.39,21.88+rise,14.22),(8.92,.83,8.92),marble,.24)
        p.add(segment,rot=(0,j*90,0))
    # The high landing juts out past the lower stair, making the crossing legible in profile.
    for i in range(6):
        x=-13.64+i*3.48
        p.box((x,29.48+i*.48,14.18),(3.53,4.53,8.92),stone,.21)
        p.box((x,31.96+i*.48,14.18),(3.58,.81,8.91),marble,.19)
    p.box((-14.21,21.06,14.31),(6.8,12.21,7.31),stone,.42)
    arch(p,-14.17,18.16,18.01,1.71,5.97,aqua,0x45354E)
    m.add(p,rot=(11,-22,0))


MODELS = (
    lighthouse, pagoda, colosseum, pyramid, torii,
    ziggurat, clocktower, opera, milldam, sphinx,
    volta, fountain, cathedral, dome, spire,
    statuelib, aquarium, garden, fortress, treehouse,
    skyring, atlasidol, temple, worldtree, infinitecity,
)


def build(m, index, ink):
    MODELS[index](m, ink)
