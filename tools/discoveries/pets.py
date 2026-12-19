"""Companions, wildlife and their field kit. +Z forward, +Y up."""

from math import cos, sin, tau
from mesh import Model
from figures import _carve as curve
from wildlife import eye, petal
from mythic import ball, bead, pointed_ear

BOTH = (-1, 1)
INK, COAL, WHITE, IVORY = 0x181322, 0x272635, 0xFFFEFC, 0xFFF0CC
SILVER, GREY, SLATE = 0xC8D0DD, 0x909AAC, 0x51596E
CREAM, TAN, OAK, BARK, NUT = 0xFFDD99, 0xD99755, 0xAE6233, 0x6F361F, 0x4C2923
RED, PINK, BLUSH, CORAL = 0xED2833, 0xFF8AB0, 0xFFBBCC, 0xFF7059
GOLD, SUN, FLAME = 0xFFB82A, 0xFFEA55, 0xF6760F
PINE, GREEN, LEAF, LIME = 0x126836, 0x2EA74A, 0x74CB34, 0xBEEC4A
OCEAN, BLUE, SKY, ICE = 0x123977, 0x297CDD, 0x56D8FF, 0xD8FFFF


def paw(m, pos, size, coat, toes=None):
    p = Model()
    ball(p, (0, 0, 0), (size, size * .7, size * 1.29), coat, n=9, rings=5)
    for k in (-1, 0, 1):
        bead(p, (size * k * .53, -.13 * size, (.99 - abs(k) * .12) * size),
             (.36 * size, .46 * size, .53 * size), toes or coat)
    m.add(p, pos)


def ear(m, pos, r, coat, lining):
    x, y, z = pos
    ball(m, pos, (r, r * 1.04, r * .56), coat)
    ball(m, (x, y, z + .25 * r), (r * .7, r * .72, r * .45), lining, n=9, rings=5)


def muzzle(m, pos, r, coat, nose=INK):
    x, y, z = pos
    for s in BOTH:
        ball(m, (x + s * .55 * r, y, z), (r, r * .84, r * .77), coat)
    ball(m, (x, y + r * .51, z + .68 * r), (r * .62, r * .41, r * .48), nose, n=9, rings=5)
    bead(m, (x - r * .19, y + r * .69, z + 1.03 * r), (.16 * r, .08 * r, .09 * r), WHITE)


def whiskers(m, x, y, z, c, length=7):
    for s in BOTH:
        for i in (-1, 1):
            m.rod((s * x, y + i * .54, z), (s * (x + length), y + i * 2.28, z - .13), .33, c, 5, .11)


def leaves(m, pos, scale, colors=(PINE, GREEN, LIME)):
    for j in range(5):
        petal(m, pos, scale * (8.27 + 1.33 * sin(j)), scale * 2.23,
              colors, (28 * cos(3 * j), 0, (j - 2) * 30), .3 * scale)


def pup(m, ink):
    dog = Model()
    fur, tan = 0xFBD06B, 0xC77521
    ball(dog, (0, -10, -1), (12.94, 12.87, 15.09), fur, (-18, 0, 0), 15, 8)
    ball(dog, (0, -10, 7.24), (10.63, 12.93, 11.4), CREAM, n=13, rings=8)
    dog.rod((0, -1, 6.73), (0, 2.42, 6.73), 12.27, RED, 16)
    ball(dog, (0, -.88, 19.24), (3.39, 4.47, 1.37), 0x27D7EF)
    bead(dog, (-.77, .78, 20.51), .75, WHITE)
    ball(dog, (0, 12.11, 6.24), (15.17, 13.95, 14.38), fur, n=16, rings=9)
    for s in BOTH:
        ball(dog, (s * 9.63, -15, -7.44), (7.66, 8.54, 10.41), fur, (0, 0, -12 * s))
        paw(dog, (s * 11.61, -21.72, -1), 4.34, tan, CREAM)
        curve(dog, [(s * 7, -6, 10, 4.96), (s * 7.7, -14, 10.12, 4.11),
                    (s * 7.22, -22, 12.02, 3.61)], fur, 9)
        paw(dog, (s * 7.24, -22.27, 13.08), 4.68, fur, CREAM)
        curve(dog, [(s * 10.58, 20.47, 5.72, 4.33), (s * 15.08, 16.1, 4.55, 6.18),
                    (s * 16.78, 8.07, 2.97, 5.39), (s * 16.3, 4.17, 4.31, 3.41)], tan, 10, streak=OAK)
        ball(dog, (s * 16.32, 4.46, 4.27), (3.71, 3.24, 4.82), tan)
        eye(dog, (s * 8.04, 15.11, 17.56), 2.37, NUT)
        ball(dog, (s * 8.63, 19.41, 15.17), (2.44, 1.04, 1.51), tan, (0, 0, s * 12))
    ball(dog, (0, 6.81, 20.11), (6.67, 3.4, 5.85), 0x671D2D)
    ball(dog, (0, 5.33, 24.52), (3.87, 4.27, 2.53), 0xF4749E, (-31, 0, 0))
    muzzle(dog, (0, 10.1, 21.45), 5.93, 0xFFE49C)
    curve(dog, [(0, -14, -12, 3.55), (1.23, -16, -20, 3.99), (6.27, -13.64, -25, 3.61),
                (6.91, -7, -25.61, 2.61), (5, -3.05, -24.51, .39)], fur, 9, streak=CREAM)
    m.add(dog, rot=(7, -35, 0))


def kitten(m, ink):
    tabby = Model()
    gold, stripe = 0xFFAA40, 0xD04F11
    tabby.lathe([(-12, 17), (-10.71, 24), (-8, 26.7), (-6.31, 27), (-5.21, 27.2),
                 (-2.54, 25), (-.76, 18.67), (-.57, 7.76)],
                [OCEAN, 0x376E99, 0x5291BA, 0x7DC8F6, 0x4E8CBE, 0x5FA2CB, 0x457598], 22)
    ball(tabby, (-4.21, 5.03, -2.6), (17.39, 9.17, 13.71), gold, n=15, rings=8)
    for x, y, z in [(-14, 10.42, -5), (-9, 12.57, -4), (-4, 13.41, -4), (2, 12.76, -4)]:
        ball(tabby, (x, y, z), (1.64, 1.14, 8.47), stripe, (-3, -9, -11), 9, 5)
    # The striped tail curls around the sleeper and ends by the front paws.
    path = [(-10, 5, -7), (-17.9, 5.23, -4.87), (-20.11, 5, .76), (-19.21, 4, 6.23),
            (-15, 3.31, 10.67), (-10.01, 3.14, 12.91), (-5.86, 3.27, 14.48), (-1, 3.57, 14.86),
            (2.51, 3.71, 14.87), (5.02, 4.25, 14.65)]
    for i, (a, b) in enumerate(zip(path, path[1:])):
        c = IVORY if i == 8 else (stripe if i % 2 else gold)
        tabby.rod(a, b, 3.37, c, 9)
        ball(tabby, b, 3.39, c, n=8, rings=5)
    for s in BOTH:
        paw(tabby, (11 + s * 4.71, 2.23, 11.81), 3.09, WHITE)
    head = Model()
    ball(head, (0, 0, 0), (10.64, 9.21, 9.17), gold, n=14, rings=8)
    for s in BOTH:
        pointed_ear(head, (s * 6.41, 4.43, .81), 3.89, 9.48, gold, PINK, -s * 21)
        curve(head, [(s * 2.71, .64, 8.58, .46), (s * 5.36, -.21, 7.98, .58),
                     (s * 7.82, .97, 6.21, .36)], NUT, 6)
        ball(head, (s * 8.58, 3, 3.87), (2.43, 1.07, 3.11), stripe, (0, 0, s * 24))
    for k in (-1, 0, 1):
        ball(head, (k * 3.07, 6.83, 4.58), (1.04, 3.67, 1.63), stripe, (-49, 0, k * -14), 8, 4)
    muzzle(head, (0, -2.45, 7.64), 2.84, WHITE, PINK)
    whiskers(head, 4.11, -2.23, 8.17, OAK, 6.5)
    tabby.add(head, (10.72, 10.57, 5.42), (-4, 7, -13))
    m.add(tabby, rot=(19, 13, 0))


