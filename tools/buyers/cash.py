"""Build checkout props and render all flight poses in one orthographic pass.

blender -b --factory-startup --python-exit-code 1 -P tools/buyers/cash.py -- <out>
Copy cash.glb.gz to assets/ and run
cwebp -quiet -q 88 -m 5 -resize 1280 256 <out>/cash.png -o assets/cash.webp
"""
import gzip
import math
from pathlib import Path
import sys

import bpy
from mathutils import Euler, Vector

if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Use an empty background process")
bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
out.mkdir(parents=True, exist_ok=True)
scene = bpy.context.scene
verts, faces, colors = [], [], []
props = {}


# Dimensions in conveyor units, Y up, Z facing the customer.
def block(color, x, y, z, w, h, d, cut=0):
    a, b = w/2, d/2
    ring = [(-a+cut, -b), (a-cut, -b), (a, -b+cut), (a, b-cut), (a-cut, b),
            (-a+cut, b), (-a, b-cut), (-a, -b+cut)] if cut else [(-a,-b), (a,-b), (a,b), (-a,b)]
    start, n = len(verts), len(ring)
    for height in (y-h/2, y+h/2):
        verts.extend((x+u, v-z, height) for u, v in ring)
    colors.extend([(*[v/255 for v in bytes.fromhex(color)], 1)] * (2*n))
    faces.append([start+i for i in reversed(range(n))])
    faces.append([start+n+i for i in range(n)])
    for i in range(n):
        j = (i+1) % n
        faces.append([start+i, start+j, start+j+n, start+i+n])


def finish(kind):
    mesh = bpy.data.meshes.new(kind)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    paint = mesh.color_attributes.new(name="Cash", type='BYTE_COLOR', domain='POINT')
    for v, col in zip(paint.data, colors):
        v.color_srgb = col
    obj = bpy.data.objects.new(kind, mesh)
    scene.collection.objects.link(obj)
    obj.select_set(True)
    props[kind] = obj
    verts.clear()
    faces.clear()
    colors.clear()


def banknote(y):
    # Raised ink, corner stamps and a portrait on the face of the bill.
    block("105239", 0, y, 0, 19, .85, 10)
    block("c4fa95", 0, y+.49, 0, 18.1, .16, 9.1)
    block("39ae63", 0, y+.61, 0, 16.4, .12, 7.6)
    block("126140", 0, y+.71, 0, 6, .12, 8, 1.4)
    block("aeef84", 0, y+.80, -.8, 2.7, .1, 3.4, .45)
    block("aeef84", 0, y+.80, 1.7, 4.1, .1, 1.5, .45)
    for side in (-1, 1):
        block("86e677", 6*side, y+.7, 0, 2.6, .1, 3.2, .45)
        for corner in (-1, 1):
            block("175834", 7.3*side, y+.7, 3.1*corner, 2, .1, 1.5)


banknote(0)
finish("bill")

# Five layers of paper with a continuous amber wrapper.
for i in range(5):
    y = -3.65 + 1.6*i
    block("0b5e40", 0, y, 0, 19.4, .6, 10.5)
    block("64e587" if i % 2 else "c9ffab", 0, y+.78, 0, 19.4, 1, 10.5)
banknote(4.12)
block("ec8f21", 0, .45, 0, 4.8, 9.25, 10.8)
block("ffdf5c", 0, .58, 0, 3.6, 9.14, 10.96)
block("fff591", 0, 5.19, 0, 4, .14, 10.92)
finish("stack")

# Cinched sack with a stepped belly, a bright tie and a stamped coin mark.
for y, h, w, d, tint in [
    (-10, 2, 15, 11, "ac5929"), (-8.5, 1, 17, 12, "e49643"),
    (-4, 8, 18, 13, "ffcb68"), (1, 2, 16, 12, "ffce73"),
    (3, 2, 13, 10, "f3ae50"), (4.8, 1.6, 10, 8, "d98030"),
    (6.3, 1.5, 11, 9, "ba351d"), (7.9, 1.7, 8, 6, "ffc15f"),
]:
    block(tint, 0, y, 0, w, h, d, 2)
for s in (-1, 1):
    block("ffcf78", s*3, 9.45, 0, 6, 2.6, 7, 1)
    block("ffe59d", s*4, 10.75, 0, 4, 1, 6)
    block("cb7835", s*6, -9, 4, 4, 2.8, 3, .6)
block("ff6442", 4.8, 6, 2, 3.4, 2.4, 4)
block("cc3c24", 6.3, 4.3, 2, 2, 2.8, 2)
block("ffe6a3", -5.5, -3, 6.5, 1.1, 6.5, .25)
for z in (-6.56, 6.56):
    for x, y, w, h in [(0,-4,1,10), (0,-.8,6,1.5), (-2.5,-2.4,1.6,2.5),
                       (0,-4,6,1.45), (2.5,-5.6,1.6,2.6), (0,-7.2,6,1.5)]:
        block("603118", x if z > 0 else -x, y, z, w, h, .26)
