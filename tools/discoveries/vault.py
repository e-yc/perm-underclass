"""Family Vault — a brass combination wheel under a miniature family cameo."""
from math import sin, cos, tau
from mesh import Model
from finish import stamp


def build(m, ink):
    deep, dark, steel, rim = 0x142437, 0x204457, 0x247682, 0x66bec0
    brass, gold, shine = 0xa45920, 0xffae33, 0xffdf77
    # Hollow safe with a recessed seal, armored shell, feet and lintel.
    m.box((0,0,-10),(47,46,6),dark,1.8)
    m.box((0,0,-6),(40,38,3),deep,.7)
    for s in (-1,1):
        m.box((s*21,0,2),(6,42,24),steel,1)
        m.box((0,s*21,1),(48,6,26),steel,1.4)
        m.box((s*20,0,14),(4,37,1.5),rim,.45)
        m.box((0,s*20,14),(44,4,1.5),rim,.45)
        m.box((s*18,0,13),(1.3,36,2),dark,.35)
        for t in (-1,1):
            m.box((s*18,-25,t*8),(8,3,7),deep,.65)
            m.rod((20*s,20*t,14.6),(20*s,20*t,15.5),1,gold,8)
        m.box((s*24,0,0),(1,34,18),dark,.45)
        m.box((s*24.6,0,0),(.7,31,15),steel,.28)
        for y in (7,10,13):
            m.box((s*25,y,0),(.65,1.4,10),deep,.2)
    m.box((0,0.3,4),(36,1.6,19),dark,.33)
    m.box((0,.35,13.6),(36,1.3,1),gold,.2)

    def letter(x,y,z,angle,shade):
        a=Model()
        a.box((0,0,0),(14,10,1.7),shade,.44)
        a.poly([(-6.9,4.8),(6.9,4.8),(0,-1.9)],.82,1.05,0xc6895d)
        a.poly([(-6.9,4.9),(6.9,4.9),(0,-.9)],1,1.32,0xfff1ce)
        a.poly([(-2.4,.8),(-1.4,1.8),(-.6,1.8),(0,1.1),(.6,1.8),(1.4,1.8),(2.4,.8),(2.4,-.3),(0,-2.5),(-2.4,-.3)],1.26,2,0xe13554)
        a.box((-1,1,2.1),(1,.55,.3),0xff98a1)
        m.add(a,(x,y,z),(-9,0,angle))
    letter(-4,10,7,-12,0xf1ba76)
    letter(-10,7.5,12,8,0xffdd91)
    # Secret notes, gilded page edges, leather strap and clasp.
    m.box((-6,-11,6),(22,8,15),0x88244a,1)
    m.box((-6,-11,13.4),(19,5.2,1.3),0xffdfa2,.3)
    for y in (-15.2,-6.8):
        m.box((-6,y,6),(22,1.7,16),0xcc3d53,.45)
    m.box((-10,-11,6),(4,10.8,17),0x93333c,.55)
    m.box((-10,-11,15),(6,5.5,2),gold,.65)
    m.rod((-10,-10.5,16),(-10,-10.5,16.4),1,deep,10)
    m.box((-10,-11.6,16.2),(1.2,1.5,.4),deep)

    # The axes of both hinge barrels and the swinging door coincide.
    for y in (-12,12):
        m.box((22,y,15),(5,7,5),brass,.6)
        m.rod((20,y-5,17),(20,y+5,17),2.3,gold,12)
        for t in (-1,1):
            m.rod((20,y+4*t,17),(20,y+5*t,17),2.55,shine,12)
    d=Model()
    d.box((0,0,0),(37,38,5),dark,1.3)
    d.box((0,0,2.3),(35,36,2),rim,.8)
    d.box((0,0,3.3),(32,33,1),steel,.45)
    d.box((0,0,-3),(31,32,2),deep,.7)
    for s in (-1,1):
        for t in (-1,1):
            d.rod((14*s,14.5*t,3.6),(14*s,14.5*t,4.4),1.1,shine,8)
        d.rod((-17,10*s,0),(-21,10*s,0),1.55,0xc0e8e4,10)
        d.box((16,12*s,2.9),(7,4,2),gold,.55)
    # Raised oval gold bezel and original PixelLab portrait inset.
    for rx,ry,z,c in [(9,11,4.5,brass),(8.4,10.6,5,gold),(7.6,9.8,5.3,deep)]:
        d.poly([(rx*cos(i*tau/24),7+ry*sin(i*tau/24)) for i in range(24)],3.7,z,c)
    stamp(d,ink,(0,7,5.42),16.7,21.3,(10,3,54,61))
    # Deep dial seat, indexed bezel, five-spoke handwheel and spindle.
    for z,r,c in [(4.5,8,deep),(5.2,7.4,brass),(5.7,6.9,dark),(8,2.8,deep)]:
        d.rod((0,-9,3.75),(0,-9,z),r,c,20)
    for i in range(16):
        a=tau*i/16
        d.box((6*cos(a),-9+6*sin(a),5.9),(1.4,.55,.55),shine,0,(0,0,i*22.5))
    d.ring((0,-9,8),7.5,5.4,2.3,gold,20)
    d.ring((0,-9,9.2),7.1,6.25,.35,shine,20)
    for i in range(5):
        a=tau*i/5
        d.rod((0,-9,8),(6*sin(a),-9+6*cos(a),8),1,gold,8)
    d.rod((0,-9,7),(0,-9,10),2.8,shine,12)
    d.rod((0,-9,10),(0,-9,10.6),1.7,brass,8)
    door=Model()
    door.add(d,(-19,0,0))
    m.add(door,(20,0,17),(0,78,0))