def bunny(m, ink):
    rabbit = Model()
    milk = 0xFFF4F0
    ball(rabbit, (0, -11, -2), (13.11, 13.61, 11.72), milk, n=14, rings=8)
    ball(rabbit, (0, -13.51, -13.71), (5.18, 5.81, 5.91), WHITE)
    ball(rabbit, (0, 4.23, 1), (13.12, 11.33, 11.64), milk, n=15, rings=9)
    for s in BOTH:
        ball(rabbit, (s * 7.21, 19.8, 0), (4.61, 12.57, 3.83), milk, (-6, 0, -s * 14))
        ball(rabbit, (s * 7.28, 20.71, 2.07), (3.24, 10.41, 2.22), PINK, (-6, 0, -s * 14))
        eye(rabbit, (s * 6.45, 4.86, 10.88), 1.77)
        bead(rabbit, (s * 8.12, 2, 10.26), (2.27, 1.13, .67), BLUSH)
        ball(rabbit, (s * 10.73, -16.32, -2), (5.2, 7.72, 8.84), milk)
        ball(rabbit, (s * 8.34, -20.46, 6.58), (5.18, 6.63, 4.22), WHITE)
        ball(rabbit, (s * 8.34, -20.94, 10.17), (3.1, 3.72, 1.14), PINK)
        for j in (-1, 0, 1):
            bead(rabbit, (s * 8.34 + 1.84 * j, -16.79, 9.73), .82, BLUSH)
    muzzle(rabbit, (0, 2.76, 11.27), 2.36, WHITE, PINK)
    rabbit.box((0, .97, 12.16), (2.23, 2.41, .96), WHITE, .27)
    carrot = Model()
    carrot.lathe([(-11, 0), (-4, 2.96), (4, 4.61), (6, 4.29), (7.3, 2.89)],
                 [0xE85D11, FLAME, 0xFF9917, FLAME], 11)
    leaves(carrot, (0, 6.67, 0), .84)
    rabbit.add(carrot, (0, -9.21, 11.66), (0, 0, 51))
    for s in BOTH:
        ball(rabbit, (s * 6.21, -8.7 - s * 1.74, 10.31), (3.38, 5.23, 3.86), WHITE, (0, 0, s * -41))
    m.add(rabbit, rot=(4, -9, 0))


def hamster(m, ink):
    pet = Model()
    fur, caramel = 0xD98B3D, 0xA65C2C
    ball(pet, (0, -7, 0), (18.79, 18.57, 16.03), caramel, n=16, rings=8)
    ball(pet, (0, -10.67, 7.36), (15.37, 13.82, 12.66), IVORY, n=14, rings=8)
    ball(pet, (0, 9.61, 3.16), (14.78, 12.56, 12.87), fur, n=14, rings=8)
    ball(pet, (0, -13.38, -15.21), 3.67, IVORY)
    for s in BOTH:
        ear(pet, (s * 10.74, 19.38, .93), 4.59, OAK, BLUSH)
        ball(pet, (s * 9.67, 5.37, 11.46), (8.36, 6.1, 6.69), IVORY, n=12)
        eye(pet, (s * 7.9, 12.36, 13.89), 2.14)
        ball(pet, (s * 12.21, 6.34, 17.16), (3.54, 2.16, 1.1), BLUSH)
        ball(pet, (s * 10.71, -3.54, 16.83), (6.24, 4.19, 5.43), caramel, (0, 0, s * 22))
        paw(pet, (s * 5.89, -3.87, 20.12), 2.72, BLUSH)
        paw(pet, (s * 10.08, -23.97, 5), 3.16, BLUSH)
    muzzle(pet, (0, 7.4, 15.38), 3.88, IVORY, PINK)
    pet.box((0, 4.56, 18.11), (3.61, 3.77, 1.7), WHITE, .39)
    seed = Model()
    seed.lathe([(-6, 0), (-4.74, 3.12), (-1, 4.93), (2.7, 3.82), (6, 0)],
               [OAK, GOLD, 0xE7971A, GOLD], 9)
    for j in range(5):
        stripe = Model()
        curve(stripe, [(0, -4.83, 2.96, .37), (0, -.91, 4.7, .73), (0, 3.77, 2.52, .37)],
              SUN, 5)
        seed.add(stripe, rot=(0, j * 72, 0))
    pet.add(seed, (0, -5, 21), (6, 0, 17))
    m.add(pet, rot=(5, -9, 0))


def branch(m, length, height, depth, scale):
    m.rod((-length, height, depth), (length, height + 1, depth), scale, OAK, 11, .87 * scale)
    for s in BOTH:
        x = length * s
        y = height + .5 + .5 * s
        m.rod((x - .47 * s, y, depth), (x + .31 * s, y, depth), .71 * scale, TAN, 9)
        m.rod((x, y, depth), (x + .49 * s, y, depth), .32 * scale, BARK, 8)
        for k in range(-1, 2):
            x = 4.44 * s + k * 1.67
            curve(m, [(x, y + scale, depth - .51, .74), (x, y + scale, depth + 1.41, .79),
                      (x, y + .31, depth + scale, .71), (x, y - 1.51, depth + scale * .87, .34)],
                  CREAM, 6, ref=(1, 0, 0))


def parakeet(m, ink):
    bird = Model()
    lime, sage, grass, yellow = 0xABDE75, 0x447332, 0x76B24E, 0xF8F16D
    branch(bird, 12.67, -14.4, 2.39, 2.63)
    for s in BOTH:
        petal(bird, (1.72 * s, -4, -6), 20.66, 3.52, (PINE, sage, grass), (-130, 0, -s * 9), -1)
        ball(bird, (s * 4.38, -10.32, 2), (2.52, 3.64, 2.78), lime)
    ball(bird, (0, 0, 0), (10.1, 13.09, 9.97), lime, (16, 0, 0), 14, 8)
    ball(bird, (0, 11.94, 3.16), (9.26, 9.86, 9.35), grass, n=14, rings=8)
    ball(bird, (0, 11.62, 7.42), (8.19, 8.7, 6.88), yellow, n=13, rings=8)
    for s in BOTH:
        eye(bird, (s * 6.52, 13.27, 11.17), 1.67)
        bead(bird, (s * 6.42, 9.26, 11.24), (1.67, 1.21, 1.09), BLUE)
        ball(bird, (s * 8.47, .13, -2.41), (3.63, 7.91, 10.36), sage, (-31, 0, 0))
        for j in range(4):
            ball(bird, (s * 10.71, 3.37 - j * 3.12, -2.73 - j * 2.04),
                 (1.58, 2.31, 6.68), grass if j % 2 else PINE, (-31, 0, 0), 8, 5)
        for j in range(3):
            ball(bird, (s * 7.42, 17 - j * 3.11, 1.31), (1.59, .78, 5.19), sage, (-11, 0, 0), 8, 4)
    bird.rod((0, 11.12, 12.39), (0, 8.02, 16.02), 2.59, GOLD, 8, .12)
    ball(bird, (0, 11.61, 13.88), (2.31, 1.42, 1.44), CREAM)
    m.add(bird, rot=(6, -39, 0))


def goldfish(m, ink):
    bowl = Model()
    bowl.lathe([(-23, 13.68), (-21, 17.31), (-17, 19.76), (-14.71, 21.56), (-12, 21.72)],
               [OCEAN, ICE, 0x4359A2, TAN], 24)
    # The inside of the far hemisphere forms a pale backdrop. The near
    # hemisphere is backface-culled, so the fish is visible from every angle.
    glass = Model()
    wall = [(-16, 20.8), (-11, 23.81), (-4, 25.44), (3.11, 25.17),
            (11.1, 22.66), (16.03, 19.91), (19.74, 16.82)]
    glass.lathe(wall, [BLUE, 0x469AD8, 0x57BDF1, 0x8FEFFD, ICE, WHITE], 26)
    for face, tint in zip(glass.faces[1:-1], glass.inks[1:-1]):
        bowl.face([glass.points[i] for i in reversed(face)], tint)
    rim = Model()
    rim.ring((0, 0, 0), 18.03, 15.62, 3.4, SKY, 28)
    rim.ring((0, 0, -1.63), 17.91, 15.39, 1.17, WHITE, 28)
    bowl.add(rim, (0, 19.97, 0), (90, 0, 0))
    rim = Model()
    rim.ring((0, 0, 0), 22.73, 21.92, .82, 0x6CE7FF, 28)
    bowl.add(rim, (0, 11.11, 0), (90, 0, 0))
    for s in BOTH:
        curve(bowl, [(r * s, y, 0, .87) for y, r in wall], SKY, 6, streak=ICE)
        for i in range(4):
            petal(bowl, (s * 13, -12, -2), 11 + 3.63 * cos(i), 2.18,
                  (PINE, GREEN, LEAF), (0, 0, 16 * i - 31))
        ball(bowl, (s * 21.79, 4.78, 10.77), (1.16, 6.76, 1.14), WHITE, (-16, 0, s * 13))
    for j in range(19):
        a = j * tau / 19
        ball(bowl, (17.74 * cos(a), -12.53, 16.41 * sin(a)), (3.8, 2.15, 3.94),
             (OAK, TAN, CREAM, SLATE, SILVER)[j % 5], n=7, rings=4)
    fish = Model()
    ball(fish, (1, 0, 0), (10.61, 8.2, 7.18), FLAME, n=13, rings=8)
    ball(fish, (6.13, 0, 0), (7.66, 7.62, 7.21), 0xFA4D0B, n=13, rings=8)
    for s in BOTH:
        pupil = Model()
        eye(pupil, (0, 0, 0), 2.04, INK, WHITE)
        fish.add(pupil, (8.66, 1.21, s * 6.51), (0, 0 if s > 0 else 180, 0))
        ball(fish, (-1.51, -2.74, s * 6.14), (5.03, 2.64, 1.74), 0xD42E05, (0, 0, 27))
    for j in range(5):
        petal(fish, (-6.36, 0, 0), 10.72 + abs(j - 2) * 1.73, 3.22,
              (0xCD3405, FLAME, GOLD), (0, 0, 58 + j * 15), .36)
    petal(fish, (4, 6, 0), 11.34, 4.21, (0xD53005, FLAME, GOLD), (0, 0, 65))
    bead(fish, (13.21, -.63, 0), (1.72, 1.23, 1.67), CORAL)
    bowl.add(fish, (0, 2.07, 3.81), (0, -16, -8))
    for x, y, r in [(15.04, 4, 1.07), (17.53, 7.36, 1.44), (14.37, 10, .84)]:
        bead(bowl, (x, y, 10), r, WHITE)
    m.add(bowl, rot=(12, 6, 0))