finish("bag")

# Each ledge catches its own light as the ingot turns.
for y, h, w, d, tint in [
    (-3.8, 1.4, 24, 12, "b44c04"), (-2.15, 1.9, 24, 12, "ff9606"),
    (-.3, 1.8, 22.6, 10.8, "ffb906"), (1.65, 2.1, 21.3, 9.8, "ffcb16"),
    (3.15, .9, 20, 8.8, "ffdf49"),
]:
    block(tint, 0, y, 0, w, h, d, .64)
block("cd6802", 0, 3.63, 0, 8, .14, 7, 3.4)
block("fff7ae", 0, 3.83, 0, 4.3, .3, 4.3, 2)
for s in (-1, 1):
    block("fff598", 0, 2.32, s*4.92, 19.9, .77, .2)
    block("fff9c4", 7*s, 3.74, 0, 2, .3, 6.5, .5)
finish("gold")

glb = out / 'cash.glb'
bpy.ops.export_scene.gltf(
    filepath=str(glb), export_format='GLB', use_selection=True, export_yup=True,
    export_materials='NONE', export_animations=False, export_texcoords=False,
    export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
)
glb.with_suffix('.glb.gz').write_bytes(gzip.compress(glb.read_bytes(), mtime=0))

# Shared mesh data across all poses. First pose matches the prop in hand.
cols, cell = 20, 30
for row, (kind, prop) in enumerate(props.items()):
    mat = bpy.data.materials.new(kind)
    mat.use_nodes = True
    graph = mat.node_tree
    ink = graph.nodes.new("ShaderNodeVertexColor")
    ink.layer_name = "Cash"
    ink.location = (-540, 360)
    bsdf = graph.nodes.get("Principled BSDF")
    graph.links.new(ink.outputs["Color"], bsdf.inputs["Base Color"])
    graph.links.new(ink.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = .23 if kind == 'gold' else .17
    bsdf.inputs["Roughness"].default_value = .24 if kind == 'gold' else .65
    bsdf.inputs["Metallic"].default_value = .32 if kind == 'gold' else 0
    prop.data.materials.append(mat)
    for frame in range(cols):
        obj = prop
        if frame:
            obj = prop.copy()
            scene.collection.objects.link(obj)
        u = frame / (cols-1)
        t, arch = u*u*(3-2*u), math.sin(math.pi*u)
        pitch, yaw = {
            'bill': (59 - 13*math.sin(2*math.pi*u), -12 + 20*t),
            'stack': (29 + 10*arch, -26 + 108*t),
            'bag': (10 + 5*arch, -14 + 24*t),
            'gold': (30 + 10*arch, -25 - 118*t),
        }[kind]
        obj.location = (cell*(frame-(cols-1)*.5), 0, cell*(1.5-row))
        obj.rotation_mode = 'ZXY'
        obj.rotation_euler = Euler((math.radians(pitch), 0, math.radians(yaw)), 'ZXY')
        obj.select_set(False)

camera = bpy.data.cameras.new("Sheet")
camera.type = 'ORTHO'
camera.ortho_scale = cols*cell
camera.clip_end = 2000
scene.camera = bpy.data.objects.new("Sheet", camera)
scene.collection.objects.link(scene.camera)
scene.camera.location = (0, -500, 0)
scene.camera.rotation_euler.x = math.pi/2
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (.4, .44, .52)
for direction, power in [((-.65, -1, 1.42), 2.25), ((.75, .44, 1), 1.05),
                         ((-.04, .25, 1), .23)]:
    sun = bpy.data.lights.new("Key", 'SUN')
    sun.energy = power
    sun.angle = .10 if power < 1 else .22
    sun.use_shadow = False
    lamp = bpy.data.objects.new("Key", sun)
    scene.collection.objects.link(lamp)
    lamp.rotation_euler = (-Vector(direction)).to_track_quat('-Z', 'Y').to_euler()

scene.view_settings.view_transform = 'Standard'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.cycles.max_bounces = 2
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x = cols*128
scene.render.resolution_y = len(props)*128
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = str(out / 'cash.png')
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.overlay.show_overlays = False
        view.shading.color_type = 'VERTEX'
        view.region_3d.view_perspective = 'CAMERA'
        view.region_3d.view_camera_zoom = 16
bpy.ops.wm.save_as_mainfile(filepath=str(out / 'cash.blend'))
bpy.ops.render.render(write_still=True)
