def build_chips(s):
    # The hand descends for half a turn. Springs resist until contact,
    # then bottom out together on frame six of the twelve-frame cycle.
    down = 0.5 - 0.5 * cos(phase)
    strike = down**3
    travel = 0.166 * strike
    sway = sin(phase)

    def pointer(x, y, z, w):
        glyph(1, x + 0.084 * w * sway, y, z - 0.066 * w * strike, w * (1 - 0.14 * strike))
        if strike > 0.35:
            for i in [-1, 1]:
                rod(
                    (x + i * w * 0.27, y, z + w * 0.227),
                    (x + i * w * 0.43, y, z + w * 0.372),
                    0.041 * w,
                    "litA",
                )

    # One print appears as it comes off the line.
    def sheet(x, y, z, w=0.63):
        box(x, y, z, w, 0.055, w * 1.22, "white", 0.012)
        box(x - w * 0.19, y - 0.034, z + w * 0.24, w * 0.38, 0.02, w * 0.28, "green", 0.006)
        for i in range(3):
            box(
                x,
                y - 0.034,
                z - w * (0.04 + i * 0.135),
                w * (0.73 if i < 2 else 0.44),
                0.025,
                w * 0.063,
                "navy",
                0.004,
            )

    def key(x, y, z, w=1.18):
        # spring-mounted key, with recessed shadow
        box(x, y, z + 0.05, w * 1.08, w * 0.84, 0.12, "ink")
        box(x, y, z + 0.165 - travel * 0.5, w * 0.82, w * 0.61, 0.18 - travel * 0.65, "steel")
        z -= travel
        box(x, y, z + 0.32, w, w * 0.76, 0.23, "green", 0.065)
        box(x, y, z + 0.45, w * 0.9, w * 0.68, 0.1, "litG" if strike > 0.35 else "mint", 0.044)
        box(x, y - 0.06, z + 0.505, w * 0.48, 0.085, 0.022, "white", 0.008)
        box(x + w * 0.21, y + 0.02, z + 0.505, 0.077, 0.2, 0.022, "white", 0.008)

    def button(x, y, z, r=0.56):
        cyl(x, y, z + 0.08, r * 1.14, 0.17, "ink")
        cyl(x, y, z + 0.175, r, 0.09, "litA" if strike > 0.35 else "silver")
        z -= travel
        cyl(x, y, z + 0.29, r * 0.84, 0.19, "green", be=0.04)
        cyl(x, y, z + 0.40, r * 0.78, 0.06, "litW" if strike > 0.35 else "litG")

    def bank(x, y, w, h=0.73, c="navy"):
        box(x, y, h * 0.48, w * 0.91, 0.86, h * 0.96, c)
        box(x, y, h, w, 1.07, 0.135, "steel")
        box(x, y - 0.476, h * 0.57, w * 0.77, 0.11, 0.18, "ink")
        for i in range(4):
            light = "litG" if cos(phase - i * pi / 2) > 0.55 else "green" if i < 3 else "amber"
            box(x + (i - 1.5) * w * 0.165, y - 0.54, h * 0.57, w * 0.11, 0.04, 0.08, light, 0.008)

    def pipeleg(x, y, z):
        cyl(x, y, z / 2, 0.10, z, "steel")
        cyl(x, y, 0.08, 0.195, 0.14, "navy")

    def trees(x, y, z):
        cyl(x, y, 0.39, 0.103, 0.78, "wood")
        for i in range(3):
            cone(
                x,
                y,
                z * (0.4 + i * 0.2),
                z * (0.24 - i * 0.033),
                0,
                z * 0.46,
                "pine" if i == 0 else "green",
                8,
            )

    def score(x, z):
        # ticker bar
        box(x, 1.22, z, 1.64, 0.12, 0.52, "ink")
        for j in range(7):
            h = 0.25 + 0.15 * sin(phase + j * 1.49 + x)
            box(x + (j - 3) * 0.19, 1.145, z - 0.21 + h * 0.5, 0.126, 0.049, h, "litG" if j < 6 else "amber")

    def wall(c, h=3.15):
        box(0, 1.51, h / 2, 10.2, 0.18, h, c)
        box(0, 1.47, h, 10.2, 0.26, 0.11, "bone")
        for d in (-1, 1):
            box(5.02 * d, 1.04, h * 0.43, 0.16, 1.12, h * 0.86, c)

    def display(style, x, y, z, w, h, shell, rim, depth, bezel):
        # Front glass and its gasket share a common datum, independent of case depth.
        box(x, y + 0.106 + depth / 2, z, w + bezel * 2, depth, h + bezel * 2, shell, min(0.17, bezel * 0.64))
        box(x, y + 0.074, z, w + 0.24, 0.105, h + 0.24, rim, 0.046)
        box(x, y + 0.032, z, w + 0.096, 0.05, h + 0.096, "ink", 0.018)
        panel(x, y, z, w, h, style)

    def keys(x, y, z, n=8):
        box(x, y, z, n * 0.245 + 0.14, 0.76, 0.14, "bone", 0.048)
        for j in range(n):
            for k in (-1, 0, 1):
                pressed = (0.5 - 0.5 * cos(phase + j * 1.1 + k)) ** 5
                box(
                    x + (j - (n - 1) / 2) * 0.245,
                    y + k * 0.214,
                    z + 0.137 - 0.082 * pressed,
                    0.216,
                    0.183,
                    0.12,
                    "green" if j == n - 1 else "white",
                    0.025,
                )

    def tower(x, y, z, c="cream"):
        box(x, y, z + 1.06, 1.16, 1.31, 2.12, c, 0.086)
        for j in range(3):
            box(x, y - 0.669, z + 1.815 - j * 0.245, 0.94, 0.066, 0.19, "slate")
            box(
                x + 0.31,
                y - 0.71,
                z + 1.815 - j * 0.245,
                0.167,
                0.042,
                0.077,
                "litG" if cos(phase + j * 2) > 0.36 else "green",
            )
        cyl(x, y - 0.661, z + 0.744, 0.349, 0.093, "ink", axis="y")
        pointer(x, y - 0.717, z + 0.745, 0.495)
        for j in range(5):
            box(x + (j - 2) * 0.147, y - 0.659, z + 0.218, 0.08, 0.037, 0.21, "steel")

    def console(d, hat, skin, c="pine", z=0.05, push=False, offset=0):
        bank((2.795 + offset) * d, -0.58, 1.27, 0.745 + z, c)
        if push:
            button((2.795 + offset) * d, -0.58, 0.815 + z, 0.514)
        else:
            key((2.795 + offset) * d, -0.58, 0.815 + z, 1.08)
        worker((3.573 + offset) * d, 0.021, z, -d, "work", 1.285, skin, hat)

    floors = [
        "pine",
        "wood",
        "cream",
        "aqua",
        "#91BE67",
        "#B07248",
        "steel",
        "#CD422D",
        "slate",
        "white",
        "navy",
        "#254960",
        "rust",
    ]
    box(0, 0, 0.02, 10.2, 3.24, 0.04, floors[s])
    if s == 1:
        # A hand-me-down CRT, on a desk with a stack of textbooks for a stool.
        wall("#F0CF95", 3.22)
        for i in range(13):
            box(-4.8 + i * 0.8, 0, 0.052, 0.023, 3.18, 0.014, "rust")
        box(-3.14, 1.34, 1.95, 2.885, 0.092, 2.13, "white")
        box(-3.14, 1.28, 1.95, 2.666, 0.07, 1.91, "aqua")
        box(-3.14, 1.22, 1.95, 0.12, 0.086, 1.99, "white")
        box(-3.14, 1.22, 1.95, 2.716, 0.086, 0.12, "white")
        for x in (-1.928, 4.39):
            for y in (-0.94, 0.964):
                box(x, y, 0.443, 0.21, 0.21, 0.817, "wood")
        box(1.225, 0, 0.889, 6.852, 2.394, 0.182, "bone")
        box(0.768, 0.297, 1.08, 3.627, 1.211, 0.239, "cream", 0.072)
        display("crt", 0.768, -0.393, 2.226, 4.002, 1.516, "cream", "bone", 1.38, 0.286)
        for i in range(6):
            box(-0.997 + i * 0.159, -0.299, 1.315, 0.083, 0.049, 0.124, "wood")
        cyl(2.606, -0.297, 1.311, 0.074, 0.073, "litG", axis="y")
        tower(3.861, 0.15, 0.983)
        keys(-1.104, -0.772, 1.05)
        key(-2.074, -0.743, 0.982, 0.786)
        pipe([(2.615, -0.766, 1), (3.307, -0.475, 1.016), (3.585, -0.445, 1.193)], 0.04, "ink")
        box(2.368, -0.812, 1.089 - 0.054 * strike, 0.554, 0.566, 0.23, "cream", 0.102)
        for j in range(4):
            box(
                -2.906,
                0.026,
                0.137 + j * 0.19,
                1.34,
                1.047,
                0.184,
                ["blue", "amber", "red", "cream"][j],
                yaw=0.08 * (-1) ** j,
            )
        box(-2.906, 0.067, 1.044, 1.06, 0.865, 0.497, "wood")
        worker(-2.906, 0.022, 0.799, 1, "sit", 1.32, 1, "headset")
        cyl(-4.313, -0.711, 0.824, 0.307, 1.551, "rust")
        cyl(-4.313, -0.711, 1.617, 0.357, 0.118, "red")
        for j in (-1, 0, 1):
            rod((-4.31, -0.71, 1.62), (-4.31 + j * 0.355, -0.71, 2.47 - j * j * 0.22), 0.122, "green")

    elif s == 0:
        # A laptop flipped open on its own printed circuit board.
        for j in range(11):
            x = -4.7 + j * 0.939
            box(x, 0, 0.054, 0.048, 3.14, 0.026, "copper")
            cyl(x, -1.35, 0.073, 0.13, 0.067, "yellow")
        for d in (-1, 1):
            for j in range(4):
                x = d * (3.353 + j * 0.434)
                z = 1.44 + 0.608 * cos(phase + j)
                cyl(x, 1.085, z * 0.5, 0.199, z, "slate")
                cyl(x, 1.085, z, 0.201, 0.085, "silver")
            box(d * 4.405, -0.278, 0.42, 0.82, 1.83, 0.742, "ink")
            for j in range(5):
                box(d * 4.405, -0.98 + 0.347 * j, 0.816, 0.733, 0.156, 0.143, "silver")
        box(0.417, -0.055, 0.343, 5.799, 2.1, 0.546, "steel", 0.12)
        keys(0.626, -0.596, 0.681, 14)
        key(-1.964, -0.598, 0.62, 1.209)
        worker(-2.817, 0.026, 0.059, 1, "work", 1.32, 0, "cap")
        cyl(0.65, 0.736, 0.669, 0.234, 4.71, "ink", axis="x")
        display("laptop", 0.65, 0.247, 1.936, 4.238, 1.651, "slate", "black", 0.435, 0.242)
        cyl(0.65, 0.336, 2.941, 0.05, 0.061, "litG", axis="y")
        pipe(
            [(3.13, -0.523, 0.21), (3.706, -0.52, 0.31), (3.817, 0.36, 1.637), (2.94, 0.391, 1.89)],
            0.085,
            "amber",
        )
    elif s == 2:
        # Double-slot toaster. Printouts pop up behind a chrome lip.
        wall("#84C5B0")
        for i in range(10):
            for j in range(4):
                if (i + j) % 2:
                    box(i - 4.5, -1.2 + j * 0.8, 0.054, 0.992, 0.795, 0.021, "#529B96", 0.006)
        for x in (-4.02, -2.214, 1.978, 3.783):
            box(x, 1.12, 2.611, 1.726, 0.59, 1.081, "cream")
            cyl(x + 0.52, 0.798, 2.28, 0.064, 0.077, "wood", axis="y")
        bank(-0.482, -0.063, 6.528, 0.675, "wood")
        display("toaster", -0.615, -0.768, 1.805, 3.956, 1.459, "red", "silver", 1.367, 0.318)
        box(-0.615, 0.036, 2.846, 4.092, 1.12, 0.121, "silver", 0.05)
        for d in (-1, 1):
            x = -0.615 + d * 0.994
            box(x, 0.021, 2.915, 1.548, 0.318, 0.048, "ink")
            sheet(x, 0.02, 2.823 + d * 0.367 * sway, 0.898)
            cyl(-0.615 + 2.432 * d, -0.127, 1.794, 0.169, 1.262, "steel")
        box(1.98, -0.38, 1.68 - down * 0.62, 0.55, 0.644, 0.17, "ink")
        button(2.357, -0.17, 0.741, 0.49)
        worker(3.112, 0.374, 0.063, -1, "work", 1.32, 2, "hair")
        worker(-3.94, -0.161, 0.055, 1, "drink", 1.18, 0, "cap")
        for i in range(4):
            cyl(4.378, -0.213, 0.102 + i * 0.117, 0.567, 0.109, "cream")
        cyl(4.375, -0.211, 0.916, 0.396, 0.668, "blue")
        cyl(4.375, -0.211, 1.253, 0.33, 0.02, "ink")
    elif s == 3:
        # A waterproof public pool race timer on a buoyant dock.
        for i in range(5):
            box(-4.756 + i * 0.597, 0, 0.102, 0.582, 3.18, 0.147, "bone")
        for j in range(15):
            box(-1.698 + (j % 5) * 1.48, -1.34 + (j // 5) * 1.25, 0.063, 0.851, 0.089, 0.049, "white")
        cyl(-3.59, 0.785, 1.41, 0.082, 2.78, "white")
        for i in range(10):
            a = i * pi / 5
            box(
                -3.59 + 0.637 * cos(a),
                0.785 + 0.637 * sin(a),
                2.878,
                1.34,
                0.52,
                0.111,
                "red" if i % 2 else "cream",
                rot=0.34,
                yaw=a,
            )
        ball(-3.59, 0.785, 3.17, 0.14, "red")
        box(-3.59, -0.36, 0.45, 1.07, 1.51, 0.51, "white")
        box(-3.59, 0.25, 1.17, 1.09, 0.168, 1.28, "mint", tilt=-0.3)
        worker(-3.59, -0.347, 0.21, 1, "sit", 1.24, 1, "cap")
        bob = 0.077 * sway - 0.131 * strike
        cyl(-2.541, -0.701, 0.487 + bob, 0.687, 0.46, "amber")
        cyl(-2.541, -0.701, 0.722 + bob, 0.589, 0.084, "white")
        button(-2.541, -0.701, 0.764 + bob, 0.508)
        for d in (-1, 1):
            pipeleg(0.105 + d * 1.74, 0.193, 1.14)
        box(0.105, 0.206, 0.311, 4.88, 1.368, 0.409, "cream", 0.141)
        display("timer", 0.105, -0.421, 1.94, 4.11, 1.499, "amber", "navy", 0.846, 0.235)
        for j in range(7):
            box(
                0.105 + (j - 3) * 0.58,
                -0.329,
                2.859,
                0.374,
                0.069,
                0.102,
                "litG" if sin(phase + j) > 0.25 else "red",
            )
        for j in range(10):
            a = j * pi / 5 + phase / 5
            ball(
                3.571 + 0.892 * cos(a),
                0.036 + 0.819 * sin(a),
                0.321 + 0.092 * sin(phase + a * 5),
                0.345,
                "red" if j % 2 else "cream",
            )
        worker(3.579, 0.182, 0.085, -1, "point", 1.257, 3, "visor")
    elif s == 4:
        # Suburban curbside ballot machine with a fluttering scalloped canopy.
        for j in range(23):
            x = -4.845 + j * 0.44
            box(x, 1.361, 0.614, 0.35, 0.124, 1.146, "white")
            cone(x, 1.361, 1.29, 0.198, 0, 0.248, "white", 4)
        box(0, 1.24, 0.881, 10.1, 0.118, 0.111, "bone")
        for x in [-4.03, 4.03]:
            pipeleg(x, 0.64, 3.21)
        for i in range(17):
            x = -4 + i * 0.5
            c = "green" if i % 2 else "cream"
            box(x, 0.18, 3.294, 0.505, 1.89, 0.136, c, tilt=0.222)
            flutter = 0.28 * sin(phase + 0.78 * i)
            box(
                x,
                -0.74 + 0.155 * sin(flutter),
                3.125 - 0.155 * cos(flutter),
                0.505,
                0.108,
                0.31,
                c,
                tilt=flutter,
            )
        bank(0, -0.348, 5.159, 0.702, "wood")
        display("ballot", 0, -0.465, 1.837, 3.977, 1.453, "pine", "bone", 0.973, 0.262)
        for d in (-1, 1):
            trees(d * 4.548, 0.723, 2.396)
            console(d, "cap", d + 2, "wood", push=True)
            box(1.329 * d, -1.025, 0.422, 0.735, 0.192, 0.512, "cream")
            box(1.329 * d, -1.131, 0.566, 0.63, 0.049, 0.135, "ink")
            sheet(1.329 * d, -1.187, 0.515 - 0.237 * down, 0.419)
    elif s == 5:
        # City hall tabulator. Bronze side reels and a mechanical seal.
        wall("#DDA87A", 3.115)
        for d in (-1, 1):
            x = d * 4.44
            cyl(x, 1.034, 1.524, 0.32, 2.891, "cream")
            for z in (0.189, 2.959):
                box(x, 1.03, z, 0.812, 0.745, 0.295, "white")
            cyl(d * 2.263, 0.214, 1.825, 0.174, 1.86, "amber")
            ball(d * 2.263, 0.214, 2.799, 0.211, "yellow")
        bank(0, -0.234, 4.528, 0.707, "wood")
        display("tabulator", 0, -0.477, 1.843, 3.822, 1.433, "wood", "amber", 1.303, 0.329)
        box(0, 0.131, 2.981, 4.881, 1.423, 0.185, "wood")
        for j in range(7):
            box((j - 3) * 0.532, -0.533, 2.961, 0.277, 0.164, 0.275, "amber")
        bank(-2.972, -0.669, 1.289, 0.733, "rust")
        key(-2.874, -0.678, 0.811, 1.004)
        worker(-3.712, -0.021, 0.051, 1, "work", 1.287, 2, "hair")
        bank(2.954, -0.38, 1.328, 0.749, "wood")
        for j in range(5):
            box(
                2.935,
                -0.364,
                0.864 + j * 0.077,
                1.117,
                0.85,
                0.077,
                "cream" if j % 2 else "white",
                yaw=0.044 * (j % 3),
            )
        z = 1.316 + 0.48 * (1 - down**2)
        cyl(2.914, -0.388, z, 0.413, 0.162, "rust")
        cone(2.914, -0.388, z + 0.233, 0.13, 0.238, 0.301, "wood")
        ball(2.914, -0.388, z + 0.43, 0.253, "wood")
        worker(3.88, 0.069, 0.06, -1, "point", 1.23, 1, "hair")

    elif s == 6:
        # The mainframe is bolted to a county chip stamping line.
        display("press", -0.468, -0.597, 2.263, 4.178, 1.534, "green", "ink", 1.302, 0.256)
        for d in (-1, 1):
            x = -0.468 + d * 2.195
            cyl(x, 0.514, 1.59, 0.153, 3.057, "steel")
            box(x, 0.399, 3.197, 0.394, 0.88, 0.25, "amber")
        for j in range(12):
            box(-2.287 + j * 0.326, -0.507, 1.371, 0.163, 0.063, 0.211, "amber", rot=0.374)
        for x in [-2.88, 2.88]:
            pipeleg(x, -0.16, 0.74)
        box(0, -0.16, 0.721, 6.59, 0.969, 0.254, "ink")
        for j in range(19):
            cyl(-3.06 + j * 0.34, -0.16, 0.892, 0.13, 0.95, "silver", axis="y")
        # The belt pauses under the ram. Each cycle advances one sheet.
        offset = (phase + sin(phase)) / (2 * pi)
        for j in range(-3, 4):
            x = 1.12 * (j + offset)
            left, right = max(-3.212, x - 0.36), min(3.212, x + 0.36)
            if right - left > 0.01:
                box((left + right) / 2, -0.16, 1.05, right - left, 0.8, 0.067, "white")
                if right - left > 0.3:
                    box((left + right) / 2, -0.21, 1.09, right - left - 0.266, 0.355, 0.021, "green")
        cyl(2.603, 0.229, 1.814, 0.154, 2.912, "slate")
        box(2.603, -0.04, 3.034, 1.293, 1.116, 0.461, "green")
        stroke = 0.691 * down**2
        cyl(2.603, -0.262, 2.499 - stroke / 2, 0.215, 0.91 + stroke, "silver")
        box(2.603, -0.262, 1.967 - stroke, 1.109, 0.944, 0.276, "amber")
        worker(-3.578, -0.781, 0.057, 1, "wrench", 1.324, 3, "helmet")
        worker(3.693, -0.562, 0.05, -1, "work", 1.234, 0, "helmet")
        for d in (-1, 1):
            tower(d * 4.439, 0.668, 0.05, "navy")
    elif s == 7:
        # Ohio tournament scoreboard with stadium lights and two player buzzers.
        for i in [-1, 1]:
            x = i * 4.516
            pipeleg(x, 1.16, 2.99)
            box(x, 1.184, 2.89, 0.839, 0.258, 0.631, "slate")
            for k in [-0.18, 0.18]:
                for j in [-0.134, 0.134]:
                    cyl(
                        x + k,
                        1.031,
                        2.897 + j,
                        0.117,
                        0.064,
                        "litW" if i * sway > 0.1 else "litG",
                        axis="y",
                    )
            box(i * 2.142, 0, 0.064, 0.064, 3.21, 0.035, "white")
        box(0, 1.343, 1.524, 8.728, 0.241, 2.981, "navy")
        display("stadium", 0, -0.216, 1.844, 4.223, 1.623, "red", "silver", 1.061, 0.206)
        for d in (-1, 1):
            score(d * 3.093, 2.712)
            console(d, "headset", d + 1, "red" if d < 0 else "blue", push=True)
            pipeleg(d * 1.92, 0.188, 1)
        for j in range(13):
            cyl(
                (j - 6) * 0.339,
                -0.133,
                2.81,
                0.074,
                0.049,
                "litW" if cos(phase + j * 1.557) > 0.23 else "yellow",
                axis="y",
            )
        box(0, 0.171, 0.452, 1.967, 0.85, 0.808, "slate")
        cyl(0, -0.308, 0.466, 0.443, 0.175, "amber", axis="y")
        pointer(0, -0.434, 0.451, 0.588)
    elif s == 8:
        # Dual-control federal launch station.
        wall("navy", 3.013)
        for x in [-3.883, 3.883]:
            for i in range(7):
                box(x, 1.366, 2.883 - i * 0.16, 1.266, 0.08, 0.159, "red" if i % 2 == 0 else "white")
            box(x - 0.321, 1.305, 2.377, 0.612, 0.051, 0.616, "blue")
            for i in [-0.128, 0.128]:
                for j in [-0.128, 0.128]:
                    box(x - 0.321 + i, 1.264, 2.377 + j, 0.078, 0.027, 0.078, "white")
        display("launch", 0, -0.296, 1.942, 4.084, 1.589, "steel", "slate", 1.241, 0.283)
        bank(0, -0.136, 4.509, 0.765, "navy")
        for d in (-1, 1):
            bank(d * 2.864, -0.6, 1.36, 0.843, "slate")
            x = d * 2.859
            cyl(x, -0.658, 1.016, 0.414, 0.214, "amber")
            a = 0.64 - 1.28 * down
            knob = (x + d * 0.381 * sin(a), -0.658, 1.074 + 0.384 * cos(a))
            rod((x, -0.658, 1.096), knob, 0.079, "ink")
            ball(*knob, 0.181, "red")
            worker(d * 3.59, 0.037, 0.049, -d, "work", 1.346, d + 1, "headset")
            box(d * 2.13, 0.161, 3.107, 0.388, 0.414, 0.321, "litA" if d * sway > 0.12 else "red", 0.081)
        for j in range(9):
            box((j - 4) * 0.393, -0.469, 1.014, 0.214, 0.233, 0.199, "green" if j % 2 else "silver")
    elif s == 9:
        # Snowbound portable receiver and a tracking dish.
        for x in (-4.529, -3.031, 4.625):
            h = 2.782 if x < -4 else 1.961
            trees(x, 0.913, h)
            cone(x, 0.913, h * 0.895, h * 0.135, 0.008, h * 0.308, "white", 8)
        for j in range(12):
            box(-4.675 + j * 0.85, -0.622, 0.113, 0.823, 1.82, 0.133, "wood")
        display("field", -0.289, -0.751, 1.639, 4.056, 1.441, "pine", "cream", 1.487, 0.308)
        bank(-0.289, -0.16, 4.896, 0.518, "steel")
        box(-0.289, 0.117, 2.702, 4.873, 1.619, 0.208, "white", 0.095)
        for x in (-2.47, 1.891):
            box(x, -0.671, 1.619, 0.141, 0.184, 2.156, "rust")
        pipeleg(3.308, 0.599, 2.185)
        # Sweep dish, boom and receiver about the same mast.
        scan = 0.395 * sway

        def turn(x, y, z):
            dx, dy = x - 3.108, y - 0.599
            return (3.308 + dx * cos(scan) - dy * sin(scan), 0.599 + dx * sin(scan) + dy * cos(scan), z)

        for j in range(3):
            rod(
                turn(3.197 - 0.094 * j, 0.72 - 0.075 * j, 2.335 + j * 0.107),
                turn(3.067 - 0.094 * j, 0.616 - 0.075 * j, 2.477 + j * 0.107),
                0.587 + j * 0.303,
                ["steel", "slate", "cream"][j],
            )
        receiver = turn(2.309, 0.119, 3.265)
        rod(turn(2.922, 0.531, 2.645), receiver, 0.065, "ink")
        ball(*receiver, 0.188 + 0.066 * strike, "litW" if strike > 0.35 else "litG")
        worker(3.776, -0.559, 0.185, -1, "wrench", 1.029, 0, "beanie")
        console(-1, "beanie", 2, "green", 0.185, offset=0.29)
        for d in (-1, 1):
            ball(d * 4.49, -0.896, 0.217, 0.419, "white")
    elif s == 10:
        # World exchange, a bank of clocks with a live globe on the right.
        wall("#1A334A", 3.28)
        for j in range(9):
            x = -4.42 + j * 1.105
            cyl(x, 1.339, 2.876, 0.355, 0.125, "steel", axis="y")
            cyl(x, 1.244, 2.876, 0.297, 0.075, "white", axis="y")
            rod((x, 1.191, 2.876), (x + 0.23 * sin(phase), 1.191, 2.876 + 0.23 * cos(phase)), 0.024, "ink")
            rod(
                (x, 1.191, 2.876),
                (x + 0.182 * sin(j * 1.24), 1.191, 2.876 + 0.182 * cos(j * 1.24)),
                0.034,
                "navy",
            )
        display("exchange", -0.582, -0.623, 1.459, 4.064, 1.454, "navy", "silver", 1.404, 0.233)
        box(-0.582, 0.065, 0.291, 4.487, 1.178, 0.496, "steel")
        bank(-3.329, -0.749, 1.175, 0.8)
        key(-3.302, -0.752, 0.874, 0.97)
        worker(-4.071, -0.09, 0.053, 1, "work", 1.244, 0, "headset")
        worker(3.851, -0.406, 0.052, -1, "point", 1.238, 2, "headset")
        cyl(2.511, 0.366, 0.513, 0.38, 0.951, "steel")
        ball(2.511, 0.366, 1.399, 1.023, "blue")
        for x, z, w, h in [
            (-0.568, 0.412, 0.498, 0.341),
            (-0.352, 0.135, 0.472, 0.331),
            (-0.152, -0.176, 0.378, 0.287),
            (-0.098, -0.446, 0.268, 0.319),
            (0.407, 0.424, 0.636, 0.315),
            (0.484, 0.106, 0.429, 0.39),
            (0.707, -0.321, 0.264, 0.21),
        ]:
            y = -((1.002 - x * x - z * z) ** 0.5)
            turn = 0.397 * sway
            box(
                2.511 + x * cos(turn) - y * sin(turn),
                0.366 + y * cos(turn) + x * sin(turn),
                z + 1.399,
                w,
                0.139,
                h,
                "green",
                0.055,
                rot=-0.21,
                yaw=x * 0.81 + turn,
            )
        route = [(1.853, -0.391, 1.659), (2.456, -0.864, 2.181), (3.098, -0.403, 1.665)]
        pipe(route, 0.046, "litG")
        hop = 2 * down
        side = min(1, int(hop))
        t = hop - side
        ball(*(a * (1 - t) + b * t for a, b in zip(route[side], route[side + 1])), 0.12, "litW")
    elif s == 11:
        # Sonar bridge and its multi-talented night shift.
        wall("#26446C", 3.365)
        for x in [-3.619, 3.619]:
            cyl(x, 1.321, 2.016, 1.212, 0.318, "steel", axis="y")
            cyl(x, 1.126, 2.016, 1.051, 0.102, "ink", axis="y")
            cyl(x, 1.064, 2.016, 0.937, 0.057, "cyan", axis="y")
            for j in range(8):
                a = j * pi / 4
                cyl(x + 1.11 * cos(a), 1.137, 2.016 + 1.11 * sin(a), 0.072, 0.076, "silver", axis="y")
        for x, z in [(-3.576, 2.452), (-4.099, 1.987), (4.116, 2.387)]:
            z += 0.1 * sin(phase + x)
            x += 0.164 * cos(phase + z)
            box(x, 1, z, 0.48, 0.134, 0.257, "amber", 0.062)
            box(x + 0.286, 1, z, 0.178, 0.157, 0.178, "red", rot=0.785 + 0.39 * sin(2 * phase))
            ball(x - 0.129, 0.918, z + 0.043, 0.044, "ink")
        display("sonar", -0.264, -0.463, 1.685, 4.142, 1.532, "navy", "amber", 1.337, 0.329)
        bank(-0.264, 0.093, 4.676, 0.503, "pine")
        for j in range(9):
            cyl(-2.196 + j * 0.483, -0.365, 2.678, 0.075, 0.092, "silver", axis="y")
        console(-1, "diver", 3, offset=0.29)
        bank(2.739, -0.59, 1.416, 0.735, "pine")
        button(2.465, -0.599, 0.812, 0.418)
        key(3.165, -0.782, 0.812, 0.51)
        # Purple eight-armed colleague.
        bob = 0.072 * sway - 0.069 * strike
        ball(3.757, 0.213, 1.459 + bob, 0.773, "#BC59CA")
        for x in [3.529, 4.017]:
            ball(x, -0.491, 1.53 + bob, 0.161, "white")
            ball(x - 0.045, -0.633, 1.541 + bob - 0.052 * strike, 0.076, "ink")
        for j in range(6):
            a = j * pi / 3 + 0.139 * sin(phase + j * 0.79)
            x = 3.751 + 0.785 * cos(a)
            y = 0.21 + 0.785 * sin(a)
            pipe(
                [
                    (3.751, 0.21, 1.121 + bob),
                    (x, y, 0.65),
                    (x, y, 0.215),
                    (x + 0.255 * cos(a), y + 0.295 * sin(a), 0.217 + 0.109 * (1 + sin(phase + j))),
                ],
                0.147,
                "#A841B0",
            )
        for x, h in ((2.465, 1.349), (3.165, 1.436)):
            lift = 0.457 * (1 - down**2)
            pipe(
                [
                    (3.567, -0.229, 1.415 + bob),
                    (x + 0.129, -0.681, h + 0.13 + lift),
                    (x, -0.766, h + lift - travel),
                ],
                0.146,
                "pink",
            )
        for i in range(4):
            drift = (phase / (2 * pi) + i * 0.25) % 1
            ball(
                2.412 + 0.135 * sin(phase + i * 1.2),
                0.846,
                1.718 + 1.26 * drift,
                0.014 + 0.127 * sin(drift * pi),
                "aqua",
            )
    else:
        # Basalt processor in a copper heat sink at the planet's core.
        box(0, 0, 0.097, 10.2, 3.21, 0.078, "litA")
        for j in range(10):
            for k in range(3):
                x = -4.476 + j * 0.994
                y = -1.123 + k * 1.1
                box(x, y, 0.186, 0.919, 1.007, 0.125, "#442C40", 0.028, yaw=(j % 2 - 0.5) * 0.066)
        for i in [-1, 1]:
            for j in range(3):
                x = i * (2.881 + 0.849 * j)
                h = [1.852, 2.49, 2.78][j] + 0.37 * (0.5 + 0.5 * cos(phase - pi - j * 0.65)) ** 3
                cyl(x, 1.24, h * 0.5, 0.335, h, "ink", n=6)
                cyl(x, 1.24, h, 0.332, 0.14, "litA", n=6)
                cyl(x, 1.24, h + 0.172, 0.319, 0.223, "slate", n=6)
        display("core", 0, -0.626, 1.831, 4.137, 1.566, "copper", "amber", 1.55, 0.327)
        for d in (-1, 1):
            console(d, "visor", d + 1, "rust", 0.251, push=True)
            for i in range(10):
                x = (i - 4.5) * 0.451
                z = 1.83 + d * 1.245
                box(x, 0.079, z, 0.276, 1.19, 0.54, "ink", 0.04)
                box(x, -0.57, z, 0.241, 0.206, 0.366, "litA" if cos(phase + x * 1.61) > 0.16 else "amber")
            box(d * 2.214, -0.517, 1.832, 0.156, 0.182, 2.378, "litA")