def chick(m, ink):
    baby = Model()
    ball(baby, (0, 1.87, 0), (14.51, 16.72, 14.12), SUN, n=14, rings=8)
    ball(baby, (0, 13.82, 1.21), (13.43, 12.16, 12.66), 0xFFF35B, n=14, rings=8)
    for s in BOTH:
        eye(baby, (s * 7.16, 14.22, 11.48), 2.23)
        ball(baby, (s * 8.66, 10.64, 10.69), (2.58, 1.13, 1.11), 0xFFAC87)
        ball(baby, (s * 13.37, 5.38, 3.17), (4.56, 10.01, 5.22), GOLD, (9, 0, -s * 44))
    for j in range(3):
        petal(baby, (0, 23, 1), 8.14 - j, 2.12, (GOLD, SUN, IVORY), (-36, 0, 23 + 14 * j))
    baby.rod((0, 11.73, 12), (0, 10.65, 18.01), 3.18, FLAME, 7, .61)
    ball(baby, (0, 9.22, 13.78), (2.31, 1.64, 2.71), 0xDA5F19)
    # Fold the cracked blue exterior over an ivory inner lip.
    for i, (y, r, c) in enumerate([(-21.36, 6.44, OCEAN), (-19, 12.31, OCEAN),
                (-15, 16.37, BLUE), (-9.72, 18.3, SKY), (-3.11, 19.15, 0x5BCDF7),
                (-3.11, 17.44, IVORY), (-10.77, 16.46, WHITE)]):
        row = [(r * sin(a), y + (4.91 if i in (4, 5) and j % 2 else -1 if i in (4, 5) else 0), r * cos(a))
               for j, a in enumerate(k * tau / 18 for k in range(18))]
        if i:
            baby.bridge(last, row, c)
        else:
            baby.face(row[::-1], BLUE)
        last = row
    baby.face(row, IVORY)
    m.add(baby, rot=(8, 23, 0))


def gecko(m, ink):
    liz = Model()
    lime, green = 0x68F516, 0x22BB18
    curve(liz, [(-10.62, 5.44, 0, 5.37), (-5.61, -.32, 0, 5.61),
                (1.44, -5.1, 0, 7.31), (8.16, -7.96, 0, 5.64), (15.53, -8.41, -1, 3.64),
                (20.76, -5.83, -2.37, 3.17), (21.71, -.38, -1.8, 2.78),
                (18, 3, .05, 2.33), (14.61, 1.46, 1.12, 1.79), (14.46, -.97, 1, .52)],
          green, 11, streak=lime)
    ball(liz, (-11.3, 7.21, 0), (11.41, 9.89, 11.17), lime, n=15, rings=8)
    ball(liz, (-17.67, 4.41, 0), (7, 4.51, 8.11), 0xA4E940)
    for side in BOTH:
        lens = Model()
        ball(lens, (0, 0, 0), (5.93, 6.84, 4.12), 0x148312)
        eye(lens, (0, 0, 2.09), 4.07, INK, 0xF4CB65)
        liz.add(lens, (-13.63, 9.87, side * 8.97), (0, -21 if side > 0 else -159, 9))
        bead(liz, (-22.62, 6.27, side * 4.33), .62, PINE)
        curve(liz, [(-24.61, 4.17, 0, .39), (-22, 3.19, side * 6.33, .41),
                    (-17.04, 3.24, side * 8, .23)], PINE, 5, ref=(0, 1, 0))
        for x, h in [(-6, 0), (7, -5)]:
            curve(liz, [(x, h, 3 * side, 2.56), (x + 3.12, -7, 8.46 * side, 2.38),
                        (x - 1.21, -12.6, 10.71 * side, 1.44)], green, 8, streak=lime)
            for k in range(-1, 3):
                tip = (x - 3.11 + k * 2.52, -13.53, (14.61 - .53 * abs(k)) * side)
                liz.rod((x - 1, -12.7, 10.7 * side), tip, .62, lime, 6, .44)
                bead(liz, tip, (1, .6, 1.11), 0xB7F638)
        for j in range(4):
            bead(liz, (-3 + 2.77 * j, 1.67 - .87 * j, side * (5.13 - abs(j - 2) * .39)),
                 (1.11, 1.39, .92), LIME)
    m.add(liz, rot=(9, 15, 0))


def hedgehog(m, ink):
    hog = Model()
    brown = 0x8F583A
    ball(hog, (-4.81, -.63, 0), (16.33, 14.61, 14.61), brown, n=15, rings=8)
    # The quills rise from the whole back, angled towards the rump.
    for row in range(6):
        for j in range(9):
            a = -.47 + j * .51 + (row % 2) * .13
            x = 6.7 - 4.51 * row
            r = 13.41 - .72 * (row - 2.4) ** 2
            tip = r + 5.3 + 1.41 * sin(4.72 * j + row)
            hog.rod((x, r * .8 * sin(a), r * .8 * cos(a)),
                    (x - 5.11, tip * sin(a), tip * cos(a)), 4.61 - .09 * row,
                    (0x824329, 0xAA6744, 0x794332)[(row + j) % 3], 6, .08)
    ball(hog, (8, -3, 0), (12.9, 11.76, 13.8), 0xFFE4BD, n=14, rings=8)
    ball(hog, (17.27, -6.23, 0), (7.62, 5.21, 7.97), IVORY)
    ball(hog, (24.66, -5.34, 0), (1.92, 1.73, 2.11), INK)
    for s in BOTH:
        ear(hog, (6.63, 7.14, 8.61 * s), 4.27, TAN, BLUSH)
        pupil = Model()
        eye(pupil, (0, 0, 0), 2.27)
        hog.add(pupil, (15.21, -.54, s * 11.15), (0, 32 if s > 0 else 148, 0))
        for x in (-11, 8):
            ball(hog, (x, -14.23, s * 7.74), (4.37, 2.57, 3.62), 0xB77A5B)
    apple = Model()
    for s in BOTH:
        ball(apple, (s * 2.24, 0, 0), (5.01, 6.74, 6.21), 0xDA1836)
    bead(apple, (3.69, 3.67, 4.53), (1.52, 1.76, 1.06), CORAL)
    apple.rod((0, 4.32, 0), (1.37, 10.01, 0), .77, BARK, 6)
    petal(apple, (1, 7.32, 0), 7.4, 2.45, (PINE, GREEN, LIME), (6, 0, 62))
    hog.add(apple, (-13.51, 9.68, 8), (0, 0, 24))
    m.add(hog, rot=(6, -19, 0))


