"""Offline Blender 5.2 builder. Pass an output directory and optional stage numbers after --."""

import bpy as b, os, sys, json
from math import *
from mathutils import Vector, Matrix, Euler

b.ops.wm.read_factory_settings(use_empty=True)
sc = b.context.scene
root = os.path.dirname(__file__)
pixel = json.load(open(root + "/pixel.json"))
colors = dict(
    ink="172235",
    slate="445370",
    steel="8396ae",
    silver="bacbdb",
    white="f5f5e9",
    bone="d3c8ac",
    amber="ffab18",
    yellow="ffdc46",
    copper="c26936",
    rust="ac4021",
    green="13b777",
    mint="51f1ac",
    pine="126548",
    blue="2677ec",
    navy="184180",
    cyan="23bdf2",
    aqua="7ee5ff",
    red="ee4232",
    wood="ad6c43",
    cream="ffe8b4",
    pink="ff86a1",
    black="0c1525",
    glass="d8f8ff",
    litA="ffad15",
    litG="55ff9a",
    litB="4ae5ff",
    litW="fffdde",
)


def rgb(h):
    h = h.strip("#")
    if len(h) == 3:
        h = "".join(k * 2 for k in h)
    return [((int(h[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (0, 2, 4)] + [1.0]


mats = {}


def material(name):
    if name in mats:
        return mats[name]
    a = b.data.materials.new(name)
    a.use_nodes = True
    p = a.node_tree.nodes.get("Principled BSDF")
    col = rgb(colors.get(name, name))
    p.inputs["Base Color"].default_value = col
    p.inputs["Metallic"].default_value = 0.32 if name in ("steel", "silver", "copper") else 0.02
    p.inputs["Roughness"].default_value = 0.37
    if name.startswith("lit"):
        p.inputs["Emission Color"].default_value = col
        p.inputs["Emission Strength"].default_value = 1.32
    if name == "glass":
        p.inputs["Transmission Weight"].default_value = 0.96
        p.inputs["IOR"].default_value = 1.3
        p.inputs["Roughness"].default_value = 0.085
    a.diffuse_color = col
    mats[name] = a
    return a


# One mesh per family of edges per physical part, grouped by crew and stage.
def flush():
    for (label, be), (vs, fs, ids, pal) in pools.items():
        geo = b.data.meshes.new(label)
        geo.from_pydata(vs, [], fs)
        geo.update()
        obj = b.data.objects.new(label, geo)
        teamcoll.objects.link(obj)
        obj.location = offset
        obj.rotation_euler.z = angle
        for key in pal:
            geo.materials.append(material(key))
        geo.polygons.foreach_set("material_index", ids)
        if be > 0:
            mod = obj.modifiers.new("Toy edges", "BEVEL")
            mod.width = be
            mod.segments = 2
            mod.harden_normals = True
            mod.use_clamp_overlap = False
    pools.clear()


def push(v, f, mat, be):
    vs, fs, ids, pal = pools.setdefault((label, round(be, 3)), ([], [], [], {}))
    ni = len(vs)
    vs.extend(tuple(lmat @ Vector(p)) for p in v)
    fs.extend(tuple(ni + k for k in face) for face in f)
    ids.extend([pal.setdefault(mat, len(pal))] * len(f))


def box(x, y, z, w, d, h, c, be=0.025, rot=0, tilt=0, yaw=0):
    center = Vector((x, y, z))
    m = Euler((tilt, rot, yaw)).to_matrix()
    coords = [
        (m @ Vector((a * w / 2, bb * d / 2, k * h / 2))) + center
        for k in [-1, 1]
        for a, bb in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    ]
    push(
        coords,
        [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)],
        c,
        min(min(abs(w), abs(d), abs(h)) * 0.31, be),
    )


def drum(lo, hi, r, r2, c, n, be):
    lo, hi = Vector(lo), Vector(hi)
    axis = hi - lo
    if axis.length < 0.0001:
        return
    m = axis.to_track_quat("Z", "Y").to_matrix()
    ring = [m @ Vector((cos(i * tau / n), sin(i * tau / n), 0)) for i in range(n)]
    pts = [lo + p * r for p in ring] + [hi + p * r2 for p in ring]
    f = [tuple(reversed(range(n))), tuple(range(n, n + n))] + [
        (j, (j + 1) % n, (j + 1) % n + n, j + n) for j in range(n)
    ]
    push(pts, f, c, min(be, r * 0.16, r2 * 0.16, axis.length * 0.24))


def cyl(x, y, z, r, h, c, n=16, axis="z", be=0.012):
    dx = Vector((x, y, z))
    dh = Vector((axis == "x", axis == "y", axis == "z")) * (h * 0.5)
    drum(dx - dh, dx + dh, r, r, c, n, be)


def cone(x, y, z, r1, r2, h, c, n=16):
    drum((x, y, z - h * 0.5), (x, y, z + h * 0.5), max(0.001, r1), max(0.001, r2), c, n, 0.008)


def rod(a, b, r, c, n=12):
    drum(a, b, r, r, c, n, 0.005)


def pipe(pts, r, c):
    for a, z in zip(pts, pts[1:]):
        rod(a, z, r, c)
    for p in pts[1:-1]:
        ball(*p, r, c)


def ball(x, y, z, r, c):
    n = 10
    vs = [
        (
            x + r * cos(i * tau / n) * sin(j * pi / 6),
            y + r * sin(i * tau / n) * sin(j * pi / 6),
            z - r * cos(j * pi / 6),
        )
        for j in range(1, 6)
        for i in range(n)
    ] + [(x, y, z - r), (x, y, z + r)]
    fs = [
        (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i)
        for j in range(4)
        for i in range(n)
    ]
    fs.extend(
        [(50, (i + 1) % n, i) for i in range(n)] + [(51, 40 + i, 40 + (i + 1) % n) for i in range(n)]
    )
    push(vs, fs, c, 0)


def glyph(index, x, y, z, w):
    u = w / 16
    for j, row in enumerate(pixel["rows"]):
        for i, ch in enumerate(row[index * 16 : (index + 1) * 16]):
            if ch != ".":
                box(x + (i - 7.5) * u, y, z + (7.5 - j) * u, u, 0.018, u, pixel["legend"][ch], 0)


def worker(x, y, z, look=1, pose="work", size=1, skin=0, hat="cap"):
    global label, lmat, workers
    workers += 1
    old = label
    label = "Worker " + str(workers) + " | " + pose
    lmat = (
        Matrix.Translation((x, y, z))
        @ Matrix.Rotation(radians(34 * look), 4, "Z")
        @ Matrix.Scale(size, 4)
    )
    cloth, shade, shine = [
        ("amber", "rust", "yellow"),
        ("green", "pine", "mint"),
        ("blue", "navy", "aqua"),
    ][team]
    face = ["#ffbd84", "#a66142", "#ffdbb5", "#d98c62"][skin % 4]
    nose = ["#f29c68", "#89482b", "#f9b47f", "#b76944"][skin % 4]
    hair = ["#50272b", "#291e28", "#864922", "#281e26"][skin % 4]
    # Shift an overlapping pair of arms by a little on the return stroke.
    # Both feet remain planted. Shoulders lean over the control at contact.
    t = phase + 0.24 * (workers - 1)
    stroke = (1 - cos(t)) * 0.5
    swing = sin(t)
    # Work boots, cargo pants and overalls.
    sit = pose == "sit"
    h = -0.36 if sit else 0
    for i in (-1, 1):
        a = i * 0.167
        box(a, -0.07 - 0.32 * sit, 0.114, 0.3, 0.44, 0.206, "ink", 0.046)
        box(a, -0.10 - 0.32 * sit, 0.06, 0.31, 0.465, 0.092, "black", 0.03)
        box(a, -0.32 * sit, 0.32 if sit else 0.406, 0.266, 0.311, 0.30 if sit else 0.482, "slate")
        if sit:
            box(a, -0.16, 0.483, 0.278, 0.589, 0.216, "slate")
    hinge = Matrix.Translation((0, 0, h + 0.7))
    bend = 0.165 if pose in ("work", "sit", "wrench") else 0.082
    lmat = (
        lmat
        @ hinge
        @ Matrix.Rotation(bend * stroke, 4, "X")
        @ Matrix.Rotation(0.089 * swing, 4, "Z")
        @ hinge.inverted()
    )
    box(0, 0, h + 0.747, 0.616, 0.418, 0.219, "ink", 0.04)
    box(0, 0, h + 0.981, 0.655, 0.436, 0.503, cloth, 0.049)
    box(0, 0, h + 0.768, 0.669, 0.451, 0.103, shade)
    box(0, -0.243, h + 0.783, 0.153, 0.036, 0.099, "silver")
    box(0, -0.201, h + 1.181, 0.325, 0.101, 0.142, shade, 0.02)
    for i in [-1, 1]:
        box(i * 0.206, -0.219, h + 1.021, 0.079, 0.034, 0.334, shine, 0.01)
        box(i * 0.206, -0.244, h + 0.936, 0.08, 0.021, 0.075, "white", 0.005)
    # Head, ears and face.
    body = lmat
    neck = Matrix.Translation((0, 0, h + 1.21))
    lmat = (
        body
        @ neck
        @ Matrix.Rotation(0.122 * stroke, 4, "X")
        @ Matrix.Rotation(0.105 * swing, 4, "Z")
        @ neck.inverted()
    )
    box(0, 0.014, h + 1.55, 0.736, 0.631, 0.655, face, 0.072)
    box(0, 0.25, h + 1.649, 0.754, 0.265, 0.572, hair, 0.064)
    box(0, 0.019, h + 1.853, 0.79, 0.70, 0.19, hair, 0.053)
    for i in [-1, 1]:
        box(i * 0.355, 0, h + 1.696, 0.077, 0.367, 0.219, hair, 0.032)
        box(i * 0.372, -0.076, h + 1.491, 0.117, 0.175, 0.154, face, 0.035)
        box(i * 0.176, -0.31, h + 1.549, 0.078, 0.041, 0.129, "black", 0.015)
        box(i * 0.177, -0.31, h + 1.673, 0.125, 0.041, 0.037, hair, 0.008, 0.05 * i)
        box(i * 0.235, -0.305, h + 1.426, 0.11, 0.023, 0.043, nose, 0.008)
    box(0, -0.318, h + 1.451, 0.089, 0.073, 0.072, nose, 0.019)
    box(0.016, -0.309, h + 1.356, 0.111, 0.038, 0.028, hair, 0.007)
    if hat in ("hair", "headset"):
        for i in range(3):
            box(-0.267 + i * 0.176, -0.285, h + 1.801, 0.187, 0.15, 0.189 - 0.031 * i, hair)
        if skin % 2:
            box(0, 0.413, h + 1.678, 0.27, 0.274, 0.297, hair, 0.06)
    if hat in ("cap", "helmet", "beanie"):
        box(0, 0.01, h + 1.917, 0.829, 0.716, 0.304, cloth, 0.086)
        if hat == "helmet":
            box(0, 0.017, h + 2.062, 0.169, 0.725, 0.105, shine, 0.034)
            box(0, -0.026, h + 1.809, 0.923, 0.924, 0.09, cloth, 0.03)
            box(0, -0.36, h + 1.948, 0.183, 0.041, 0.104, "white")
        elif hat == "cap":
            box(-0.019, -0.364, h + 1.812, 0.748, 0.36, 0.079, shade, 0.028)
            box(-0.022, -0.374, h + 1.843, 0.746, 0.354, 0.061, cloth, 0.016)
            box(0, -0.346, h + 1.945, 0.169, 0.044, 0.098, "white", 0.009)
        else:
            box(0, 0, h + 1.81, 0.844, 0.752, 0.14, shade, 0.04)
            ball(0, 0.02, h + 2.107, 0.118, shine)
    if hat in ("headset", "diver", "visor"):
        box(0, 0, h + 1.962, 0.791, 0.145, 0.093, "ink")
        for i in [-1, 1]:
            box(i * 0.418, 0, h + 1.698, 0.073, 0.138, 0.533, "ink")
            box(i * 0.451, -0.051, h + 1.535, 0.147, 0.352, 0.377, cloth, 0.05)
            box(i * 0.521, -0.063, h + 1.534, 0.042, 0.189, 0.236, shade, 0.018)
        if hat == "headset":
            pipe(
                [(0.45, -0.14, h + 1.513), (0.44, -0.342, h + 1.344), (0.215, -0.402, h + 1.34)],
                0.019,
                "ink",
            )
            box(0.18, -0.4, h + 1.34, 0.134, 0.084, 0.083, "ink")
        else:
            box(0, 0.062, h + 1.916, 0.837, 0.787, 0.293, cloth, 0.105)
            box(0, -0.337, h + 1.559, 0.852, 0.118, 0.354, "ink", 0.05)
            box(0, -0.395, h + 1.558, 0.738, 0.04, 0.233, "navy", 0.038)
            for i in [-1, 1]:
                box(i * 0.172, -0.426, h + 1.571, 0.123, 0.036, 0.12, shine)
            if hat == "diver":
                box(0, -0.337, h + 1.293, 0.452, 0.246, 0.178, "steel", 0.056)
                cyl(0, -0.478, h + 1.295, 0.098, 0.097, "ink", 12, "y")
                cyl(0, 0.375, h + 0.95, 0.244, 0.865, "yellow")
    for i in [-1, 1]:
        lmat = body
        hand = i * (look or 1)
        elbow = (i * 0.457, -0.055, h + 0.843)
        wrist = (i * 0.462, -0.129, h + 0.61)
        if pose in ("work", "sit", "carry"):
            elbow = (i * 0.449, -0.214, h + 0.906)
            wrist = (i * 0.277 + 0.112 * look, -0.561, h + (0.993 if pose != "sit" else 1.10))
        elif hand == 1:
            if pose == "point":
                elbow = (i * 0.547, -0.234, h + 1.104)
                wrist = (i * 0.733, -0.517, h + 1.216)
            if pose == "wave":
                elbow = (i * 0.68, -0.121, h + 1.251)
                wrist = (i * 0.751, -0.203, h + 1.664)
            if pose == "wrench":
                elbow = (i * 0.517, -0.158, h + 0.903)
                wrist = (i * 0.602, -0.375, h + 1.052)
            if pose == "drink":
                elbow = (i * 0.528, -0.208, h + 0.952)
                wrist = (i * 0.361, -0.524, h + 1.132)
        # Drive each tool, elbow and hand in 3D rather than moving the whole cutout.
        a = sin(t + i * 0.36)
        if pose in ("work", "sit"):
            lift = 0.5 + 0.5 * cos(t + i * 0.31)
            if team == 2:
                wrist = (wrist[0] + 0.09 * a, wrist[1] - 0.056, wrist[2] + i * 0.21 * sin(t) + 0.07)
            else:
                wrist = (
                    wrist[0] + 0.065 * a,
                    wrist[1] - 0.185 * stroke,
                    wrist[2] + 0.42 * lift - 0.13 * stroke,
                )
            elbow = (elbow[0] + 0.028 * a, elbow[1] + 0.059 * lift, elbow[2] + 0.22 * lift)
        elif pose == "carry":
            wrist = (wrist[0], wrist[1], wrist[2] + 0.16 * stroke)
        elif hand == 1:
            xx, yy, zz = wrist
            if pose == "wave":
                wrist = (xx + i * 0.19 * swing, yy - 0.18 * stroke, zz - 0.11 * stroke)
            elif pose == "point":
                wrist = (xx - 0.109 * i * stroke, yy - 0.14 * stroke, zz + 0.18 * cos(t))
            elif pose == "drink":
                wrist = (xx - 0.177 * i * stroke, yy + 0.042 * stroke, zz + 0.218 * stroke)
            elif pose == "wrench":
                wrist = (xx + 0.09 * a, yy - 0.12 * stroke, zz + 0.185 * cos(t))
            elbow = (elbow[0], elbow[1] - 0.06 * stroke, elbow[2] + 0.096 * cos(t))
        else:
            wrist = (wrist[0], wrist[1] + 0.126 * a, wrist[2] + 0.058 * stroke)
        rod((i * 0.306, 0, h + 1.113), elbow, 0.137, cloth, 8)
        ball(*elbow, 0.132, cloth)
        rod(elbow, wrist, 0.105, shade if hat == "diver" else face, 8)
        box(*wrist, 0.20, 0.216, 0.206, face, 0.045)
        if hand == 1 and pose == "wrench":
            xx, yy, zz = wrist
            box(xx, yy, zz + 0.209, 0.071, 0.09, 0.436, "silver")
            for v in [-1, 1]:
                box(xx + 0.091 * v, yy, zz + 0.458, 0.069, 0.10, 0.16, "silver")
            box(xx, yy, zz + 0.397, 0.217, 0.096, 0.081, "silver")
        if hand == 1 and pose == "drink":
            xx, yy, zz = wrist
            cyl(xx, yy, zz + 0.139, 0.118, 0.209, "white", 12)
            cyl(xx, yy, zz + 0.251, 0.087, 0.018, "wood", 12)
    if pose == "carry":
        lmat = body @ Matrix.Translation((0, 0, 0.16 * stroke))
        x = 0.113 * look
        box(x, -0.609, h + 1.016, 0.459, 0.402, 0.456, shade, 0.05)
        box(x, -0.64, h + 1.208, 0.491, 0.371, 0.128, cloth)
        box(x, -0.832, h + 1.036, 0.192, 0.037, 0.125, shine)
    lmat = Matrix.Identity(4)
    label = old


def floorbase(s, t):
    # Exposed layers under the workplace, including the team service line.
    material1, material2 = [
        ("steel", "ink"),
        ("wood", "#794734"),
        ("wood", "#855433"),
        ("#946046", "#57342e"),
        ("#905941", "#4d3530"),
        ("steel", "slate"),
        ("#9f6941", "#5e4036"),
        ("slate", "ink"),
        ("slate", "ink"),
        ("steel", "navy"),
        ("silver", "navy"),
        ("navy", "ink"),
        ("#6a414c", "#2b1d3a"),
    ][s]
    # The contact surface for each ten-unit set meets the live keys along
    # the front edge. The surrounding room is built in the team scripts.
    box(0, 0, -0.082, 10.2, 3.24, 0.164, material1, 0.04)
    box(0, 0, -0.186, 10.1, 3.2, 0.058, material2, 0.012)


# Only the glass belongs in the sprite. Project its front face through the
# same orthographic camera to mount the live labels inside each machine.
field_w, field_h = 10.8, 4.5
elevation, target_z = radians(10), 1.76
panels = []


def panel(x, y, z, w, h, style):
    box(x, y, z, w, 0.026, h, ["#2e2015", "#06231b", "#0d3558"][team], 0.006)
    x0 = 0.5 + (x - w / 2) / field_w
    y0 = 0.5 - ((z + h / 2 - target_z) * cos(elevation) + (y - 0.013) * sin(elevation)) / field_h
    size = (x0, y0, w / field_w, h * cos(elevation) / field_h)
    assert min(size) > 0 and x0 + size[2] < 1 and y0 + size[3] < 1, (stage, team, style)
    spec = [style, *(round(v * 100, 4) for v in size)]
    if not frame:
        assert len(panels) == team, (stage, team, "duplicate screen")
        panels.append(spec)
    else:
        assert spec == panels[team], (stage, team, "moving screen")


def point(o, t):
    o.rotation_euler = (Vector(t) - o.location).to_track_quat("-Z", "Y").to_euler()


def light(l, t, c, p, size):
    b.ops.object.light_add(type="AREA", location=l)
    o = b.context.object
    o.data.energy = p
    o.data.color = rgb(c)[:3]
    o.data.shape = "DISK"
    o.data.size = size
    point(o, t)


light((-11, -9, 14), (0, 0, 1), "fff0df", 3020, 15)
light((11, -6, 11), (3, 0, 1), "e5f3ff", 2510, 14)
light((3, 4, 10), (0, 0, 1), "c4eeff", 2380, 8)
light((-1, -10, 3), (0, 0, 1), "fcfaff", 890, 9)
sc.world = b.data.worlds.new("Ambient")
sc.world.use_nodes = True
sc.world.node_tree.nodes["Background"].inputs[0].default_value = rgb("d0daef")
sc.world.node_tree.nodes["Background"].inputs[1].default_value = 0.44
b.ops.object.camera_add(location=(0, -28, target_z + 28 * tan(elevation)))
cam = b.context.object
point(cam, (0, 0, target_z))
sc.camera = cam
cam.data.type = "ORTHO"
cam.data.ortho_scale = field_w * 3
sc.render.engine = "CYCLES"
prefs = b.context.preferences.addons["cycles"].preferences
for backend in ("OPTIX", "METAL", "CUDA", "HIP"):
    try:
        prefs.compute_device_type = backend
    except TypeError:
        continue
    prefs.get_devices()
    if any(d.type == backend for d in prefs.devices):
        for device in prefs.devices:
            device.use = device.type == backend
        sc.cycles.device = "GPU"
        break
sc.cycles.samples = 12
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.render.resolution_x = 3 * 576
sc.render.resolution_y = 240
sc.render.resolution_percentage = 100
sc.view_settings.view_transform = "AgX"
sc.view_settings.look = "AgX - Medium High Contrast"
sc.render.film_transparent = True
sc.render.image_settings.color_mode = "RGBA"
pools = {}
lmat = Matrix.Identity(4)
angle = 0
for part in ["power", "chips", "water"]:
    p = os.path.join(root, part + ".py")
    exec(compile(open(p, encoding="utf8").read(), p, "exec"))
names = [
    "Laptop",
    "Bedroom",
    "Mom",
    "Gary",
    "Neighborhood",
    "Town",
    "County",
    "Ohio",
    "USA",
    "North America",
    "Continents",
    "Oceans",
    "Planet",
]
args = sys.argv[sys.argv.index("--") + 1 :]
out = os.path.abspath(args[0])
os.makedirs(out, exist_ok=True)
pilot = "--pilot" in args
stages = [int(n) for n in args[1:] if n != "--pilot"] or range(len(names))
for stage in stages:
    print("Building", stage, flush=True)
    panels.clear()
    for frame in range(1 if pilot else 12):
        phase = frame * tau / 12
        for team, build in enumerate([build_power, build_chips, build_water]):
            workers = 0
            label = ["Electricity", "Clickers", "Cooling"][team]
            teamcoll = sc.collection
            offset = ((team - 1) * field_w, 0, 0)
            floorbase(stage, team)
            build(stage)
            assert workers > 0, (stage, team)
            assert len(panels) > team, (stage, team, "missing screen")
            flush()
        sc.render.filepath = os.path.join(out, "%02d-%02d.png" % (stage, frame))
        b.ops.render.render(write_still=True)
        b.data.batch_remove(ids=list(b.data.meshes))
    with open(os.path.join(out, "%02d.json" % stage), "w", encoding="utf8") as f:
        json.dump(panels, f)
