def build_power(s):
    t = phase % (2 * pi)
    stroke = (1 - cos(t)) * 0.5

    def live_wire(points, r, c, offset=0):
        # A charge follows the actual lengths of the cable, even at elbows.
        pipe(points, r, c)
        spans = [sum((u - v) ** 2 for u, v in zip(a, b)) ** 0.5 for a, b in zip(points, points[1:])]
        for delay, width, color in [(1 / 12, 1.27, "litA"), (0, 1.76, "litW")]:
            u = (t / (2 * pi) + offset - delay) % 1
            d = sum(spans) * u
            for a, b, n in zip(points, points[1:], spans):
                if d < n:
                    size = r * width * min(1, 8 * u, 8 * (1 - u))
                    if size > r:
                        ball(*(v + (w - v) * d / n for v, w in zip(a, b)), size, color)
                    break
                d -= n

    def plume(x, y, z, height, wind, r, c, offset=0):
        # Staggered puffs swell on leaving the vent and dissipate at the top.
        for i in range(4):
            u = ((i + 0.3) / 4 + t / (4 * pi) + offset) % 1
            size = r * (0.46 + 0.7 * u) * min(1, 5 * (1 - u), 12 * u)
            if size > 0.014:
                ball(x + wind * u + 0.093 * sin(2 * pi * u + t), y + 0.08 * u, z + height * u, size, c)

    # The switch with the red handle follows the electricians from a desk
    # all the way to the engine room at the centre of the planet.
    def floor(c):
        box(0, 0, 0.02, 10.2, 3.2, 0.04, c)

    def bolt(x, y, z, w=0.8):
        box(x, y, z, w + 0.1, 0.08, w + 0.1, "ink", 0.04)
        glyph(0, x, y - 0.047, z, w)

    def dial(x, y, z, r):
        for d, f, c in [(0, 1, "ink"), (0.055, 0.86, "silver"), (0.105, 0.72, "white")]:
            cyl(x, y - d, z, r * f, 0.09, c, 24, "y")
        a = 0.63 - 1.48 * stroke + 0.12 * sin(2 * t)
        rod(
            (x, y - 0.16, z),
            (x + 0.62 * r * sin(a), y - 0.16, z + 0.62 * r * cos(a)),
            max(0.032, 0.078 * r),
            "red",
        )
        cyl(x, y - 0.18, z, r * 0.14, 0.06, "ink", 12, "y")

    def wheel(x, y, z, r):
        cyl(x, y + 0.13, z, 0.11, 0.39, "steel", 12, "y")
        for i in range(12):
            a = i * pi / 6 + 0.87 * sin(t)
            b = a + pi / 6
            p = (x + cos(a) * r, y, z + sin(a) * r)
            rod(p, (x + cos(b) * r, y, z + sin(b) * r), 0.052, "red")
            if i % 3 == 0:
                rod((x, y, z), p, 0.033, "red")
        cyl(x, y - 0.03, z, 0.097, 0.1, "silver", 12, "y")

    def lever(x, y, z, k=1):
        box(x, y, z, 0.53 * k, 0.14 * k, 0.73 * k, "ink", 0.038)
        # Swing the grip about a fixed pair of hinge pins.
        a = 0.92 - 1.28 * stroke
        hy, hz = y - k * (0.07 + 0.48 * cos(a)), z + k * (-0.18 + 0.48 * sin(a))
        for a in [-1, 1]:
            rod(
                (x + 0.17 * a * k, y - 0.07 * k, z - 0.18 * k),
                (x + 0.17 * a * k, hy, hz),
                0.047 * k,
                "silver",
            )
        cyl(x, hy, hz, 0.1 * k, 0.57 * k, "red", 12, "x")

    def desk(x, y, z=0.04):
        box(x, y, z + 0.45, 1.24, 0.69, 0.9, "slate")
        box(x, y - 0.35, z + 0.48, 1.05, 0.04, 0.61, "steel")
        for i in range(3):
            box(x, y - 0.38, z + 0.35 + 0.12 * i, 0.69, 0.04, 0.05, "ink")
        box(x, y, z + 0.96, 1.41, 0.83, 0.16, "amber")
        box(x, y + 0.23, z + 1.29, 1.25, 0.36, 0.55, "ink")
        for i, h in enumerate([0.2, 0.28, 0.15, 0.34, 0.24, 0.29]):
            h += 0.071 * sin(2 * t - 0.86 * i)
            box(x - 0.48 + 0.11 * i, y + 0.039, z + 1.11 + h * 0.5, 0.067, 0.03, h, "litB")
        dial(x + 0.34, y + 0.044, z + 1.28, 0.207)
        for i, c in enumerate(["red", "yellow", "litG"]):
            cyl(x - 0.43 + i * 0.2, y - 0.15, z + 1.08, 0.076, 0.1, c)
        a = 0.25 - 0.95 * stroke
        grip = (x + 0.39 + 0.36 * sin(a), y - 0.26, z + 1 + 0.36 * cos(a))
        rod((x + 0.39, y - 0.12, z + 1), grip, 0.033, "silver")
        ball(*grip, 0.084, "red")

    def stripes(x, y, z, n):
        for i in range(n):
            box(x + (i - (n - 1) / 2) * 0.32, y, z, 0.17, 0.035, 0.23, "ink", 0.004, rot=-0.42)

    def rail(x, y, z, w):
        for dx in [-w / 2, 0, w / 2]:
            cyl(x + dx, y, z + 0.38, 0.041, 0.76, "amber")
        for h in [0.33, 0.76]:
            rod((x - w / 2, y, z + h), (x + w / 2, y, z + h), 0.043, "yellow")

    def insulator(x, y, z, lag=0):
        cyl(x, y, z + 0.31, 0.077, 0.62, "ink")
        for j in range(4):
            cyl(
                x,
                y,
                z + 0.1 + j * 0.125,
                0.16,
                0.074,
                "litA" if cos(t - lag - 0.75 * j) > 0.55 else "aqua",
                12,
            )
        cyl(x, y, z + 0.59, 0.115, 0.1, "copper")

    def tiles(c="steel"):
        floor("ink")
        for a in range(10):
            for b in range(3):
                box((a - 4.5) * 1.02, (b - 1) * 1.065, 0.046, 1, 1.045, 0.04, c, 0.008)

    def fan(x, y, z, r):
        cyl(x, y, z, r, 0.23, "steel", 24, "y")
        cyl(x, y - 0.12, z, r * 0.9, 0.07, "ink", 24, "y")
        for j in range(8):
            # Half a turn per loop, with two opposed steel blades so the
            # direction stays legible at twelve frames.
            a = j * pi / 4 + t * 0.5
            box(
                x + 0.49 * r * cos(a),
                y - 0.17,
                z + 0.49 * r * sin(a),
                0.66 * r,
                0.065,
                0.19 * r,
                "steel" if j % 4 == 0 else "slate",
                rot=-a + 0.39,
            )
        cyl(x, y - 0.22, z, r * 0.25, 0.12, "amber", 16, "y")

    def case(x, y, z=0.04):
        box(x, y, z + 0.21, 0.89, 0.49, 0.42, "red", 0.048)
        box(x, y, z + 0.28, 0.91, 0.51, 0.07, "ink")
        box(x, y - 0.27, z + 0.28, 0.13, 0.035, 0.15, "silver")
        pipe(
            [
                (x - 0.15, y, z + 0.41),
                (x - 0.15, y, z + 0.55),
                (x + 0.15, y, z + 0.55),
                (x + 0.15, y, z + 0.41),
            ],
            0.034,
            "ink",
        )

    def meter(x, y, z, w, h, style, trim, rim, studs=True):
        # y is the front of the load-bearing enclosure. The inset gasket
        # stands just proud of the trim, leaving a clear face for the digits.
        box(x, y - 0.035, z, w + 0.44, 0.162, h + 0.43, trim, 0.072)
        box(x, y - 0.124, z, w + 0.19, 0.063, h + 0.17, rim, 0.028)
        if studs:
            for a in (-1, 1):
                for b in (-1, 1):
                    cyl(
                        x + a * (w / 2 + 0.153),
                        y - 0.125,
                        z + b * (h / 2 + 0.14),
                        0.038,
                        0.032,
                        "silver",
                        8,
                        "y",
                    )
        panel(x, y - 0.164, z, w, h, style)

    def lamps(x, y, z, n):
        for i in range(n):
            c = "litG" if i / n < 0.72 - 0.29 * cos(t) else "ink"
            cyl(x + 0.23 * (i - (n - 1) / 2), y, z, 0.072, 0.054, c, 12, "y")

    def socket(x, y, z):
        cyl(x, y, z, 0.474, 0.134, "slate", 20, "y")
        cyl(x, y - 0.075, z, 0.401, 0.071, "cream", 20, "y")
        for dx in (-0.137, 0.137):
            box(x + dx, y - 0.115, z + 0.093, 0.088, 0.04, 0.242, "ink")
        cyl(x, y - 0.128, z - 0.163, 0.074, 0.041, "ink", 12, "y")

    if s == 0:  # The wattmeter is sunk into the USB-C brick itself.
        floor("#ca8552")
        for i in range(5):
            box(0, -1.33 + i * 0.664, 0.043, 10.17, 0.021, 0.012, "wood")
        box(-0.35, 0.485, 1.31, 5.86, 1.85, 2.54, "white", 0.19)
        box(-0.35, -0.443, 1.33, 5.45, 0.036, 2.14, "cream", 0.12)
        meter(-0.48, -0.468, 1.43, 3.52, 1.51, "charger", "silver", "ink", False)
        bolt(-2.78, -0.472, 1.42, 0.643)
        lamps(-0.46, -0.496, 0.357, 6)
        for x in [-1.32, 0.29]:
            box(x, 0.44, 3.057, 0.33, 0.49, 1.02, "silver", 0.053)
            cyl(x, 0.184, 3.33, 0.086, 0.031, "slate", 12, "y")
        pull = 0.16 * stroke
        box(1.997, -0.497, 1.32, 0.532, 0.14, 1.28, "silver", 0.068)
        box(1.997, -0.58, 1.32, 0.35, 0.12, 0.95, "ink", 0.08)
        box(1.997, -0.656, 1.32, 0.265, 0.33, 0.74, "silver")
        box(1.997, -0.804 - pull, 1.32, 0.43, 0.46, 0.933, "white", 0.087)
        box(1.997, -1.077 - pull, 1.32, 0.283, 0.18, 0.46, "bone", 0.068)
        live_wire(
            [
                (2, -1.111 - pull, 1.32),
                (2, -1.31 - pull, 1.02),
                (2.27, -1.385, 0.24),
                (4.34, -1.37, 0.18),
                (4.78, -1.06, 0.29),
                (4.78, 0.12, 1.12),
                (4.48, 0.69, 1.12),
            ],
            0.115,
            "white",
        )
        box(4.05, 1.09, 0.685, 2.07, 0.936, 1.28, "slate", 0.09)
        box(4.05, 1.09, 1.39, 2.08, 0.983, 0.16, "silver")
        for j in range(7):
            box(3.35 + j * 0.188, 0.61, 0.67, 0.098, 0.036, 0.61, "ink")
        for j in range(2):
            press = 0.16 * max(0, sin(t) * (-1) ** j) ** 2
            box(3.55 + 0.97 * j, 1.09, 1.66 - press, 0.851, 0.757, 0.41, "ink", 0.075)
            box(3.55 + 0.97 * j, 1.09, 1.87 - press, 0.35, 0.09, 0.021, "white")
        for x in [-4.62, -3.84]:
            cyl(x, 0.71, 0.804, 0.316, 1.49, "navy")
            cyl(x, 0.71, 1.54, 0.321, 0.12, "silver")
            cyl(x, 0.71, 1.69, 0.122, 0.185, "copper")
        case(-4.15, -0.8)
        worker(2.974, -0.839, 0.046, -1, "work", 1.21, 1, "cap")

    elif s == 1:  # Daisy-chained strips. A rocker and two outlets flank the live meter.
        floor("wood")
        box(0, 1.49, 1.77, 10.2, 0.212, 3.54, "#91b7ba")
        for i in range(19):
            box(-4.95 + i * 0.55, 1.37, 1.81, 0.067, 0.035, 3.39, "#80a4ad")
        box(0, 1.27, 0.32, 10.2, 0.219, 0.58, "cream")
        box(0, 1.141, 0.59, 10.2, 0.08, 0.12, "white")
        box(0.18, 0.569, 1.489, 6.59, 1.29, 2.7, "white", 0.174)
        box(0.18, -0.093, 1.494, 6.25, 0.064, 2.414, "cream", 0.09)
        meter(0.176, -0.14, 1.62, 3.47, 1.45, "outlet", "amber", "ink", False)
        lamps(0.18, -0.152, 0.447, 5)
        box(-4.116, 0.61, 1.558, 1.414, 1.071, 3.046, "amber", 0.145)
        for x, y in [(-4.116, 0.055), (-2.383, -0.137), (2.751, -0.137)]:
            for z in [0.922, 2.078]:
                socket(x, y, z)
        for x, y, z in [(-4.116, 0.055, 0.922), (-2.383, -0.137, 2.078)]:
            cyl(x, y - 0.333, z, 0.38, 0.47, "white", 18, "y")
            cyl(x, y - 0.63, z, 0.191, 0.236, "bone", 12, "y")
        live_wire(
            [
                (-4.116, -0.585, 0.922),
                (-4.116, -0.985, 0.42),
                (-3.85, -1.14, 0.186),
                (-2.721, -1.14, 0.186),
                (-2.383, -0.952, 0.48),
                (-2.383, -0.853, 2.078),
            ],
            0.119,
            "ink",
            0.5,
        )
        live_wire(
            [
                (-4.11, 0.709, 3.05),
                (-4.11, 0.709, 3.273),
                (-3.83, 0.709, 3.47),
                (3.95, 0.709, 3.47),
                (4.4, 0.709, 3.19),
                (4.4, 0.709, 0.48),
                (3.2, 0.709, 0.48),
            ],
            0.109,
            "ink",
        )
        for x, y, z in [(-4.116, 0.04, 2.8), (2.751, -0.316, 0.926)]:
            box(x, y, z, 0.733, 0.13, 0.474, "ink")
            a = -0.27 + 0.73 * stroke
            box(x, y - 0.112, z, 0.587, 0.15, 0.358, "red" if a < 0.23 else "litA", tilt=a)
            box(
                x,
                y - 0.218 - 0.087 * sin(a),
                z + 0.09 * cos(a) - 0.096 * sin(a),
                0.275,
                0.038,
                0.06,
                "litW",
                tilt=a,
            )
        case(4.422, -1.03)
        worker(3.593, -0.692, 0.055, -1, "wrench", 1.169, 2, "beanie")

    elif s == 2:  # Basement breaker box with the cover swung open
        tiles("#8f928e")
        box(0, 1.48, 1.77, 10.2, 0.22, 3.51, "#accfc1")
        for i in range(6):
            box(0, 1.358, 0.36 + i * 0.53, 10.17, 0.02, 0.033, "#7dada0")
            for j in range(5):
                box(j * 1.97 - 3.61 - (i % 2) * 0.72, 1.35, 0.61 + i * 0.53, 0.034, 0.024, 0.47, "#7dada0")
        box(-1.216, 0.63, 1.648, 6.82, 1.04, 2.94, "slate", 0.073)
        box(-3.36, 0.078, 1.686, 2.214, 0.112, 2.677, "ink")
        for r in range(4):
            for k in range(2):
                x, z = -3.875 + k * 1.018, 0.879 + r * 0.54
                flip = max(0, sin(t - r * 0.6 - k * 0.72)) ** 2
                box(x, -0.08, z, 0.89, 0.22, 0.45, "silver")
                box(
                    x,
                    -0.216,
                    z - 0.095 * flip,
                    0.57,
                    0.17,
                    0.21,
                    "red" if r == 0 and k else "slate",
                    tilt=0.18 - 0.66 * flip,
                )
                box(x - 0.36, -0.2, z, 0.092, 0.08, 0.15, "litA" if flip > 0.38 else "ink")
        box(-4.764, -0.421, 1.716, 0.161, 1.38, 2.956, "steel", yaw=-0.21)
        meter(-0.03, 0.098, 1.916, 3.538, 1.463, "breaker", "steel", "silver")
        for j in range(5):
            lever(-1.51 + 0.74 * j, 0.044, 0.662, 0.812)
        for i in range(3):
            pipe(
                [
                    (-2 + i * 0.447, 0.747, 3.085),
                    (-2 + i * 0.447, 0.747, 3.26 + i * 0.152),
                    (3.736 + i * 0.24, 0.747, 3.26 + i * 0.152),
                    (3.736 + i * 0.24, 0.747, 2.684),
                ],
                0.07,
                ["amber", "red", "ink"][i],
            )
        box(3.977, 0.74, 1.61, 1.614, 1.08, 2.58, "steel")
        dial(3.96, 0.186, 2.218, 0.739)
        lever(3.96, 0.177, 1.083, 1.27)
        worker(-2.667, -0.989, 0.074, 1, "work", 1.131, 0, "helmet")
        worker(2.822, -0.54, 0.074, 1, "point", 1.03, 3, "cap")
        case(-3.844, -1.032, 0.069)

    elif s == 3:  # The readout replaces the generator's control fascia.
        floor("#8eb264")
        for j in range(21):
            x = -4.834 + j * 0.484
            box(x, 1.426, 0.99, 0.441, 0.19, 1.89, "#bc8351")
            box(x, 1.426, 1.94, 0.306, 0.18, 0.306, "#bc8351", rot=0.7854)
        box(0, 1.297, 0.66, 10.18, 0.14, 0.232, "wood")
        box(-0.65, 0.178, 0.51, 7.49, 1.67, 0.29, "ink")
        for x in [-3.747, 2.29]:
            cyl(x, -0.53, 0.464, 0.434, 0.42, "black", 16, "y")
            cyl(x, -0.767, 0.464, 0.185, 0.071, "silver", 12, "y")
        box(-0.64, 0.178, 1.594, 7.287, 1.365, 1.859, "slate")
        fan(-3.218, -0.603, 1.547, 0.911)
        box(-0.53, 0.147, 2.75, 6.665, 1.49, 0.552, "red", 0.123)
        cyl(-2.741, 0.148, 3.102, 0.366, 0.161, "ink")
        for y in [-0.757, 0.962]:
            pipe(
                [
                    (-4.379, y, 0.629),
                    (-4.379, y, 2.937),
                    (-4.122, y, 3.16),
                    (2.839, y, 3.16),
                    (3.119, y, 2.923),
                    (3.119, y, 0.617),
                ],
                0.091,
                "ink",
            )
        box(0.358, -0.644, 1.582, 5.038, 0.383, 1.892, "amber")
        meter(-0.147, -0.854, 1.578, 3.486, 1.371, "generator", "red", "ink")
        dial(2.35, -0.863, 2.052, 0.392)
        lever(2.35, -0.873, 1.136, 1.04)
        pipe(
            [(-3.63, 0.538, 1.566), (-4.732, 0.538, 1.566), (-4.732, 0.538, 3.082), (-4.418, 0.538, 3.082)],
            0.117,
            "steel",
        )
        cyl(-4.732, 0.538, 2.384, 0.218, 1.144, "slate")
        plume(-4.4, 0.529, 3.12, 0.471, 0.71, 0.173, "#b0b5ae")
        case(4.375, -0.717)
        worker(3.358, -0.885, 0.047, -1, "work", 1.155, 3, "cap")

    elif s == 4:  # A roof under construction
        floor("rust")
        for j in range(4):
            for i in range(12):
                box(
                    -4.675 + 0.85 * i,
                    -1.22 + j * 0.81,
                    0.08,
                    0.83,
                    0.78,
                    0.11,
                    "#ce6945" if (i + j) % 3 else "#df8252",
                    0.026,
                    tilt=0.046,
                )
        # Panels lie on a steep rack. Draw their grid in the panel plane.
        a = 0.93

        def solar(x, h, w, d, c, off):
            box(
                x,
                0.33 + h * cos(a) - off * sin(a),
                1.47 + h * sin(a) + off * cos(a),
                w,
                d,
                0.069,
                c,
                0.012,
                tilt=a,
            )

        for x in [-4.214, -2.544]:
            solar(x, 0, 1.62, 3.03, "silver", 0)
            solar(x, 0, 1.45, 2.87, "#2451a5", 0.055)
            for h in [-0.93, 0, 0.93]:
                solar(x, h, 1.45, 0.044, "#92d6ff", 0.103)
            solar(x, 0, 0.039, 2.87, "aqua", 0.108)
            rod((x, 1.03, 0.13), (x, 1.03, 2.47), 0.076, "steel")
            # A slanting glint crosses both collectors, clipped to their rims.
            for j in range(8):
                h = (j - 3.5) * 0.35
                cx = -5.524 + 4.35 * t / (2 * pi) + 0.32 * h
                lo, hi = max(x - 0.715, cx - 0.168), min(x + 0.715, cx + 0.168)
                if hi - lo > 0.02:
                    solar((lo + hi) / 2, h, hi - lo, 0.345, "#6acbff", 0.089)
        box(4.387, 0.99, 1.59, 1.03, 0.99, 2.94, "rust")
        for j in range(6):
            box(4.387, 0.49, 0.45 + j * 0.45, 1.03, 0.033, 0.043, "bone")
            box(4.18 + (j % 2) * 0.39, 0.48, 0.68 + j * 0.45, 0.047, 0.035, 0.424, "bone")
        box(4.387, 0.99, 3.15, 1.29, 1.22, 0.23, "bone")
        cyl(4.387, 0.99, 3.44, 0.37, 0.39, "copper")
        cyl(4.387, 0.99, 3.601, 0.45, 0.1, "slate")
        live_wire(
            [(-4.214, -0.64, 0.339), (-4.214, -1.07, 0.28), (0.773, -1.07, 0.28), (0.773, -0.78, 0.71)],
            0.084,
            "ink",
        )
        # Weatherproof combiner and its ribbed heat sink.
        box(0.851, 0.32, 1.377, 4.883, 1.56, 2.448, "white", 0.131)
        box(0.851, -0.511, 1.376, 4.681, 0.178, 2.242, "amber", 0.069)
        meter(0.519, -0.624, 1.52, 3.363, 1.446, "solar", "white", "navy", False)
        lamps(0.519, -0.64, 0.475, 7)
        bolt(2.795, -0.622, 2.024, 0.535)
        lever(2.795, -0.641, 1.054)
        for i in range(13):
            box(-1.013 + i * 0.281, 0.39, 2.723, 0.12, 1.157, 0.309, "steel")
        worker(3.643, -0.709, 0.147, -1, "wrench", 1.149, 1, "helmet")

    elif s == 5:  # Finned municipal transformer
        tiles("#929b99")
        for x in [-4.752, 4.778]:
            box(x, 1.17, 1.549, 0.243, 0.282, 3.074, "slate")
            box(x, 1.17, 0.248, 0.553, 0.601, 0.4, "silver")
        box(0, 1.17, 3.118, 9.939, 0.38, 0.184, "amber")
        box(-0.92, 0.294, 1.236, 7.024, 1.427, 2.307, "#518284", 0.106)
        for i in range(12):
            box(-4.246 + i * 0.173, -0.516, 1.188, 0.098, 0.378, 1.792, "#82b6b1")
        box(-0.92, 0.294, 2.391, 7.301, 1.562, 0.178, "steel")
        meter(-0.208, -0.43, 1.365, 3.532, 1.486, "transformer", "#82b6b1", "copper")
        bolt(2.148, -0.485, 1.857, 0.553)
        lever(2.148, -0.527, 0.939)
        for i, x in enumerate([-3.413, -2.212, -1.012]):
            insulator(x, 0.12, 2.471, i * 1.71)
            live_wire(
                [
                    (x, 0.12, 3.087),
                    (x, 0.12, 3.467),
                    (1.717 + i * 0.604, 0.831, 3.467),
                    (1.717 + i * 0.604, 0.831, 3.163),
                ],
                0.059,
                ["red", "ink", "yellow"][i],
                i / 3,
            )
            cyl(1.717 + i * 0.604, 0.831, 3.129, 0.13, 0.226, "copper")
        desk(4.319, 0.344, 0.07)
        worker(3.04, -0.81, 0.07, -1, "point", 1.14, 2, "helmet")
        rail(-3.55, -1.397, 0.07, 2.618)

    elif s == 6:  # Turbine maintenance bay
        tiles()
        cyl(-4.449, 0.797, 1.51, 0.441, 2.908, "cream")
        for i in range(4):
            cyl(-4.449, 0.797, 0.784 + i * 0.643, 0.456, 0.325, "red")
        cyl(-4.449, 0.797, 3.047, 0.513, 0.196, "slate")
        plume(-4.449, 0.797, 3.107, 0.442, 0.857, 0.187, "silver")
        box(0.065, 0.466, 1.391, 5.552, 1.691, 2.642, "#758e99")
        for i in range(3):
            box(0.06, -0.433, 2.375 + i * 0.122, 4.872, 0.096, 0.068, "ink")
        box(0.065, 0.466, 2.762, 5.767, 1.769, 0.213, "amber")
        rail(0.048, -0.148, 2.873, 5.14)
        cyl(-2.938, -0.029, 1.273, 1.108, 1.514, "amber", 24, "y")
        fan(-2.938, -0.83, 1.273, 0.998)
        meter(0.193, -0.394, 1.343, 3.461, 1.452, "turbine", "amber", "slate")
        for i in range(2):
            pipe(
                [
                    (4.709 - i * 0.376, 0.869, 0.117),
                    (4.709 - i * 0.376, 0.869, 2.576 - i * 0.487),
                    (4.709 - i * 0.376, 0.014, 2.576 - i * 0.487),
                    (2.44, 0.014, 2.576 - i * 0.487),
                    (2.44, -0.652, 2.576 - i * 0.487),
                    (2.44, -0.652, 0.636),
                ],
                0.117,
                ["copper", "yellow"][i],
            )
        wheel(2.43, -0.982, 1.295, 0.414)
        worker(3.412, -0.916, 0.066, -1, "work", 1.138, 3, "helmet")
        worker(-4.095, -1.012, 0.066, 1, "wrench", 0.939, 0, "cap")

    elif s == 7:  # Ohio's three hyperboloid cooling towers
        floor("#70a795")
        for x, k in [(-3.871, 0.92), (3.898, 0.865), (0, 1.035)]:
            y = 0.68
            cyl(x, y, 0.28, 0.86 * k, 0.44, "slate")
            for h, r, u, b, c in [
                (0.39, 0.86, 0.61, 0.99, "cream"),
                (1.38, 0.61, 0.5, 0.75, "white"),
                (2.13, 0.5, 0.55, 0.49, "red"),
                (2.62, 0.55, 0.63, 0.277, "white"),
            ]:
                cone(x, y, (h + b / 2) * k, r * k, u * k, b * k, c, 20)
            cyl(x, y, 2.9 * k, 0.64 * k, 0.093, "red", 20)
            cyl(x, y, 2.96 * k, 0.49 * k, 0.035, "slate")
            plume(x - 0.11, y, 2.94 * k, 0.522, 0.621, 0.268, "white", x * 0.053)
        for j in range(2):
            pipe(
                [
                    (-4.76, -0.19, 0.25 + j * 0.241),
                    (4.78, -0.19, 0.25 + j * 0.241),
                    (4.78, 0.34, 0.41 + j * 0.241),
                ],
                0.091,
                "amber" if j else "steel",
            )
        box(0, -0.87, 0.163, 9.975, 1.35, 0.28, "slate")
        box(0, -1.54, 0.19, 9.906, 0.059, 0.22, "amber")
        stripes(0, -1.58, 0.19, 30)
        box(0, -0.617, 1.211, 5.116, 0.881, 1.817, "cream", 0.081)
        meter(0, -1.073, 1.249, 3.52, 1.397, "reactor", "copper", "ink")
        for q in [-1, 1]:
            for j in range(3):
                cyl(2.217 * q, -1.082, 0.901 + 0.364 * j, 0.123, 0.141, ["litG", "litA", "red"][j], 12, "y")
            desk(4.171 * q, -0.746, 0.31)
        worker(-2.982, -0.901, 0.31, 1, "work", 1.097, 0, "headset")
        worker(2.996, -0.867, 0.31, -1, "drink", 1.062, 2, "cap")

    elif s == 8:  # The grid crew tests the transformer from its service truck.
        floor("#84ac54")
        box(-3.381, 0, 0.05, 1.798, 3.194, 0.044, "bone")
        for q in [-1, 1]:
            x = -3.361 + q * 0.941
            box(x, 0.776, 0.21, 0.57, 0.84, 0.31, "silver")
            for y in [0.526, 1.061]:
                rod((x, y, 0.32), (-3.361 + 0.15 * q, y, 3.564), 0.081, "steel")
            for j in range(4):
                h = 0.35 + 0.771 * j
                k = 0.94 - j * 0.182
                rod((-3.361 + q * k, 0.528, h), (-3.361 - q * (k - 0.182), 0.528, h + 0.771), 0.052, "silver")
        for h, w in [(2.413, 3.22), (3.397, 2.639)]:
            box(-3.361, 0.642, h, w, 0.619, 0.178, "steel")
            for q in [-1, 1]:
                x = -3.361 + q * (w * 0.5 - 0.13)
                insulator(x, 0.487, h - 0.54, h + q)
                live_wire(
                    [(x, 0.487, h - 0.54), (x + 0.34, 0.919, h - 0.723), (x + 0.49, 1.495, h - 0.814)],
                    0.056,
                    "ink",
                    h * 0.42 + q * 0.17,
                )
        for x in [-3.777, -2.864]:
            cyl(x, -0.362, 0.421, 0.36, 0.91, "ink", 16, "y")
            cyl(x, -0.844, 0.421, 0.161, 0.09, "steel", 12, "y")
        box(-3.316, -0.372, 0.558, 1.861, 0.863, 0.41, "amber")
        lift = 0.223 * sin(t)
        rod((-3.93, -0.38, 0.747), (-2.151, -0.382, 1.526 + lift), 0.139, "amber")
        box(-2.218, -0.466, 1.352 + lift, 1.62, 1.114, 0.21, "slate")
        rail(-2.218, -1.041, 1.449 + lift, 1.536)
        bolt(-2.218, -1.095, 1.721 + lift, 0.544)
        worker(-2.216, -0.471, 1.463 + lift, -1, "wrench", 0.937, 1, "helmet")
        box(0.857, 0.337, 1.226, 4.987, 1.461, 2.376, "#394f73", 0.097)
        box(0.857, 0.337, 2.464, 5.053, 1.556, 0.159, "silver")
        meter(0.578, -0.411, 1.324, 3.548, 1.463, "grid", "amber", "navy")
        lever(2.92, -0.431, 1.079, 1.22)
        dial(2.92, -0.43, 1.943, 0.315)
        for j in range(4):
            insulator(-0.968 + j * 1.037, 0.216, 2.53, 0.732 * j)
        worker(3.808, -0.809, 0.056, -1, "point", 1.164, 3, "helmet")
        for x in [3.76, 4.587]:
            cyl(x, 0.929, 0.491, 0.118, 0.93, "wood")
            for j in range(2):
                cone(
                    x,
                    0.929,
                    0.974 + j * 0.611,
                    0.492 - 0.119 * j,
                    0.045,
                    1.106,
                    "pine" if not j else "green",
                    8,
                )

    elif s == 9:  # Canadian dam, spillways and generator house
        floor("#138fae")
        for x, r in [(-4.32, 0.71), (-3.08, 0.63), (3.997, 0.94)]:
            cone(x, 0.97, 1.52, r, 0.32, 2.99, "#525b70", 8)
            cone(x, 0.97, 3.27, 0.62, 0.02, 0.78, "white", 8)
        box(0, 0.52, 1.31, 10.117, 1.53, 2.52, "bone")
        for i in range(3):
            x = -4.43 + i * 1.035
            box(x, -0.267, 1.29, 0.89, 0.095, 2.42, "slate")
            box(x, -0.574, 1.13, 0.801, 0.129, 2.15, "cyan", tilt=-0.23)
            for q in [-1, 1]:
                box(x + q * 0.211, -0.676, 1.13, 0.112, 0.054, 2.11, "aqua", tilt=-0.23)
                u = (t / (2 * pi) + 0.24 * i + 0.22 * q) % 1
                # The foam streaks run downhill on the slope of each spillway.
                h = 1.023 - 2.03 * u
                length = 0.46 * sin(pi * u)
                if length > 0.02:
                    box(
                        x + 0.17 * q,
                        -0.726 + h * sin(0.23),
                        1.13 + h * cos(0.23),
                        0.17,
                        0.054,
                        length,
                        "white",
                        tilt=-0.23,
                    )
                ball(
                    x + q * 0.17,
                    -0.927,
                    0.21 + 0.054 * sin(2 * t + i + q),
                    0.257 + 0.048 * cos(2 * t + i + q),
                    "white",
                )
                box(x + 0.25 * q, -1.36 + 0.114 * cos(t + i + q), 0.086, 0.34, 0.075, 0.059, "aqua")
        box(0, 0.51, 2.55, 10.173, 1.549, 0.186, "silver")
        rail(-3.367, -0.17, 2.647, 3.101)
        box(1.566, -0.79, 0.192, 6.884, 1.61, 0.315, "slate")
        box(1.566, -0.79, 0.409, 6.884, 1.615, 0.12, "silver")
        box(0.812, -0.433, 1.689, 5.265, 0.778, 2.437, "#497d87", 0.073)
        box(0.812, -0.413, 2.973, 5.459, 0.977, 0.181, "bone")
        meter(0.517, -0.831, 1.733, 3.622, 1.53, "hydro", "silver", "navy")
        bolt(2.981, -0.85, 2.387, 0.545)
        wheel(2.942, -1.034, 1.521, 0.389)
        worker(3.919, -1.042, 0.476, -1, "work", 1.17, 3, "beanie")
        case(4.464, -0.484, 0.472)

    elif s == 10:  # Fusion hall and magnet control desk
        tiles("slate")
        box(0, 1.467, 1.73, 10.187, 0.183, 3.429, "navy")
        for x in [-4.773, -1.635, 2.829, 4.711]:
            box(x, 1.26, 1.769, 0.36, 0.301, 3.449, "steel")
            box(x, 1.09, 1.769, 0.161, 0.068, 3.235, "litB")
        cx = -3.265
        cyl(cx, 0.648, 1.855, 1.696, 0.887, "ink", 32, "y")
        for i in range(20):
            a = i * pi / 10 + t * 0.25
            box(
                cx + 1.38 * cos(a),
                0.174,
                1.855 + 1.38 * sin(a),
                0.631,
                0.69,
                0.318,
                "amber" if i % 5 == 0 else "silver",
                0.048,
                rot=-a,
            )
            b = a + pi / 10
            glow = max(0, cos(2 * a + t)) ** 3
            rod(
                (cx + 0.934 * cos(a), -0.074, 1.855 + 0.934 * sin(a)),
                (cx + 0.934 * cos(b), -0.074, 1.855 + 0.934 * sin(b)),
                0.14 + 0.043 * glow,
                "litW" if glow > 0.6 else "litB",
            )
        ball(cx, 0.194, 1.855, 0.566 + 0.08 * sin(2 * t), "#f65d99")
        ball(cx, -0.153, 1.855, 0.35 + 0.118 * sin(2 * t), "litW")
        for j in range(3):
            live_wire(
                [
                    (-1.73, 0.688, 1.958 - 0.343 * j),
                    (0.081, 0.688, 1.958 - 0.343 * j),
                    (0.081, 0.688, 2.774),
                    (1.728 + j * 0.511, 0.688, 2.774),
                    (1.728 + j * 0.511, 0.688, 2.186),
                ],
                0.074,
                "copper",
                j / 3,
            )
        box(1.121, 0.132, 1.298, 4.959, 1.029, 2.474, "white", 0.141)
        box(1.121, -0.431, 1.37, 4.704, 0.142, 2.038, "navy", 0.09)
        meter(0.877, -0.514, 1.463, 3.515, 1.464, "fusion", "aqua", "ink")
        lever(3.142, -0.529, 1.198, 0.976)
        lamps(0.877, -0.55, 0.417, 9)
        worker(3.96, -0.891, 0.066, -1, "work", 1.132, 2, "visor")
        worker(-1.919, -0.881, 0.066, 1, "point", 1.015, 1, "headset")

    elif s == 11:  # Black smokers, copper heat collector, deep sea divers
        floor("#224664")
        for i in range(8):
            ball(
                -4.672 + (i % 4) * 0.746, 0.15 + (i // 4) * 0.66, 0.28, 0.41, "slate" if i % 2 else "#274560"
            )
        for x, y, k in [(-4.283, 0.76, 0.911), (-3.46, 0.13, 0.66), (-2.51, 0.83, 0.87)]:
            cone(x, y, 1.44 * k, 0.513 * k, 0.298 * k, 2.66 * k, "#2d374f", 9)
            for j in range(3):
                cyl(x, y, (1.67 + 0.32 * j) * k, 0.416 * k, 0.14 * k, "copper", 12)
            cyl(x, y, 2.77 * k, 0.319 * k, 0.11, "amber")
            cyl(x, y, 2.85 * k, 0.222 * k, 0.17 + 0.098 * (1 - cos(t + x)), "litA")
            plume(x, y, 2.91 * k, 1.04, 0.127, 0.226, "#5d9eb8", x * 0.12)
            u = (t / (2 * pi) + x * 0.41) % 1
            if 0.025 < u < 0.975:
                ball(
                    x + 0.235 + 0.082 * sin(t + 3 * x),
                    y - 0.224,
                    2.88 * k + 1.077 * u,
                    0.143 * sin(pi * u),
                    "aqua",
                )
        # Diving-bell instrument pod with watertight end caps.
        box(0.881, 0.35, 1.36, 5.628, 1.407, 2.491, "amber", 0.217)
        for q in (-1, 1):
            cyl(0.881 + q * 2.73, 0.352, 1.368, 0.679, 2.764, "copper")
            for h in [0.206, 2.553]:
                cyl(0.881 + q * 2.73, 0.352, h, 0.742, 0.177, "steel")
        meter(0.537, -0.375, 1.364, 3.626, 1.511, "vent", "copper", "silver")
        dial(3.355, -0.494, 1.924, 0.477)
        wheel(3.355, -0.669, 0.944, 0.396)
        for j in range(2):
            pipe(
                [
                    (-4.27 + 0.133 * j, 0.513, 1.726 + 0.33 * j),
                    (-4.375, -0.205, 1.726 + 0.33 * j),
                    (-4.375, -0.205, 0.762 + 0.296 * j),
                    (-1.941, -0.205, 0.762 + 0.296 * j),
                ],
                0.107,
                "copper" if j else "yellow",
            )
        worker(4.192, -0.846, 0.055, -1, "work", 1.086, 2, "diver")
        worker(-2.274, -0.954, 0.055, 1, "wrench", 1.032, 0, "diver")
        for x, y in [(-4.544, -1.1), (4.583, 0.98), (-3.483, -1.19)]:
            for j in range(3):
                a = j - 1
                tip = x + 0.259 * a + 0.087 * sin(t + 0.5 * x + j * 0.32)
                rod((x, y, 0.07), (tip, y, 0.53 + 0.22 * j), 0.074, "pink")
                ball(tip, y, 0.53 + 0.22 * j, 0.092, "red")

    else:  # Core tap. The reactor rises behind the shielded control deck.
        floor("litA")
        for q in (-1, 1):
            for j in range(3):
                box(3.696 * q, -0.969 + j * 1.03, 0.277, 2.67, 0.948, 0.517, "#472e45", 0.09)
                box(4.664 * q, -0.969 + j * 1.03, 0.887, 0.634, 0.739, 0.817 + 0.774 * j, "#302742", 0.067)
            box(3.757 * q, 0.616, 1.911, 0.752, 1.169, 2.903, "slate")
            for j in range(4):
                box(
                    3.757 * q,
                    0.021,
                    1.39 + 0.455 * j,
                    0.436,
                    0.031,
                    0.212,
                    "litA" if cos(t - j * 0.94) > -0.36 else "rust",
                )
            for z in [1.051, 2.94]:
                plunge = 0.214 * stroke
                box((2.677 - plunge) * q, 0.613, z, 2.468, 0.937, 0.498, "amber", 0.078)
                cyl((1.385 - plunge) * q, 0.613, z, 0.319, 0.416, "steel", 16, "x")
                cyl((1.181 - plunge) * q, 0.613, z, 0.272, 0.087, "litB", 16, "x")
        ball(0, 0.74, 2.396, 1.129, "#ff511d")
        ball(0, 0.437, 2.396, 0.902 + 0.104 * sin(t), "litA")
        ball(0, 0.088, 2.396, 0.608 + 0.161 * sin(t), "litW")
        for i in range(18):
            a = i * pi / 9 - t / 6
            box(
                1.276 * cos(a),
                0.417,
                2.225 + 1.276 * sin(a),
                0.236,
                0.474,
                0.394,
                "copper" if i % 3 else "yellow",
                0.043,
                rot=-a,
            )
        box(0, -0.952, 0.181, 9.525, 1.246, 0.297, "ink")
        box(0, -1.557, 0.175, 9.453, 0.044, 0.23, "amber")
        stripes(0, -1.585, 0.175, 29)
        box(0, -0.913, 1.219, 5.329, 0.914, 1.767, "#653841", 0.095)
        meter(0, -1.383, 1.237, 3.565, 1.306, "core", "yellow", "ink")
        for q in [-1, 1]:
            lever(q * 2.301, -1.357, 1.382, 0.862)
            desk(q * 4.024, -0.874, 0.338)
        worker(-3.075, -1.086, 0.338, 1, "work", 1.036, 3, "visor")
        worker(3.123, -1.081, 0.338, -1, "wave", 1.038, 1, "visor")