def skunk(m, ink):
    animal = Model()
    black = 0x343547
    tail = [(-7, -4, 0, 3), (-14.21, -6, 0, 5.36), (-19.48, .21, -2, 7.27),
            (-20.72, 9.38, -3, 8.78), (-14.61, 15, -4, 9.37),
            (-5.36, 16.14, -5, 7.62), (1.77, 12.64, -5, 4.71), (3.52, 8.11, -4, .32)]
    curve(animal, tail, black, 11)
    for side in BOTH:
        curve(animal, [(x, y + .64, z + side * .9 * r, .27 * r)
                       for x, y, z, r in tail], WHITE, 7)
    ball(animal, (2, -5.47, 0), (14.81, 8.22, 8.97), black, n=13, rings=7)
    curve(animal, [(-11.44, -1, 0, 2.16), (-3, 1.79, 0, 2.57),
                   (4, 2.07, 0, 2.41), (12, -.32, 0, 1.83)], IVORY, 8)
    for s in BOTH:
        for x in (-5, 9):
            ball(animal, (x, -11, s * 5), (4.11, 5.59, 3.77), COAL)
            ball(animal, (x + 1.31, -15.92, s * 5), (4, 1.88, 3.06), black)
    face = Model()
    ball(face, (0, 0, 0), (9.36, 8.73, 9.34), black, n=13, rings=8)
    curve(face, [(0, 4.4, -6.97, 2.43), (0, 8.24, 0, 2.01), (0, 5, 7.06, 1.94),
                 (0, -.61, 10, 1.26)], WHITE, 8, ref=(1, 0, 0))
    for s in BOTH:
        ear(face, (s * 6.17, 6.68, 0), 3.11, COAL, PINK)
        eye(face, (s * 5.41, .11, 7.18), 1.68, INK, IVORY)
    muzzle(face, (0, -3.28, 8), 3.53, 0x595664)
    whiskers(face, 4.51, -3.42, 10.21, GREY, 5.64)
    animal.add(face, (13.51, -.92, 1.67), (0, 48, 0))
    m.add(animal, rot=(9, -6, 0))


def raccoon(m, ink):
    bandit = Model()
    fur = 0xA49BAA
    ball(bandit, (0, -6.2, 0), (12.47, 14.74, 10.53), 0x776B7A, n=13, rings=7)
    ball(bandit, (0, -9.31, 4.77), (10.43, 11.14, 7.83), fur)
    ball(bandit, (0, 9.6, 1.33), (15.69, 11.92, 12.42), fur, n=15, rings=9)
    for s in BOTH:
        pointed_ear(bandit, (s * 10, 15.86, -.79), 4.43, 9.71, WHITE, COAL, -s * 13)
        ball(bandit, (s * 7.27, 8.14, 8.27), (8.14, 6.26, 5.36), WHITE, (0, 0, -s * 14))
        ball(bandit, (s * 7.31, 9.13, 10.17), (8.89, 4.77, 4.21), COAL, (0, 0, -s * 22))
        eye(bandit, (s * 6.8, 9.24, 13.66), 2.36, INK, TAN)
        ball(bandit, (s * 8.33, -15.92, 0), (6.78, 7.12, 7.61), fur)
        paw(bandit, (s * 8.44, -21.69, 4.96), 4.68, COAL)
        curve(bandit, [(s * 9, -.43, 5, 4.71), (s * 11, -6.9, 9, 3.82),
                       (s * 6.49, -5.91, 15.52, 2.78)], COAL, 7)
        paw(bandit, (s * 5.87, -6.32, 16.58), 2.74, COAL)
    muzzle(bandit, (0, 5.99, 12.81), 4.67, WHITE)
    can = Model()
    can.lathe([(-7, 5.24), (-6.17, 5.48), (-5.68, 5.18), (5.87, 5.18), (6.32, 5.48),
               (7, 5.48), (7, 4.73), (4.16, 4.73)], [GREY, WHITE, SILVER, GREY, SILVER, WHITE, SLATE], 14)
    for y in (-4, -2.36, 2.36, 4):
        can.rod((0, y, 0), (0, y + .61, 0), 5.27, GREY, 14)
    can.box((-2, .23, 4.82), (1.11, 10.41, .36), WHITE, rot=(0, -22, 0))
    bandit.add(can, (0, -8.4, 15.62), (3, 0, -7))
    tail = [(4, -13, -5), (10, -11, -10), (16, -8.62, -11.21),
            (20, -9, -9), (24.27, -11.53, -7), (25.27, -16, -4), (24, -19.14, 0)]
    for j, (a, b) in enumerate(zip(tail, tail[1:])):
        c = COAL if j % 2 else fur
        bandit.rod(a, b, 4.73, c, 10)
        ball(bandit, b, 4.83, c, n=9, rings=5)
    m.add(bandit, rot=(10, -13, 0))


def seal(m, ink):
    pup = Model()
    ash = 0xACB7C6
    curve(pup, [(0, -15, -20, 1.39), (0, -14, -10, 6.28), (0, -12, 0, 10.77),
                (0, -7, 7, 9.86), (0, 2, 10.24, 7.88)], ash, 14, ref=(1, 0, 0), streak=SILVER)
    ball(pup, (0, -11, 5), (9.82, 10.28, 10.38), SILVER)
    for s in BOTH:
        ball(pup, (s * 9.33, -15.06, 8.77), (4.66, 3.44, 10.86), GREY, (16, 31 * s, 0))
        ball(pup, (5.82 * s, -15.16, -21.17), (4.41, 1.86, 8.93), GREY, (-1, -s * 41, 0))
        for j in range(4):
            x, y, z = [(8.46, -8.16, -.8), (6.13, -6.37, -4), (5.73, -13.04, -11.64),
                       (3.35, -9.11, -11.11)][j]
            bead(pup, (s * x, y, z), (1.88, .79, 1.44), GREY)
    face = Model()
    ball(face, (0, 0, 0), (10.16, 8.88, 9.76), ash, n=14, rings=8)
    for s in BOTH:
        eye(face, (s * 7.18, .06, 7.09), 2.21, INK, WHITE)
    muzzle(face, (0, -.54, 9.31), 4.48, WHITE)
    whiskers(face, 4.82, -2.22, 12.41, SLATE, 4.64)
    pup.add(face, (0, 5.73, 11.36), (-42, 0, 0))
    toy = Model()
    toy.lathe([(-11.54, 0), (-10.4, 5.06), (-8.11, 8.14), (-4.8, 10.53),
               (0, 11.54), (4.8, 10.53), (8.11, 8.14), (10.4, 5.06), (11.54, 0)],
              [RED, RED, GOLD, WHITE, WHITE, GOLD, RED, RED], 18)
    toy.ball((-5.24, 6.26, 7.97), (1.64, 2.1, .87), WHITE, 8, 5)
    pup.add(toy, (0, 28.19, 19.38), (-11, 0, -41))
    m.add(pup, rot=(5, -38, 0))


def otter(m, ink):
    animal = Model()
    coat, tan = 0x864D3B, 0xE7B580
    ball(animal, (0, -3, 0), (11.69, 10.01, 19.19), coat, (-9, 0, 0), 15, 8)
    ball(animal, (0, 1.32, 1), (9.88, 7.71, 15.19), tan, n=13, rings=7)
    curve(animal, [(0, -4, -13, 5.17), (2.21, -4, -23.34, 4.47),
                   (7.34, -.21, -32.1, 2.68), (13.17, 5.7, -35.07, .34)], coat, 8, ref=(1, 0, 0))
    head = Model()
    ball(head, (0, 0, 0), (11.68, 9.04, 9.57), coat, n=14, rings=8)
    for s in BOTH:
        ear(head, (s * 9.54, 4.32, 0), 2.9, coat, TAN)
        eye(head, (s * 6.11, .89, 8.41), 1.69)
        ball(animal, (s * 7.84, -.42, -14.73), (4.68, 8.86, 3.48), BARK, (26, 0, -s * 19))
        curve(animal, [(s * 8.16, -.72, 7.22, 3.66), (s * 9.11, .59, 14, 3.54),
                       (s * 9.54, 2.41, 21.84, 2.77)], coat, 8, ref=(0, 1, 0))
        paw(animal, (s * 8.64, 2.98, 22.36), 3.24, BARK)
    muzzle(head, (0, -2, 7.33), 4.49, tan)
    whiskers(head, 4.14, -2.7, 10.31, IVORY)
    animal.add(head, (0, 9.48, 13), (-15, 0, 0))
    shell = Model()
    ball(shell, (0, 6.34, 0), (8.15, 6.86, 3.31), 0xAE4777)
    for j in range(-3, 4):
        a = j * .381
        h = 10.37 + 2.53 * cos(a)
        ball(shell, (6.86 * sin(a), h * .5 * cos(a), 1.33 + 1.41 * cos(a)),
             (1.78, h * .55, 2.32), PINK if j % 2 else BLUSH, (0, 0, -j * 18), 8, 5)
    animal.add(shell, (0, -4.81, 21.94), (-11, 0, 0))
    m.add(animal, rot=(23, -34, -4))


def bill(m, rows):
    """Stack vertical sections, from the base of a bill toward its hooked tip."""
    for i, (z, y, w, h, color) in enumerate(rows):
        row = [(w * cos(j * tau / 10), y + h * sin(j * tau / 10), z) for j in range(10)]
        if not i:
            m.face(row[::-1], color)
        else:
            m.bridge(last, row, color)
        last = row
    m.face(row, color)


