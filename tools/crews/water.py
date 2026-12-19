def build_water(s):
    cycle = phase / (2 * pi)
    sea = "#138fd4"
    lake = "#1ab9cc"
    iron = "navy"

    def floor(c):
        box(0, 0, 0.02, 10.2, 3.24, 0.04, c)

    def water(c=sea):
        floor(c)
        for i in range(26):
            wave = phase + i * 1.4
            box(
                -4.75 + i * 0.38 + 0.12 * sin(wave),
                -1.46 + (i * 7 % 13) * 0.23,
                0.047,
                0.24 + 0.09 * (i % 3) + 0.12 * cos(wave),
                0.066,
                0.022,
                "aqua" if i % 3 else "cyan",
            )

    def flow(path, r=0.12, count=3, c="litB"):
        # Highlights run with the current and taper away at either end.
        for i in range(count):
            t = (cycle + i / count) % 1
            ball(*path(t), 0.012 + r * sin(pi * t), c)

    def rim(x, y, z, r, c, plane=False):
        for i in range(12):
            a = i * pi / 6
            if plane:
                box(x + r * cos(a), y, z + r * sin(a), r * 0.55, 0.12, 0.105, c, rot=pi / 2 - a)
            else:
                box(x + r * cos(a), y + r * sin(a), z, r * 0.55, 0.12, 0.11, c, yaw=a + pi / 2)

    def wheel(x, y, z, r=0.36, c="red"):
        cyl(x, y + 0.08, z, 0.12, 0.44, iron, axis="y")
        rim(x, y, z, r, c, True)
        # Half a turn per cycle. Matching brass grips meet at the loop.
        for a in (phase / 2, phase / 2 + pi / 2):
            box(x, y, z, r * 2, 0.1, 0.087, c, rot=-a)
        for d in (-r, r):
            ball(x + d * cos(phase / 2), y - 0.07, z + d * sin(phase / 2), 0.091, "yellow")
        cyl(x, y - 0.085, z, 0.085, 0.1, "silver", axis="y")

    def dial(x, y, z, r=0.32):
        cyl(x, y, z, r, 0.19, iron, axis="y")
        cyl(x, y - 0.1, z, r * 0.82, 0.04, "cream", axis="y")
        a = 0.8 + 0.94 * sin(phase)
        rod((x, y - 0.14, z), (x + 0.68 * r * cos(a), y - 0.14, z + 0.68 * r * sin(a)), 0.041, "red")

    def jet(x, y, z, d, h, dy=0):
        h *= 1 + 0.19 * sin(phase + x)

        def arc(t):
            return (x + d * t, y + dy * t, z + h * 4 * t * (1 - t) - z * 0.86 * t)

        pipe([arc(i / 10) for i in range(11)], 0.055, "litB")
        flow(arc, 0.086, 3, "white")
        for i in range(3):
            ball(
                x + d - 0.15 + 0.14 * i,
                y + dy + 0.11 * (i % 2),
                0.22 + 0.16 * sin(phase + i * 2),
                0.085,
                "aqua",
            )

    def pump(x, y, z=0):
        box(x, y, z + 0.17, 1.22, 0.88, 0.3, iron)
        cyl(x, y, z + 0.67, 0.54, 0.76, "blue", axis="y")
        for i in (-1, 1):
            cyl(x, y + 0.32 * i, z + 0.67, 0.56, 0.085, "steel", axis="y")
        wheel(x, y - 0.47, z + 0.67)
        dial(x, y - 0.1, z + 1.43, 0.29)

    def boardwalk(x, w=2.56):
        for i in range(9):
            box(x, -1.425 + i * 0.355, 0.22, w, 0.336, 0.24, "wood")
        for a in (-1, 1):
            for b in (-1, 1):
                cyl(x + a * (w / 2 - 0.18), b * 1.36, 0.33, 0.14, 0.54, "copper")

    def pine(x, y, h):
        cyl(x, y, h * 0.26, 0.095, h * 0.52, "wood")
        cone(x, y, h * 0.55, 0.34 * h, 0, h * 0.65, "pine", 8)
        cone(x, y, h * 0.79, 0.25 * h, 0, h * 0.59, "green", 8)

    def rail(x, y, w, z=0.35):
        for i in range(5):
            cyl(x - w / 2 + w * i / 4, y, z + 0.38, 0.047, 0.76, "yellow")
        for a in (0.36, 0.76):
            box(x, y, z + a, w + 0.12, 0.085, 0.085, "amber")

    # The front plate sits just ahead of the tank wall, inside its actual
    # retaining lip. Keep the service lines at the sides or above the lip.
    def sight(style, z, w, h, shell, edging, depth=2.12, bolts=True):
        box(0, -1.11 + depth / 2, z, w + 0.43, depth, h + 0.39, shell, be=0.14)
        box(0, -1.118, z, w + 0.25, 0.13, h + 0.23, edging, be=0.055)
        box(0, -1.191, z, w + 0.09, 0.064, h + 0.085, "ink", be=0.026)
        if bolts:
            for a in (-1, 1):
                for b in (-1, 1):
                    cyl(a * (w / 2 + 0.073), -1.19, z + b * (h / 2 + 0.067), 0.043, 0.046, "silver", axis="y")
        panel(0, -1.235, z, w, h, style)

    def outlet(z=0, c="blue"):
        # The pump's riser is directly connected to the right-hand port.
        pipe([(1.49, -0.44, z + 0.86), (2.23, -0.44, z + 0.86), (2.23, -0.44, z + 0.54)], 0.16, c)
        cyl(1.83, -0.44, z + 0.86, 0.255, 0.11, "silver", axis="x")
        pump(2.25, -0.38, z)

    def valve(z=1.08, c="blue", handle="red"):
        pipe(
            [
                (1.48, -0.62, z),
                (2.23, -0.62, z),
                (2.23, -0.62, 0.29),
                (4.52, -0.62, 0.29),
                (4.52, 0.92, 0.29),
            ],
            0.177,
            c,
        )
        for x in (1.81, 4.19):
            cyl(x, -0.62, z if x < 2 else 0.29, 0.239, 0.102, "steel", axis="x")
        wheel(2.23, -0.95, z, 0.4, handle)

    if s == 0:
        # A glass on the desk has become a graduated siphon jar.
        floor("wood")
        for i in range(7):
            box(0, -1.42 + 0.46 * i, 0.044, 10.2, 0.025, 0.009, "copper")
        for x in (-4.47, -3.32, -2.17):
            for y in (-0.71, 0.56):
                box(x, y, 0.3, 1.12, 1.24, 0.48, "ink", be=0.098)
                box(x, y, 0.59, 1.09, 1.09, 0.23, "slate", be=0.09)
                box(x, y, 0.71, 0.39, 0.095, 0.028, "white")
        cyl(-3.41, 0.11, 1.57, 0.85, 1.76, "red", 24)
        cyl(-3.41, 0.11, 2.47, 0.81, 0.065, "cream", 24)
        cyl(-3.41, 0.11, 2.51, 0.69, 0.023, "#603824", 24)
        rim(-4.19, 0.1, 1.63, 0.48, "red", True)
        for k in (-1, 1):
            flow(
                lambda t: (-3.41 + 0.29 * k + 0.095 * sin(phase + 6 * t), 0.13, 2.53 + 0.75 * t),
                0.074,
                2,
                "white",
            )
        box(0, 0, 0.135, 3.93, 2.72, 0.2, "cream", be=0.095)
        sight("glass", 1.48, 2.78, 2.02, "aqua", "white", bolts=False)
        for z in (0.324, 2.64):
            box(0, -0.045, z, 3.34, 2.32, 0.142, "cyan", be=0.065)
        for i in range(3):
            box(
                -0.95 + 0.64 * i,
                0.19,
                2.74 + 0.075 * sin(phase + 2 * i),
                0.57,
                0.58,
                0.31,
                "aqua",
                be=0.1,
                yaw=0.5 * i,
                rot=0.21 * sin(phase + i),
            )
        pipe(
            [
                (0.67, 0.42, 2.57),
                (0.67, 0.42, 3.14),
                (0.89, 0.42, 3.35),
                (1.99, 0.42, 3.35),
                (2.24, 0.42, 3.07),
                (2.24, 0.42, 0.67),
                (2.24, -0.39, 0.67),
            ],
            0.147,
            iron,
        )
        for i in range(4):
            cyl(2.24, 0.42, 1.64 + 0.3 * i, 0.159, 0.12, "cyan")
        flow(lambda t: (0.91 + 1.1 * t, 0.34, 3.35), 0.145, 2)
        flow(lambda t: (2.24, 0.32, 3.07 - 1.6 * t), 0.16, 2)
        pump(2.25, -0.38, 0.04)
        worker(3.27, -0.67, 0.05, -1, "work", 1.15, 0, "cap")
        box(4.52, 0.92, 0.39, 1, 0.99, 0.64, "cream", be=0.14)
        pipe(
            [
                (4.46, 0.45, 0.41),
                (4.46, -0.75, 0.19),
                (3.98, -1.29, 0.15),
                (2.29, -1.29, 0.15),
                (2.29, -0.78, 0.21),
            ],
            0.094,
            "white",
        )

    elif s == 1:
        # The second supply line runs out of the toilet and into the tub.
        floor("white")
        for i in range(14):
            for j in range(4):
                box(
                    -4.71 + 0.725 * i,
                    1.49,
                    0.447 + 0.85 * j,
                    0.7,
                    0.19,
                    0.825,
                    "aqua" if (i + j) % 2 else "#84c3d5",
                )
        for x in (-1.35, 1.35):
            ball(x, -0.8, 0.239, 0.206, "copper")
        sight("tub", 1.412, 3.04, 1.75, "white", "aqua", bolts=False)
        box(0, -0.045, 2.464, 3.84, 2.44, 0.243, "white", be=0.113)
        box(0, -0.02, 2.578, 3.39, 1.96, 0.05, "cyan")
        pipe([(-1.38, 1, 2.46), (-1.38, 1, 3.36), (-1.38, 0.02, 3.36), (-1.38, 0.02, 3.17)], 0.113, "silver")
        cyl(-1.38, 0.02, 2.88, 0.096 + 0.025 * sin(phase), 0.63, "litB")
        for i in range(5):
            a = phase + i * 2 * pi / 5
            ball(-1.38 + 0.27 * cos(a), 0.02 + 0.24 * sin(a), 2.62 + 0.13 * abs(sin(a)), 0.078, "aqua")
        for d in (-1, 1):
            cyl(0.18 + 0.48 * d, 0.86, 2.7, 0.17, 0.27, "red" if d == 1 else "blue")
        # Rubber duck.
        duck = 2.76 + 0.06 * sin(phase)
        ball(0.91, -0.28, duck, 0.286, "yellow")
        ball(0.71, -0.31, duck + 0.28, 0.203, "yellow")
        ball(0.64, -0.485, duck + 0.32, 0.033, "ink")
        box(0.49, -0.34, duck + 0.235, 0.24, 0.204, 0.084, "amber")
        box(-3.39, 0.99, 1.33, 1.28, 0.62, 1.3, "white", be=0.13)
        box(-3.39, 0.99, 2, 1.39, 0.75, 0.14, "cream")
        cone(-3.39, 0.31, 0.61, 0.43, 0.78, 1.13, "white")
        rim(-3.39, 0.31, 1.2, 0.7, "cream")
        cyl(-3.39, 0.31, 1.17, 0.62, 0.045, "cyan")
        for i in range(4):
            a = i * pi / 2 - phase
            box(
                -3.39 + 0.37 * cos(a),
                0.31 + 0.37 * sin(a),
                1.21,
                0.23,
                0.104,
                0.051,
                "white",
                yaw=a + pi / 2,
            )
        pipe(
            [
                (-3.39, 0.3, 1.22),
                (-3.43, -0.61, 1.42),
                (-3.33, -0.86, 0.24),
                (-1.62, -0.86, 0.24),
                (-1.62, -0.86, 0.85),
            ],
            0.115,
            "blue",
        )
        flow(lambda t: (-3.31 + 1.66 * t, -0.94, 0.24), 0.118)
        valve(1.21, "silver", "blue")
        worker(3.19, -0.91, 0.05, -1, "wrench", 1.11, 2, "cap")
        for i in range(3):
            box(4.25, 1.12, 0.26 + 0.4 * i, 1.48, 0.51, 0.36, ("white", "blue", "cream")[i], be=0.115)

    elif s in (2, 4):
        floor("#78b958")
        for i in range(20):
            x = -4.77 + 0.5 * i
            h = 2.68 if s == 2 else 1.28
            box(x, 1.43, h * 0.5, 0.455, 0.15, h, "wood" if s == 2 else "cream")
            if s == 4:
                cone(x, 1.43, h + 0.12, 0.26, 0, 0.27, "white", 4)
            else:
                cyl(x, 1.33, 2.36, 0.046, 0.043, "ink", axis="y")
        for x in (-4.61, -4.16, 4.12, 4.58):
            ball(x, 0.98, 0.42, 0.57, "pine")
            for i in range(3):
                ball(x - 0.22 + 0.21 * i, 0.5, 0.68 - 0.19 * (i % 2), 0.113, "pink" if i % 2 else "yellow")
        if s == 2:
            # Slatted rain barrel. Brass hoops cradle its curved staves.
            sight("barrel", 1.395, 2.65, 1.96, "wood", "copper")
            for a in (-1, 1):
                for i in range(2):
                    box(a * (1.54 + 0.153 * i), -0.84, 1.41, 0.145, 0.53, 2.55, "wood" if i else "copper")
            for z in (0.24, 2.57):
                box(0, -0.03, z, 3.63, 2.37, 0.16, "navy", be=0.06)
            box(0, 0.01, 2.66, 3.27, 1.86, 0.054, "cyan")
            cyl(-3.24, 0.74, 1.52, 1.08, 0.52, "slate", axis="y")
            for r in (0.38, 0.56, 0.74, 0.92):
                rim(-3.24, 0.4, 1.52, r, "green", True)
            wheel(-3.24, 0.21, 1.52, 0.34, "amber")
            pipe(
                [
                    (-4.14, 0.35, 1.56),
                    (-4.38, -0.05, 0.46),
                    (-3.86, -0.67, 0.18),
                    (-2.34, -0.8, 0.18),
                    (-2.08, -0.81, 0.47),
                    (-2.08, -0.81, 2.46),
                ],
                0.119,
                "green",
            )
            rod((-2.08, -0.81, 2.42), (-1.86, -0.64, 2.81), 0.148, "yellow")

            def hose(t):
                return (
                    -1.86 + 1.43 * t,
                    -0.64 + 0.57 * t,
                    2.81 - 0.14 * t + (1.49 + 0.68 * sin(phase)) * t * (1 - t),
                )

            pipe([hose(i / 10) for i in range(11)], 0.083, "litB")
            flow(hose, 0.117, 2, "white")
            valve(1.14, "green", "amber")
            worker(3.16, -0.77, 0.055, -1, "work", 1.08, 1, "hair")
        else:
            sight("sprinkler", 1.32, 2.91, 1.79, "pine", "mint")
            for z in (0.235, 2.39):
                box(0, -0.17, z, 3.61, 2.22, 0.199, "green", be=0.078)
            for x in (-1.51, 1.51):
                pipe(
                    [
                        (x, 0.5, 2.07),
                        (x, 0.5, 2.87),
                        (x * 0.87, 0.5, 3.01),
                        (x * 0.51, 0.5, 3.01),
                        (x * 0.45, 0.5, 2.34),
                    ],
                    0.104,
                    "silver",
                )
            dial(0, -0.42, 2.76, 0.34)
            for x, h in ((-3.34, 1.55), (3.55, 2.29)):
                cyl(x, 0.25, h / 2, 0.17, h, "steel")
                cyl(x, 0.25, 0.21, 0.39, 0.31, "blue")
                turn = 0.82 * sin(phase if x < 0 else phase + pi)
                box(x, 0.25, h, 1.14, 0.23, 0.19, "amber", yaw=turn)
                for a in (-1, 1):
                    px, py = x + a * 0.49 * cos(turn), 0.25 + a * 0.49 * sin(turn)
                    cyl(px, py, h + 0.12, 0.119, 0.24, "navy")
                    jet(
                        px,
                        py,
                        h + 0.24,
                        a * 0.68 * cos(turn),
                        1.29 if x < 0 else 0.94,
                        a * 0.68 * sin(turn),
                    )
            pipe([(-3.34, 0.25, 0.19), (-3.34, -0.89, 0.19), (-1.49, -0.89, 0.19)], 0.14, "blue")
            valve(1.04, "blue")
            worker(3.14, -0.88, 0.06, -1, "point", 1.14, 3, "cap")

    elif s == 3:
        # A cut through Gary's blue-tiled pool wall.
        water(lake)
        box(3.38, 0, 0.215, 3.4, 3.24, 0.35, "cream")
        sight("pool", 1.19, 3.15, 1.64, "white", "cyan", bolts=False)
        for i in range(11):
            for z in (0.18, 2.22):
                box(-1.65 + 0.33 * i, -1.115, z, 0.31, 0.17, 0.245, "blue" if i % 2 else "aqua")
        box(0, -0.04, 2.31, 3.84, 2.33, 0.16, "cream")
        for x in (-4.63, -4.07):
            pipe(
                [(x, 0.9, 0.06), (x, 0.9, 1.13), (x, 1.18, 1.36), (x, 1.4, 1.25), (x, 1.4, 0.14)],
                0.081,
                "silver",
            )
        for z in (0.32, 0.64, 0.96):
            box(-4.35, 0.9, z, 0.61, 0.14, 0.075, "white")
        # The whole flamingo rocks around its buoyant middle.
        roll = 0.135 * sin(phase)

        def bob(x, y, z):
            dx, dz = x + 1.77, z - 0.31
            return (
                -3.01 + dx * cos(roll) - dz * sin(roll) + 0.08 * sin(phase),
                y,
                0.31 + 0.078 * sin(phase) + dx * sin(roll) + dz * cos(roll),
            )

        for i in range(12):
            a = i * pi / 6
            ball(*bob(-1.77 + 0.72 * cos(a), -0.34 + 0.72 * sin(a), 0.31), 0.31, "pink")
        pipe(
            [
                bob(*p)
                for p in [
                    (-2.42, -0.45, 0.32),
                    (-2.42, -0.45, 1.14),
                    (-2.24, -0.45, 1.57),
                    (-1.99, -0.45, 1.57),
                ]
            ],
            0.182,
            "pink",
        )
        ball(*bob(-1.97, -0.45, 1.55), 0.335, "pink")
        ball(*bob(-1.91, -0.755, 1.61), 0.06, "ink")
        box(*bob(-1.59, -0.45, 1.47), 0.36, 0.34, 0.22, "yellow", rot=-roll)
        box(*bob(-1.38, -0.45, 1.42), 0.14, 0.32, 0.2, "ink", rot=-roll)
        for x in (-1.93, 1.93):
            cyl(x, 1.14, 1.72, 0.062, 3.36, "white")
        for i in range(9):
            x = -1.84 + 0.46 * i
            box(
                x,
                1.14,
                3.29 - 0.35 * sin(i * pi / 8),
                0.276,
                0.05,
                0.37,
                "yellow" if i % 2 else "pink",
                tilt=0.44 * sin(phase - 0.54 * i),
            )
        outlet(0.39)
        worker(3.24, -0.63, 0.39, -1, "wrench", 1.07, 1, "cap")

    elif s == 5:
        # The elevated town tank feeds a brick pumping station.
        floor("pine")
        for i in range(12):
            box(-4.67 + 0.85 * i, -0.4, 0.09, 0.81, 2.4, 0.104, "steel")
        for x in (-4.49, 4.44):
            pine(x, 1.06, 1.58)
        for a in (-1, 1):
            for b in (-1, 1):
                rod(
                    (-3.11 + 0.98 * a, 0.32 + 0.76 * b, 0.04),
                    (-3.11 + 0.7 * a, 0.32 + 0.56 * b, 2.25),
                    0.105,
                    iron,
                )
            rod((-3.11 + 0.91 * a, -0.42, 0.35), (-3.11 - 0.7 * a, -0.29, 1.97), 0.065, "silver")
        cone(-3.11, 0.32, 2.06, 0.31, 1.14, 0.58, "blue")
        cyl(-3.11, 0.32, 2.77, 1.14, 1.01, "blue")
        for z in (2.31, 3.22):
            cyl(-3.11, 0.32, z, 1.2, 0.119, "aqua")
        cone(-3.11, 0.32, 3.43, 1.28, 0.14, 0.37, "navy")
        cyl(-3.11, 0.32, 3.6, 0.11, 0.17, "yellow")
        glyph(2, -3.11, -0.845, 2.79, 0.76)
        pipe(
            [(-3.11, 0.32, 1.81), (-3.11, 0.32, 0.52), (-1.42, 0.32, 0.52), (-1.42, 0.32, 0.93)],
            0.156,
            "blue",
        )
        flow(lambda t: (-3.11, 0.19, 1.76 - 1.24 * t), 0.156, 2)
        flow(lambda t: (-3.11 + 1.67 * t, 0.19, 0.52), 0.156, 2)
        # The brick pump house exposes the water in the town main.
        sight("main", 1.43, 2.71, 1.88, "rust", "cream")
        for i in range(5):
            for d in (-1, 1):
                box(d * 1.63, -0.91, 0.44 + 0.437 * i, 0.32, 0.51, 0.406, "copper" if i % 2 else "rust")
        for d in (-1, 1):
            box(d * 0.87, -0.12, 2.82, 1.94, 2.4, 0.215, "slate", rot=d * 0.23)
        dial(0, -0.84, 2.82, 0.33)
        outlet(0.14)
        worker(3.29, -0.71, 0.14, -1, "wrench", 1.11, 2, "helmet")

    elif s in (6, 7, 9):
        water(lake if s == 6 else sea)
        boardwalk(3.28, 3.6)
        rail(3.19, 1.24, 3.11)
        outlet(0.34)
        worker(
            3.13 if s == 9 else 3.29, -0.79, 0.34, -1, "work", 1.04, s % 4, "beanie" if s != 6 else "helmet"
        )
        if s == 6:
            # Farm windpump over the reservoir.
            box(-3.57, 1.13, 0.2, 2.84, 0.85, 0.41, "green")
            pine(-4.58, 1.1, 1.18)
            for a in (-1, 1):
                rod((-3.18 + a * 0.8, 0.13, 0.07), (-3.18 + a * 0.14, 0.13, 2.46), 0.103, "wood")
                rod((-3.18 + a * 0.69, 0.13, 0.42), (-3.18 - a * 0.36, 0.13, 1.71), 0.051, "copper")
            for i in range(10):
                # Two blades per cycle preserve the alternating blade colors.
                a = i * pi / 5 + 0.4 * phase
                rod((-3.18, -0.1, 2.46), (-3.18 + 0.98 * cos(a), -0.1, 2.46 + 0.98 * sin(a)), 0.045, iron)
                box(
                    -3.18 + 0.83 * cos(a),
                    -0.16,
                    2.46 + 0.83 * sin(a),
                    0.68,
                    0.13,
                    0.31,
                    "silver" if i % 2 else "cream",
                    rot=-a,
                )
            cyl(-3.18, -0.29, 2.46, 0.25, 0.23, "rust", axis="y")
            pipe([(-3.18, 0.15, 0.09), (-3.18, 0.15, 0.73), (-1.47, 0.15, 0.73)], 0.165, "blue")
            jet(-3.17, 0.12, 0.74, -0.98, 0.46)
            # Stock tank with galvanized hoops and a timber cradle.
            sight("trough", 1.26, 2.86, 1.73, "steel", "navy")
            for z in (0.29, 2.27):
                box(0, -0.08, z, 3.54, 2.29, 0.165, "silver", be=0.071)
            for a in (-1, 1):
                box(a * 1.58, -0.92, 1.13, 0.182, 0.48, 2.13, "wood")
            rail(0, 0.86, 2.76, 2.3)
        elif s == 7:
            x = -3.18
            cyl(x, 0.28, 0.34, 1.23, 0.63, "slate", 10)
            cone(x, 0.28, 1.54, 0.95, 0.68, 1.98, "rust", 12)
            for z, r in ((0.8, 0.94), (1.72, 0.82), (2.41, 0.78)):
                cyl(x, 0.28, z, r, 0.18, "cream", 12)
            for i in (-1, 0, 1):
                box(x + 0.53 * i, -0.56 + 0.19 * abs(i), 1.29, 0.23, 0.105, 0.44, "navy", yaw=0.66 * i)
            cyl(x, 0.28, 2.58, 0.98, 0.22, iron)
            cyl(x, 0.28, 2.99, 0.48, 0.65, "litA")
            # Lighthouse reflector and the illuminated lens turn together.
            for d in (-1, 1):
                box(
                    x + d * 0.5 * cos(phase),
                    0.28 + d * 0.5 * sin(phase),
                    2.99,
                    0.095,
                    0.54,
                    0.61,
                    "navy",
                    yaw=phase,
                )
            ball(x + 0.52 * sin(phase), 0.28 - 0.52 * cos(phase), 2.99, 0.19, "litW")
            for a in (-1, 1):
                cyl(x + 0.45 * a, 0.15, 2.99, 0.05, 0.67, iron)
            cone(x, 0.28, 3.47, 0.8, 0.13, 0.44, "red")
            pipe([(x, -0.38, 0.89), (x, -1.14, 0.89), (-1.61, -1.14, 0.89)], 0.18, "blue")
            for i in range(3):
                cyl(-2.94 + i * 0.43, -1.14, 0.89, 0.213, 0.083, "silver", axis="x")
            flow(lambda t: (x + 1.58 * t, -1.27, 0.89), 0.17, 2)
            sight("intake", 1.42, 2.86, 1.86, "navy", "copper")
            for z in (0.26, 2.54):
                box(0, -0.095, z, 3.59, 2.36, 0.23, "rust", be=0.095)
                for i in range(8):
                    cyl(-1.54 + 0.44 * i, -1.29, z, 0.063, 0.059, "cream", axis="y")
            for x in (-1, 0, 1):
                cyl(x, 0, 2.73, 0.29, 0.21, "steel")
                cyl(x, 0, 2.86, 0.35, 0.14, "copper")
        else:
            # The striped straw slides through an oversized ice cup lid.
            sight("cup", 1.35, 2.81, 1.86, "white", "red", bolts=False)
            for z, c in ((0.234, "blue"), (2.52, "red"), (2.67, "white")):
                box(0, -0.04, z, 3.51, 2.35, 0.149, c, be=0.061)
            for x in (-1.55, 1.55):
                box(x, -0.91, 1.34, 0.18, 0.26, 2.08, "red", rot=0.069 * x)
            pipe(
                [
                    (-3.28, -0.13, 0.09),
                    (-3.28, -0.13, 2.93),
                    (-2.94, -0.13, 3.16),
                    (-0.85, -0.13, 3.16),
                    (-0.85, 0.29, 3.16),
                    (-0.85, 0.29, 1.04),
                ],
                0.318,
                "white",
            )
            # March one stripe per revolution, following the bend.
            shift = (cycle + 0.5) % 1 - 0.5
            for i in range(6):
                cyl(-3.28, -0.13, 0.41 + 0.45 * (i + shift), 0.33, 0.2, "red")
            for i in range(5):
                cyl(-2.79 + 0.4 * (i + shift), -0.13, 3.16, 0.33, 0.18, "red", axis="x")
            for z in (1.78, 2.24, 2.7):
                cyl(-0.85, 0.29, z - 0.46 * shift, 0.33, 0.2, "blue")
            rim(-3.28, -0.13, 0.19, 0.7 + 0.11 * sin(phase), "aqua")
            rim(-3.28, -0.13, 0.15, 0.99 + 0.11 * sin(phase - 1.1), "cyan")
            box(-3.33, 1.16, 0.17, 2.06, 0.71, 0.32, "pine")
            for i in range(3):
                pine(-4.02 + 0.57 * i, 1.14, 0.99 + 0.28 * (i % 2))
            box(4.09, 0.59, 0.659, 0.8, 0.84, 0.646, "wood")
            worker(4.09, 0.59, 0.982, -1, "wave", 0.86, 1, "beanie")

    elif s == 8:
        water("#1588ae")
        box(-0.16, 0.124, 0.37, 8.81, 2.37, 0.62, "rust", be=0.23)
        box(-0.16, 0.12, 0.69, 9.31, 2.51, 0.15, "cream")
        box(-3.19, 0.64, 1.48, 2.43, 1.03, 1.41, "white")
        for i in range(4):
            box(-4.01 + 0.54 * i, 0.09, 1.74, 0.38, 0.09, 0.48, "navy")
        box(-3.19, 0.58, 2.21, 2.67, 1.38, 0.19, "red")
        for x in (-3.72, -2.79):
            cyl(x, 0.58, 2.78, 0.24, 1.42, iron)
            for z in (3.14, 3.45):
                cyl(x, 0.58, z, 0.303, 0.126, "amber")
        for i in range(10):
            a = i * pi / 5 - 0.4 * phase
            rod((-3.11, -1.29, 0.99), (-3.11 + cos(a), -1.29, 0.99 + sin(a)), 0.068, "rust")
            box(-3.11 + 0.91 * cos(a), -1.29, 0.99 + 0.91 * sin(a), 0.17, 0.47, 0.43, "red", rot=-a)
        cyl(-3.11, -1.41, 0.99, 0.27, 0.29, "yellow", axis="y")
        for i in range(6):
            t = (cycle + i / 6) % 1
            ball(-3.49 - 0.88 * t, -1.33, 0.066 + 0.41 * sin(pi * t), 0.03 + 0.1 * sin(pi * t), "aqua")
        sight("boiler", 1.79, 2.9, 1.67, "cream", "navy")
        box(0, -0.09, 2.83, 3.61, 2.42, 0.18, "red")
        box(0, 0.09, 3.14, 1.78, 1.17, 0.54, "white")
        for x in (-0.38, 0.38):
            box(x, -0.52, 3.16, 0.58, 0.09, 0.36, "aqua")
        box(0, 0.09, 3.45, 2.06, 1.3, 0.14, "red")
        outlet(0.77, "copper")
        worker(3.21, -0.65, 0.77, -1, "wrench", 1, 2, "cap")
        rail(3.47, 1.14, 1.8, 0.76)
        jet(4.11, -0.09, 1.07, 0.74, 0.61)

    elif s == 10:
        water("#1465a2")
        # Ice blocks glide under orange infrared melters.
        box(3.31, -0.04, 0.24, 3.51, 3.09, 0.44, "aqua", be=0.17)
        box(3.31, -0.04, 0.46, 3.45, 3.05, 0.18, "white", be=0.08)
        for i in range(4):
            x = -4.49 + 0.84 * i
            h = (1.6, 2.53, 1.54, 0.97)[i]
            cone(x, 1.05, h / 2, 0.59, 0.32, h, "cyan", 6)
            cone(x, 1.05, h, 0.37, 0.19, 0.51, "white", 6)
        box(-3.32, -0.61, 0.42, 3.46, 1.14, 0.27, iron)
        for i in range(11):
            cyl(-4.81 + 0.3 * i, -0.61, 0.57, 0.128, 1.11, "silver", axis="y")
        # A fresh berg rises onto the rollers as the previous block melts.
        for i in range(3):
            t = (i + 0.5 + cycle) % 3
            size = min(1, 2 * t, 2 * (3 - t))
            if size < 0.01:
                continue
            x = -4.89 + t * 1.06
            h = (1.56 - 0.43 * t) * size
            box(x, -0.57, 0.71 + h / 2, 0.88 * size, 0.88 * size, h, "aqua", be=0.11, yaw=0.12)
            box(x, -0.57, 0.69 + h, 0.87 * size, 0.84 * size, 0.17 * size, "white", be=0.061, yaw=0.12)
        for x in (-4.79, -1.84):
            box(x, 0.111, 1.84, 0.155, 0.18, 3.24, "amber")
        box(-3.31, -0.22, 3.49, 3.35, 1, 0.2, "yellow")
        for x in (-3.97, -2.64):
            cone(x, -0.56, 3.09, 0.59, 0.24, 0.62, "rust")
            cyl(x, -0.56, 2.78, 0.55, 0.13, "litA")
            for dx in (-0.24, 0.24):
                ball(x + dx, -0.61, 2.64, 0.115, "litA")
            flow(
                lambda t: (x + 0.16 * sin(phase + 4 * t), -0.64, 0.75 - x * 0.32 + 0.67 * t),
                0.103,
                2,
                "white",
            )
        # Meltwater enters the insulated catchment below the heated chute.
        sight("ice", 1.42, 2.72, 1.92, "blue", "aqua")
        for z in (0.26, 2.56):
            box(0, -0.09, z, 3.39, 2.39, 0.20, "white", be=0.082)
        for i in range(5):
            x = -1.32 + 0.66 * i
            cone(x, 0.01, 2.78, 0.31, 0.17, 0.29 + 0.23 * (i % 2), "aqua", 6)
        for d in (-1, 1):
            for z in (0.62, 2.19):
                box(d * 1.57, -1.1, z, 0.14, 0.27, 0.355, "yellow")
        outlet(0.55)
        worker(3.15, -0.8, 0.55, -1, "wrench", 1.05, 0, "beanie")
        box(4.1, 0.49, 0.89, 0.78, 0.74, 0.684, "aqua")
        worker(4.1, 0.49, 1.235, -1, "point", 0.88, 3, "beanie")

    elif s == 11:
        # A brass faucet planted in the Pacific seabed, with reef and bubbles.
        floor("#11628a")
        for i in range(18):
            box(-4.61 + 0.54 * i, 0.84, 0.13, 0.58, 1.32, 0.22 + 0.36 * (i % 3), "navy", be=0.11)
        for x, y, c in (
            (-4.62, 0.71, "pink"),
            (4.58, 0.96, "rust"),
            (-4.54, -1.08, "red"),
            (4.54, -0.96, "pink"),
        ):
            h = 1.72 if y > 0 else 0.66
            for d in (-1, 1):
                pipe(
                    [
                        (x, y, 0.14),
                        (x, y, h * 0.37),
                        (x + 0.32 * d, y, h * 0.54),
                        (x + 0.32 * d, y, h * 0.84),
                    ],
                    0.094,
                    c,
                )
            cyl(x, y, h * 0.51, 0.11, h, c)
        cyl(-3.92, 0, 0.28, 0.86, 0.46, "navy")
        cyl(-3.92, 0, 0.93, 0.43, 1.35, "copper")
        for z in (0.58, 1.29):
            cyl(-3.92, 0, z, 0.56, 0.17, "amber")
        pipe(
            [
                (-3.92, 0, 1.45),
                (-3.92, 0, 2.05),
                (-3.64, 0, 2.36),
                (-2.53, 0, 2.36),
                (-2.18, 0, 2.01),
                (-2.18, 0, 1.82),
            ],
            0.35,
            "amber",
        )
        cyl(-3.33, 0, 2.86, 0.16, 0.94, "steel")
        cyl(-2.18, 0, 1.81, 0.427, 0.26, "copper")
        wheel(-3.33, -0.18, 3.02, 0.55)
        for i in range(3):
            cyl(-2.18 + 0.19 * (i - 1), 0, 1.11, 0.077 + 0.018 * sin(phase + i), 1.19, "litB")
        flow(lambda t: (-2.18 + 0.14 * sin(7 * t), -0.061, 1.76 - 1.14 * t), 0.14, 3, "white")
        cyl(-2.18, 0, 0.36, 0.66, 0.42, "blue")
        cyl(-2.18, 0, 0.59, 0.6, 0.08, "aqua")
        pipe([(-2.18, 0, 0.28), (-2.18, -0.82, 0.28), (-1.49, -0.82, 0.28)], 0.155, "steel")
        sight("reef", 1.46, 2.72, 1.94, "copper", "amber")
        for z in (0.29, 2.61):
            box(0, -0.064, z, 3.47, 2.23, 0.25, "navy", be=0.099)
            for i in range(6):
                cyl(-1.46 + 0.58 * i, -1.21, z, 0.069, 0.081, "amber", axis="y")
        for x in (-0.85, 0.85):
            pipe(
                [(x - 0.32, 0, 2.72), (x - 0.32, 0, 3.11), (x + 0.32, 0, 3.11), (x + 0.32, 0, 2.72)],
                0.093,
                "copper",
            )
        valve(1.29, "copper", "red")
        worker(-3.28, -0.93, 0.05, -1, "wrench", 1.07, 2, "diver")
        worker(3.23, -0.78, 0.05, -1, "point", 1.03, 1, "diver")
        for i in range(7):
            t = (cycle + i / 7) % 1
            ball(
                3.68 + 0.37 * sin(15 * t + phase),
                -0.16,
                2.12 + 1.37 * t,
                0.032 + 0.119 * sin(pi * t),
                "aqua",
            )
        for x, z in ((-1.75, 3.12), (2.58, 2.84)):
            x += 0.13 * sin(phase + z)
            z += 0.17 * cos(phase + z)
            box(x, 1, z, 0.59, 0.23, 0.35, "yellow", be=0.11)
            box(x - 0.38, 1, z, 0.25, 0.15, 0.34, "red", rot=0.76, yaw=0.7 * sin(2 * phase))
            ball(x + 0.12, 0.872, z + 0.04, 0.048, "ink")

    else:
        # The last pocket of water under a glowing mantle. A suspended
        # casing pierces the rock between two sides of the service gallery.
        floor("#372237")
        for i in range(17):
            x = -4.71 + 0.59 * i
            h = (3.1, 2.22, 2.49, 1.55, 1.33, 2.12, 2.97, 3.21, 3.28, 2.75)[i % 10]
            cone(x, 1.1, h / 2, 0.49, 0.34, h, "#6c3540", 6)
            cone(x, 1.1, h + 0.04, 0.35, 0.14, 0.28, "rust", 6)
            box(x, 0.71, h * 0.72, 0.092, 0.09, h * 0.52, "litA", rot=0.14 * (-1) ** i)
            box(x, -1.37, 0.143, 0.55, 0.42, 0.25, "slate", be=0.066)
        cyl(-3.21, -0.21, 0.14, 1.13, 0.13, "litB")
        rim(-3.21, -0.21, 0.21, 1.13, "blue")
        for side in (-1, 1):
            rod((-3.21 + side * 1.37, 0.31, 0.06), (-3.21 + side * 0.42, 0.31, 3.42), 0.125, "yellow")
            rod((-3.21 + side * 1.02, 0.31, 1.12), (-3.21 - side * 0.68, 0.31, 2.67), 0.076, "rust")
        box(-3.21, 0.12, 3.49, 1.55, 1, 0.35, "amber")
        # The casing strokes vertically and sends coolant up into the header.
        lift = 0.18 * (1 - cos(phase))
        cyl(-3.21, -0.19, 2.11 + lift / 2, 0.213, 3.18 - lift, "steel")
        for i in range(6):
            cyl(-3.21, -0.19, 0.84 + i * 0.36 + lift, 0.283, 0.183, "blue" if i % 2 else "litB")
        cone(-3.21, -0.19, 0.47 + lift, 0.093, 0.38, 0.63, "silver")
        pipe(
            [(-3.21, -0.19, 3.31), (-2.65, -0.19, 3.31), (-0.49, 0.27, 3.31), (-0.49, 0.27, 1.39)],
            0.169,
            "cyan",
        )
        flow(lambda t: (-2.65 + 2.16 * t, -0.33 + 0.46 * t, 3.31), 0.15, 2)
        flow(lambda t: (-0.49, 0.14, 3.31 - 1.88 * t), 0.145, 2)
        sight("aquifer", 1.54, 2.93, 2.08, "slate", "yellow")
        for side in (-1, 1):
            x = side * 1.66
            cyl(x, -0.94, 1.56, 0.19, 2.57, "steel")
            for z in (0.39, 2.71):
                cyl(x, -0.94, z, 0.237, 0.285, "ink")
        for z in (0.274, 2.806):
            box(0, -0.02, z, 3.67, 2.26, 0.24, "ink")
            for i in range(10):
                box(-1.51 + 0.331 * i, -1.18, z, 0.175, 0.066, 0.22, "amber", rot=0.42)
        box(3.33, -0.13, 0.31, 3.43, 2.41, 0.41, "slate")
        outlet(0.51, "cyan")
        worker(3.29, -0.74, 0.51, -1, "work", 1.11, 3, "visor")
        worker(-4.13, -0.91, 0.04, 1, "wrench", 0.93, 1, "helmet")
        dial(0.68, -0.39, 3.12, 0.35)
        for x in (-3.95, -3.71, -2.55, -2.44):
            ball(x, -0.49, 0.54 + 0.28 * sin(x * 15 + phase), 0.102, "litB")