def puffin(m, ink):
    bird = Model()
    ball(bird, (0, -5, -1), (12.11, 16.52, 12.76), COAL, (11, 0, 0), 15, 9)
    ball(bird, (0, -6.46, 5.72), (10.67, 12.56, 9.71), WHITE, n=14, rings=8)
    bird.rod((0, -12, -8), (0, -19.42, -21.06), 6.13, INK, 7, .37)
    ball(bird, (0, 14, 3.74), (10.8, 11.04, 11.51), INK, n=14, rings=8)
    for s in BOTH:
        ball(bird, (s * 5.51, 13.92, 8.03), (6.16, 7.61, 7.61), WHITE, n=11)
        eye(bird, (s * 9.08, 15.96, 12.13), 1.82, INK, CORAL)
        ball(bird, (s * 10.69, -5.73, -3.91), (4.44, 7.02, 13.67), COAL, (-43, 0, 0))
        for k in range(3):
            ball(bird, (s * (12.8 - k * 1.07), -8.83 - k, -7.81 - 2.12 * k),
                 (2.42, 10.13, 2.7), 0x373343 if k % 2 else INK, (41, 0, 0), 8, 5)
        bird.rod((s * 5, -17, 0), (s * 6.33, -24, 0), 1.42, FLAME, 8)
        ball(bird, (s * 6.21, -24.3, 4), (4.47, 1.54, 6.88), FLAME)
        for k in (-1, 0, 1):
            bird.rod((s * 6.28, -23.66, .5), (s * 6.24 + k * 4.44, -24.48, 11.41 - abs(k)),
                     1.1, GOLD, 6, .63)
    bill(bird, [(11.57, 14, 5.41, 6.71, BLUE), (15, 14, 5.54, 6.52, SLATE),
                (16.51, 14.4, 5.44, 6.41, GOLD), (20.86, 14.34, 3.78, 5.38, FLAME),
                (23.31, 13, 3.01, 4.61, GOLD), (28.46, 10.53, .57, 1.14, RED)])
    for s in BOTH:
        curve(bird, [(s * 5.54, 12.33, 14.77, .42), (s * 3.71, 12.21, 21.6, .41),
                     (s * .66, 10.64, 28.17, .25)], BARK, 5, ref=(0, 1, 0))
    m.add(bird, rot=(8, 54, 0))


def panda(m, ink):
    bear = Model()
    ball(bear, (0, -9.31, 0), (15, 16.1, 13.24), WHITE, n=14, rings=8)
    ball(bear, (0, 1.12, -.88), (15.74, 7.18, 12.67), COAL, n=14)
    ball(bear, (0, 11.61, 1.7), (16.24, 14.21, 13.33), WHITE, n=15, rings=9)
    ball(bear, (0, -15, -12), 3.84, IVORY)
    for s in BOTH:
        ear(bear, (s * 12.4, 21, 0), 5.37, INK, COAL)
        ball(bear, (s * 6.76, 12.31, 12.92), (4.51, 6.01, 2.26), COAL, (0, 0, s * 27))
        eye(bear, (s * 6.21, 12.57, 14.31), 2.44)
        ball(bear, (s * 13.37, -17.62, 5.16), (7.41, 8.11, 10.84), COAL, (-21, 0, 0))
        ball(bear, (s * 14.4, -17.77, 13.98), (4.17, 5.01, 1.31), SLATE)
    muzzle(bear, (0, 8.32, 13.24), 3.65, IVORY)
    cane = Model()
    cane.rod((0, -17, 0), (0, 24, 0), 1.61, LEAF, 8)
    for j in range(5):
        y = -15 + 9.38 * j
        cane.rod((0, y, 0), (0, y + 1.07, 0), 1.93, PINE, 8)
    for j, a in enumerate([-67, 64, -39, 40, -14]):
        petal(cane, (0, 13.81 + j * 2.07, 0), 11.73, 2.31, (PINE, GREEN, LEAF), (0, 0, a))
    bear.add(cane, (8, -1, 16.42), (0, 0, -36))
    for s in BOTH:
        curve(bear, [(s * 12.21, 1, 4, 4.12), (s * 14, -5, 11, 4.61),
                     (5.81 + s * 6.23, -4.3 + s * 6, 16.3, 4.41)], COAL, 9, ref=(0, 1, 0))
        ball(bear, (5.81 + s * 6.23, -4.3 + s * 6, 16.88), (4.78, 4.31, 4.84), COAL)
    m.add(bear, rot=(7, 9, 0))


def fox(m, ink):
    animal = Model()
    rust, ember = 0xA23C2D, 0xF16630
    ball(animal, (0, -9, -1), (11.87, 14.63, 12.37), ember, n=14, rings=8)
    ball(animal, (0, -.63, 4.34), (11.43, 10.31, 10.21), IVORY)
    for s in BOTH:
        ball(animal, (s * 9.61, -16.43, -3.25), (6.61, 8.68, 9.64), ember)
        curve(animal, [(s * 5.67, -2, 6, 3.38), (s * 6.04, -12.31, 8.15, 2.68),
                       (s * 5.22, -21.74, 9.21, 2.14)], rust, 8)
        paw(animal, (s * 5.56, -23.67, 10.8), 3.06, NUT)
    tail = [(0, -15, -8, 4.71), (9, -17, -12.71, 6.84), (17, -13.2, -15.73, 9.08),
            (21.3, -6, -15.27, 9.74), (22.43, 1, -11.74, 8.14)]
    curve(animal, tail, ember, 12, ref=(1, 0, 0), streak=rust)
    curve(animal, [(22.33, .36, -12.03, 8.33), (21.41, 6.1, -8.31, 7.42),
                   (18.79, 10.81, -7.41, 4.11), (19.37, 14.72, -7.77, .19)], IVORY, 11)
    head = Model()
    ball(head, (0, 0, 0), (12.1, 11.02, 10.03), ember, n=14, rings=8)
    for s in BOTH:
        pointed_ear(head, (s * 7.04, 6.64, 0), 4.73, 11.77, ember, IVORY, -s * 16)
        head.rod((s * 4.61, -3.43, 3.34), (s * 15.21, -1.51, .66), 4.86, IVORY, 7, 0)
        eye(head, (s * 7.13, 1.47, 7.86), 1.82)
        bead(head, (s * 6.62, 4.57, 7.27), (1.83, .83, .92), IVORY)
    head.rod((0, -1.94, 5), (0, -3.21, 15.17), 5.66, IVORY, 10, 1.92)
    ball(head, (0, -2.49, 14.89), (2.36, 1.53, 1.39), INK)
    animal.add(head, (0, 10.56, 3.71), (0, -21, 3))
    m.add(animal, rot=(5, -36, 0))


def flamingo(m, ink):
    bird = Model()
    pink, berry = 0xFF6FA4, 0xC6356F
    bird.lathe([(-25.6, 14.78), (-24.16, 17.64), (-23.11, 18.56), (-21.66, 17.61)],
               [OCEAN, 0x4FA6CD, ICE], 20)
    bird.rod((0, -22.5, 0), (0, -21.5, 0), 16.81, 0x4FA6CB, 20)
    for r in (5.52, 11.8):
        ripple = Model()
        ripple.ring((0, 0, 0), r, r - .71, .46, ICE, 20)
        bird.add(ripple, (0, -21.46, 0), (90, 0, 0))
    curve(bird, [(-1, -22.1, 2, 1.1), (-.19, -12.3, 2, .88), (-1, -1, 2, 1.06)], CORAL, 7)
    curve(bird, [(-2.33, -.5, -1.58, 1.12), (3.41, -10.87, -1.08, .93),
                 (-7.47, -6.41, 1, .75), (-10, -7.13, 2, .46)], 0xF78170, 7)
    ball(bird, (-1.01, 3.84, 0), (10.62, 7.22, 7.49), berry, n=13, rings=7)
    for s in BOTH:
        ball(bird, (-2.67, 4.71, s * 4.17), (10, 5.69, 4.1), pink, (0, 0, 16))
        for j in range(4):
            bird.rod((-2, 4.67 + 1.1 * j, s * 6.34), (-15.91 + j * 1.81, -2.82 + j * 1.32, s * 5.39),
                     2.18, PINK if j % 2 else 0xEE4F86, 7, .14)
    curve(bird, [(2, 3.87, 0, 5.91), (8.44, 4.77, 0, 4.05), (10.81, 8.8, 0, 2.78),
                 (8, 13.36, -.87, 2.52), (4, 17.51, -.33, 2.36), (4.21, 22.89, 0, 2.46),
                 (7.63, 26.47, 0, 2.71), (11, 26.96, 0, 3.63)], pink, 10, streak=BLUSH)
    ball(bird, (12.16, 26.12, 0), 4.82, pink, n=11)
    for s in BOTH:
        face = Model()
        eye(face, (0, 0, 0), 1.09, INK, IVORY)
        bird.add(face, (13.66, 26.36, s * 4.02), (0, 0 if s > 0 else 180, 0))
    curve(bird, [(14.66, 24.86, 0, 3.07), (18.73, 24.53, 0, 2.77),
                 (20.42, 22.21, 0, 2.29)], IVORY, 9)
    curve(bird, [(19.89, 22.56, 0, 2.41), (21, 20, 0, 1.78), (20.47, 17.71, 0, .11)], COAL, 8)
    m.add(bird, rot=(12, -14, 0))


def koala(m, ink):
    grove = Model()
    fur, bark = 0xA7B0BF, 0xAD6C36
    curve(grove, [(5, -24, 1, 6.33), (10.12, -11.78, 1, 5.83),
                  (11, 8.44, 1, 5.03), (14.27, 24.91, 1, 4.23)], bark, 11, streak=TAN)
    grove.rod((14.27, 24.71, 1), (14.27, 25.28, 1), 3.57, CREAM, 10)
    grove.rod((14.27, 25.14, 1), (14.27, 25.46, 1), 1.94, TAN, 9)
    curve(grove, [(10.51, 1.14, 0, 2.34), (18, 7, -1, 1.43), (23.38, 15, -2, .71)], OAK)
    for x, y, a in [(16, 5.32, -77), (20.15, 10.63, 11), (22, 13.14, -29), (21, 11.27, -93)]:
        petal(grove, (x, y, -2), 8.79, 2.42, (PINE, GREEN, LEAF), (0, 0, a))
    ball(grove, (-3.33, -6.18, -.91), (10.76, 12.44, 11.33), SLATE, (0, 0, 11))
    ball(grove, (.88, -5.43, 3.21), (9.11, 10.12, 8.81), fur)
    for s in BOTH:
        ball(grove, (1.43, -11, 6.22 * s), (6.73, 6.96, 5.27), GREY)
        for h in (-13, 1.46):
            curve(grove, [(-1, h + 2, s * 7.21, 3.19), (8, h, s * 7.4, 3.37),
                          (13.16, h + 1.14, s * 5.17, 2.76)], GREY, 9, ref=(0, 1, 0))
            ball(grove, (14.39, h + 1.63, s * 4.51), (3.23, 3.18, 2.72), SLATE)
            for k in (-1, 0, 1):
                grove.rod((15.94, h + 1.57 + k * 1.56, s * 4.3), (16.33, h + 1.41 + k * 1.71, s * 1.83),
                          .61, NUT, 6, 0)
    head = Model()
    ball(head, (0, 0, 0), (12, 10.6, 10.3), fur, n=14, rings=8)
    for s in BOTH:
        ear(head, (s * 11.39, 3.86, 0), 6.72, GREY, 0xD996A9)
        for i in range(5):
            a = (i - 2) * .58
            bead(head, (s * (11.41 + 5.62 * cos(a)), 3.94 + 5.64 * sin(a), 1.02), 2.02, SILVER)
        eye(head, (s * 5.88, .33, 8.97), 1.71)
    ball(head, (0, -4.51, 7.66), (5.64, 4.38, 3.31), WHITE)
    ball(head, (0, -1.57, 10.11), (3.3, 4.18, 2.97), COAL)
    bead(head, (-.66, .22, 12.63), (1.03, .66, .44), GREY)
    grove.add(head, (-5.19, 9.41, 2.41), (4, 14, -9))
    m.add(grove, rot=(10, 1, 0))


def peacock(m, ink):
    bird = Model()
    jade, azure, navy = 0x159D55, 0x2066ED, 0x15277C
    # The fan curves around the bird. Each feather has its own shaft,
    # emerald blade, and a raised gold, blue and indigo eyespot.
    fan = Model()
    for j in range(-5, 8):
        feather = Model()
        h = 36.44 - .6 * abs(j) - 2 * (j % 2)
        petal(feather, (0, 0, 0), h, 4.48, (PINE, jade, 0x32BD60), (0, 0, 0), -1.48)
        feather.rod((0, 0, .18), (0, h * .78, .97), .39, LIME, 5, .21)
        for y, z, rx, ry, tint in [(h - 4.17, 0, 3.53, 5.98, jade), (h - 4.11, .46, 2.91, 4.93, GOLD),
                                    (h - 4.58, .92, 2.52, 4.07, azure), (h - 5.03, 1.45, 1.61, 2.54, navy)]:
            ball(feather, (0, y, z), (rx, ry, .84), tint, n=8, rings=4)
        fan.add(feather, (0, 0, abs(j) * .23), (-13 + j * j * .48, 0, 11.92 * j))
    bird.add(fan, (-3, -9.71, -5.61), (0, -12, 37))
    ball(bird, (0, -11.66, .47), (12.21, 7.8, 8.63), navy, (0, 0, 11))
    for s in BOTH:
        ball(bird, (-2.4, -9.41, s * 5.24), (9.08, 5.37, 4.37), jade, (0, 0, 13))
        for k in range(3):
            ball(bird, (-4.82, -9.76 - k * 1.53, s * (8.24 - .6 * k)),
                 (6.33, 1.61, 1.21), (LEAF, azure, navy)[k], (0, 0, -13), 8, 4)
        bird.rod((3.6, -16, s * 4.37), (3.56, -25.81, s * 4.37), 1.09, OAK, 6)
        for k in (-1, 0, 1):
            bird.rod((3.56, -25.81, s * 4.37), (8.91, -26.66, s * 4.37 + k * 2.26),
                     .74, GOLD, 6, .19)
    curve(bird, [(6.11, -11, 1, 6.44), (12, -6.02, 2, 4.71), (13.23, 2.26, 2.21, 3.81),
                 (13.41, 11.56, 2.03, 3.42)], azure, 10, streak=SKY)
    ball(bird, (14.32, 12.21, 2), (5.24, 4.62, 4.54), azure)
    for s in BOTH:
        pupil = Model()
        eye(pupil, (0, 0, 0), 1.12, INK, WHITE)
        bird.add(pupil, (15.86, 12.57, 2 + 4.04 * s), (0, 0 if s > 0 else 180, 0))
    bird.rod((18, 11.97, 2.33), (23.34, 10.23, 2.91), 1.94, GOLD, 7, .16)
    for j in (-1, 0, 1):
        tip = (12.31 + 2.76 * j, 20.51 - abs(j), 2)
        bird.rod((14, 15, 2), tip, .38, navy, 5)
        bead(bird, tip, 1.14, azure)
    m.add(bird, rot=(7, -12, 0))


def capybara(m, ink):
    spa = Model()
    coat = 0xB47348
    # A stave tub with narrow shadow seams under two galvanized hoops.
    spa.lathe([(-22, 16.64), (-20.19, 18.66), (-2, 19.63), (-1.04, 19.57), (-1.12, 17.87), (-4, 17.61)],
              [BARK, NUT, OAK, TAN, OAK], 20)
    for i in range(20):
        plank = Model()
        plank.box((0, -11.43, 19), (5.81, 19.38, 1.69), OAK if i % 2 == 0 else 0x9E5D3E, .39, (3, 0, 0))
        spa.add(plank, rot=(0, 18 * i, 0))
    for h in (-17, -5):
        r = 21.21 + .051 * h
        spa.rod((0, h - 1.23, 0), (0, h + 1.23, 0), r, SLATE, 20)
        for j in range(10):
            bead(spa, (r * cos(j * tau / 10), h, r * sin(j * tau / 10)), .67, SILVER)
    spa.rod((0, -4, 0), (0, -2.57, 0), 18.44, 0xA3DBD8, 20)
    ball(spa, (0, -2.93, -5.27), (13.73, 9.52, 13.44), coat, n=14, rings=8)
    ball(spa, (0, 9.02, 2.17), (11.18, 13.03, 11.22), coat, n=14, rings=8)
    for s in BOTH:
        ear(spa, (s * 8.01, 17.87, 1.31), 3.05, BARK, TAN)
        eye(spa, (s * 7.92, 13.32, 9.11), 1.56)
        ball(spa, (s * 8.39, 1.36, 15.51), (3.81, 3.16, 6.42), coat, (18, 0, s * 9))
        paw(spa, (s * 8.31, -.49, 19.24), 2.63, BARK)
    ball(spa, (0, 7.39, 11.83), (9.03, 6.48, 9.31), 0xE5AC71, n=13)
    ball(spa, (0, 7.93, 17.22), (6.68, 4.17, 4.66), BARK)
    for s in BOTH:
        bead(spa, (s * 2.93, 8.97, 21.13), (1.13, .86, .87), INK)
    ball(spa, (0, 24.11, 1.31), (5.12, 4.57, 5.11), FLAME, n=12)
    petal(spa, (0, 28.43, 1.11), 5.37, 1.86, (PINE, LEAF, GREEN), (0, 0, -63))
    m.add(spa, rot=(14, -33, 0))


def toucan(m, ink):
    bird = Model()
    branch(bird, 14.63, -17.36, 1, 2.36)
    ball(bird, (0, -4, 0), (10.87, 14.72, 11.56), COAL, (16, 0, 0), 14, 8)
    ball(bird, (0, 1.32, 7.68), (8.21, 9.65, 6.61), WHITE)
    ball(bird, (0, 12, 4), (10.31, 10.81, 11.14), INK, n=14, rings=8)
    ball(bird, (0, 10.31, 9.56), (9.04, 8.98, 7.23), IVORY)
    for s in BOTH:
        eye(bird, (s * 8.81, 15.61, 8.31), 1.82, INK, GOLD)
        ball(bird, (s * 9.33, -4.41, -2.81), (3.74, 9.42, 10.01), INK, (-39, 0, 0))
        ball(bird, (s * 5.77, -12.61, -.41), (3.31, 5.26, 3.12), INK)
    for j in range(-2, 3):
        ball(bird, (j * 3.12, -16.79, -17.21), (2.69, 2.44, 14.43),
             INK if j % 2 else COAL, (-34, -7 * j, 0), 8, 5)
    bill(bird, [(9.67, 14.13, 6, 6, INK), (13.1, 15.16, 7.13, 7.1, 0xC54813),
                (16.8, 15.88, 7.37, 7.47, FLAME), (21.77, 16.36, 6.71, 7.47, GOLD),
                (28, 15.85, 5.48, 6.77, 0xFFE10B), (33, 14.43, 4.37, 6.44, GOLD),
                (36.77, 11.36, 2.82, 5.06, COAL), (38.21, 5.71, .36, 1.04, INK)])
    for s in BOTH:
        curve(bird, [(6.44 * s, 11, 12.63, .61), (6.41 * s, 11.88, 21, .54),
                     (4.83 * s, 11.88, 29.5, .48), (3.73 * s, 10.5, 33.81, .31)],
              BARK, 6, ref=(0, 1, 0))
    m.add(bird, rot=(5, -62, 0))


def elephant(m, ink):
    calf = Model()
    cloud, blue, navy = 0x8FBFCC, 0x719FBE, 0x45698F
    ball(calf, (0, -7.2, -4), (14.47, 12.57, 14.81), blue, n=15, rings=8)
    for s in BOTH:
        for k in BOTH:
            x, z = 8.78 * s, -3.14 + k * 8.71
            calf.rod((x, -22.44, z), (x, -9, z), 4.66, blue if k > 0 else navy, 11, 5.33)
            ball(calf, (x, -22.43, z), (4.81, 1.41, 4.76), navy)
            for j in (-1, 0, 1):
                bead(calf, (x + j * 2.21, -21.97, z + 4.34 - abs(j) * .83), (1.08, 1.47, .87), ICE)
        flap = Model()
        ball(flap, (0, 0, 0), (9.77, 13.72, 4.51), navy, n=13, rings=7)
        ball(flap, (0, .47, 1.56), (9.14, 13.1, 3.91), cloud, n=13, rings=7)
        ball(flap, (0, -.46, 2.77), (7.83, 11.13, 3.69), 0xD4AFC1, n=13, rings=7)
        for i in range(3):
            flap.rod((s * 2.99, 1.73, 6.33), (s * 6.42, i * 3 - 4.36, 5.44),
                     .39, 0xB7869D, 6, .08)
        calf.add(flap, (s * 15.82, 7.74, 1.4), (-8, -s * 23, -s * 17))
    curve(calf, [(0, -5, -17.86, 1.44), (0, -9.5, -22, 1.13), (3, -17.51, -22, .91)],
          blue, 7, ref=(1, 0, 0))
    ball(calf, (3.06, -18, -22), (1.82, 3.77, 1.68), navy)
    ball(calf, (0, 7.08, 7.4), (14.18, 13.82, 13.93), cloud, n=16, rings=9)
    for s in BOTH:
        eye(calf, (s * 7.14, 6.41, 18.53), 2.37)
        ball(calf, (s * 7.74, 10.64, 17.87), (2.89, .6, .88), navy, (0, 0, -s * 17))
        curve(calf, [(s * 6, .27, 15, 1.92), (s * 6.88, -3.72, 19.02, 1.33),
                     (s * 7.04, -4.64, 22.21, .72), (s * 7.02, -3.55, 24.21, .12)], IVORY, 7)
    curve(calf, [(0, 4.38, 17, 4.81), (0, -1.27, 20, 4.03), (1.3, -5.7, 24.26, 3.26),
                 (5.47, -6, 27.36, 2.81), (9.63, -2.37, 26.7, 2.38),
                 (9.77, 2.81, 24.54, 2.75)], blue, 11, ref=(1, 0, 0), streak=cloud)
    calf.rod((9.81, 2.44, 24.69), (9.8, 3.16, 24.42), 1.69, navy, 9)
    for j in range(3):
        ball(calf, (.21, 1.88 - j * 1.76, 22.91 + j * .76), (2.36, .29, .37), navy, n=7, rings=4)
    m.add(calf, rot=(9, -16, 0))


def giraffe(m, ink):
    calf = Model()
    yellow, brown = 0xFFDA65, 0x85432D
    ball(calf, (1, -10, 0), (11.77, 7.38, 7.86), yellow, n=13, rings=8)
    curve(calf, [(-6, -10, 0, 6.16), (-7.1, -.28, 0, 4.48), (-8.13, 11.84, 0, 3.59),
                    (-8.17, 18.28, 0, 3.78)], yellow, 11)
    for j in range(9):
        x = -3.88 - j * .31
        y = -2.11 + 2.74 * j
        calf.rod((x, y, 0), (x + 2.81, y + 2, 0), 1.61, brown, 6, .18)
    for s in BOTH:
        for j in range(5):
            bead(calf, (-6.42 - j * .36 + 1.13 * cos(j * 3.2), -.59 + j * 3.89,
                           s * (3.91 - j * .18)), (1.73, 1.61 + .36 * sin(j), .74), brown)
        for x, y, z in [(-5, -9, 6.51), (0, -5, 5.39), (1, -12, 7.23), (6, -8, 6.41), (9, -12, 4.95)]:
            ball(calf, (x, y, s * z), (2.27, 2.14, 1.09), brown, n=7, rings=4)
        for k in BOTH:
            x, z = 6.79 * k + 1.41, 4.51 * s
            calf.rod((x + s, -25.6, z), (x, -11, z), 1.58, yellow, 8, 2.71)
            calf.rod((x + s, -27.31, z), (x + s, -24.67, z), 2.08, NUT, 8, 1.63)
            bead(calf, (x + .47 * s, -17.38, z + s * 1.72), (1.39, 1.51, .89), brown)
    curve(calf, [(9, -9, 0, 1.17), (14.71, -12, 0, .93), (16.26, -17.46, -.44, .72)], yellow, 7)
    ball(calf, (16.45, -19.09, -.41), (1.58, 3.36, 1.61), brown)
    head = Model()
    ball(head, (0, 0, 0), (8.07, 7.14, 7.61), yellow, n=14, rings=8)
    ball(head, (0, -2.8, 6.27), (6.76, 4.61, 5.47), CREAM)
    for s in BOTH:
        pointed_ear(head, (s * 5, 2.39, -.54), 2.59, 6.82, yellow, TAN, -s * 56)
        eye(head, (s * 4.64, 1.18, 5.87), 1.58)
        bead(head, (s * 2.71, -2.1, 11.01), (.67, .93, .46), brown)
        head.rod((s * 3.14, 5.38, 0), (s * 3.97, 11.41, -.39), 1.08, yellow, 8)
        ball(head, (s * 3.97, 11.41, -.39), 1.89, brown, n=8, rings=5)
    calf.add(head, (-8.76, 19.04, 0), (0, -36, 0))
    m.add(calf, rot=(5, 21, 0))


def orca(m, ink):
    wave = Model()
    inkblue, midnight, sea, foam = 0x18162F, 0x2B3449, 0x327EAE, 0xA4D9F9
    # The spine follows a breach, with a wide melon, tapered tail stock
    # and a separate white jaw flowing into the ventral saddle.
    sections = [(-23, 7, 2.61, 3.43, -.51), (-20.45, 10, 5.43, 6.57, -.47),
                (-15.11, 13.17, 8.73, 9.11, -.41), (-8.1, 14.47, 9.56, 10.03, -.04),
                (0, 13.11, 9.21, 9.46, .32), (7.1, 9.4, 7.64, 7.71, .74),
                (11, 4.07, 5.62, 5.83, 1.23), (12.4, -2.44, 3.43, 4.12, 1.42),
                (12.41, -7.88, 2.41, 3.29, 1.59)]
    for j, (x, y, h, w, angle) in enumerate(sections):
        row = []
        for k in range(16):
            a = k * tau / 16
            row.append((x + h * cos(a) * sin(angle), y + h * cos(a) * cos(angle), w * sin(a)))
        if j:
            for k in range(16):
                color = midnight if k in (15, 0, 1, 2) else inkblue
                if (6 <= k <= 11 and j < 5) or (7 <= k <= 10 and j >= 5):
                    color = WHITE
                wave.face([prev[k - 1], prev[k], row[k], row[k - 1]], color)
        else:
            wave.face(row[::-1], inkblue)
        prev = row
    wave.face(row, midnight)
    curve(wave, [(-3, 19, 0, 4.74), (2.01, 24.77, 0, 3.04), (2.37, 32.72, .13, .23)],
          midnight, 8)
    for side in BOTH:
        ball(wave, (-12.16, 14.34, side * 9.32), (4.57, 2.33, .78), WHITE, (0, 0, 18))
        bead(wave, (-17.21, 10.99, side * 8.38), (.77, .78, .68), SILVER)
        curve(wave, [(-5, 10.73, side * 6.77, 4.23), (-2, 4.81, side * 12.18, 3.86),
                     (3, 2.23, side * 14.84, 1.36)], midnight, 8, ref=(1, 0, 0))
        curve(wave, [(12, -6.77, 0, 2.67), (12.87, -8.49, side * 7, 3.34),
                     (17.84, -7.69, side * 13, .22)], inkblue, 7, ref=(1, 0, 0))
    ball(wave, (0, -15.66, 0), (24.31, 4.12, 14.88), sea, n=17, rings=6)
    for row, z in enumerate([-5.11, .71, 5.72]):
        h = (28.6, 22.4, 16.8)[row]
        curve(wave, [(-18, -15, z, 2.74), (1.2, -14.61, z, 4.22), (16.1, -10, z, 5.91),
                     (23.72, 1.61, z, 3.76), (24.51, .55 * h, z - .43, 2.81),
                     (21, .8 * h, z - .62, 1.65), (15.74, h, z - .86, .46)],
              (OCEAN, sea, 0x69B7EF)[row], 8, streak=foam)
        for i in range(4):
            ball(wave, (15.32 + 2.62 * i, h - 4.32 * i, z + 1.31),
                 (1.41, 2.31, 1.61), foam if i % 2 else WHITE, (0, 0, 36), 7, 4)
    for j in range(20):
        a = j * tau / 20
        ball(wave, (18.6 * cos(a), -12 + 1.23 * sin(3.71 * j), 12 * sin(a)),
             (4.17, 2.47, 2.54), (foam, WHITE, 0x72B7E9)[j % 3], n=7, rings=4)
    for j in range(8):
        bead(wave, (16.4 + 8.86 * sin(2.6 * j), -6.4 + 3.86 * j, 6.27 + 2.73 * cos(j)),
             (1.07, 1.71, 1.11), ICE)
    m.add(wave, rot=(10, 14, 0))


def tire(m, pos, yaw):
    wheel = Model()
    wheel.ring((0, 0, 0), 7.64, 4.4, 5.23, COAL, 14)
    for i in range(12):
        a = tau * i / 12
        wheel.box((7.61 * sin(a), 7.61 * cos(a), 0), (2.83, .93, 5.53),
                  0x413B48, rot=(0, 0, -30 * i))
    wheel.rod((0, 0, -2.41), (0, 0, 2.14), 4.71, GREY, 12)
    wheel.rod((0, 0, 2.01), (0, 0, 2.67), 3.57, SLATE, 10)
    wheel.rod((0, 0, 2.46), (0, 0, 3.37), 1.86, SILVER, 8)
    m.add(wheel, pos, (0, yaw, 0))


def safari(m, ink):
    jeep = Model()
    olive, fern, khaki = 0x718B2D, 0x3E521D, 0xB1CA61
    jeep.box((0, -9.44, 0), (22.41, 4.36, 40.48), COAL, .81)
    jeep.box((0, -4.26, 0), (24, 7.64, 42), fern, 1.04)
    jeep.box((0, .5, 13.74), (20.32, 8.61, 15.46), olive, .77)
    jeep.box((0, 4.57, 13.73), (21.64, 1.66, 16.23), khaki, .42)
    jeep.box((0, -6.93, 22.67), (28.42, 3.44, 4.06), SLATE, .49)
    jeep.box((0, -.69, 21.57), (10.14, 8.21, .97), INK, .37)
    for i in range(-2, 3):
        jeep.box((1.97 * i, -.72, 22.16), (1.09, 7.1, .61), khaki)
    for s in BOTH:
        for k in BOTH:
            z = k * 13.94
            tire(jeep, (s * 12.39, -10.26, z), 90 * s)
            jeep.box((s * 12.21, -.88, z), (6.91, 1.94, 17.23), olive, .51)
        x = s * 7.59
        jeep.rod((x, .67, 21.19), (x, .67, 22.37), 2.79, SLATE, 10)
        jeep.rod((x, .67, 22.21), (x, .67, 22.86), 2.11, IVORY, 10)
        jeep.box((s * 11.26, 1.01, -7.26), (1.86, 6.72, 26.67), olive, .41)
        jeep.box((s * 12.11, 1.56, -.46), (.77, 4.73, 9.08), fern, .3)
        jeep.box((s * 12.47, 2.59, -2.64), (.63, .63, 2.44), GREY)
        jeep.box((s * 13.28, -7.49, .16), (4.14, 1.1, 11.1), SLATE)
        jeep.box((s * 5.49, 3, -3.44), (8.37, 3.11, 8.74), OAK, .83)
        jeep.box((s * 5.49, 6.51, -7), (8.61, 9.61, 3.56), TAN, .76, (-12, 0, 0))
        jeep.box((s * 11, 10.13, 5.57), (1.69, 11.67, 1.43), fern, .31, (-9, 0, 0))
        jeep.rod((s * 10.71, 7, 6), (s * 14.1, 8.74, 6), .53, SLATE, 6)
        jeep.box((s * 14.1, 9.23, 6), (3.36, 3.72, 1.37), INK, .44)
        jeep.box((s * 14.1, 9.23, 5.27), (2.73, 3.12, .34), ICE)
        jeep.box((s * 9.23, -2.89, -21.07), (3.14, 2.27, 1.34), RED)
    # Open windscreen, wheel and camp gear behind the seats.
    for y, z in [(5.23, 6.4), (15.7, 4.68)]:
        jeep.box((0, y, z), (23.14, 1.43, 1.62), olive, .29)
    jeep.box((0, 10.41, 5.56), (.78, 9.73, .71), SILVER, rot=(-9, 0, 0))
    wheel = Model()
    wheel.ring((0, 0, 0), 3.12, 2.51, .72, COAL, 12)
    wheel.box((0, 0, 0), (5.64, .69, .76), SLATE)
    jeep.add(wheel, (5.74, 6.54, .13), (31, 0, 0))
    jeep.rod((5.74, 2.11, 4.21), (5.74, 6.62, .12), .7, SLATE, 7)
    jeep.box((0, 1.14, -20.06), (22.4, 7.14, 2.22), fern, .49)
    tire(jeep, (0, .01, -23.71), 180)
    jeep.box((0, 5.19, -15), (19.24, 8.81, 8.44), OAK, .71)
    for s in BOTH:
        jeep.box((s * 5.76, 5.18, -15), (1.46, 9.01, 8.91), BARK)
        jeep.box((s * 5.76, 7.31, -19.62), (1.93, 1.62, .53), GOLD)
    hat = Model()
    hat.lathe([(0, 6.71), (1.14, 6.88), (1.43, 4.69), (2.74, 4.42), (4.68, 4.19), (5.51, 2.81)],
              [TAN, CREAM, BARK, TAN, CREAM], 12)
    jeep.add(hat, (-2.86, 9.24, -14.17), (1, 0, 6))
    for x in (3.72, 7.13):
        jeep.rod((x, 7.03, 10.46), (x, 7.03, 16.97), 1.11, COAL, 8, 1.83)
        jeep.rod((x, 7.03, 16.77), (x, 7.03, 17.21), 1.23, SKY, 8)
    jeep.box((5.41, 7.03, 13.73), (4.61, 1.42, 1.37), SLATE)
    m.add(jeep, rot=(18, -48, 0))


def build(m, index, ink):
    builders = (
        pup, kitten, bunny, hamster, parakeet,
        goldfish, chick, gecko, hedgehog, skunk,
        raccoon, seal, otter, puffin, panda,
        fox, flamingo, koala, peacock, capybara,
        toucan, elephant, giraffe, orca, safari,
    )
    builders[index](m, ink)
