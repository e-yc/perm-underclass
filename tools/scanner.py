"""Blender 5.2: blender -b --factory-startup -P tools/scanner.py -- assets/scanner.glb"""

import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix

# Coordinates match the line in Three.js. Y measures from the floor, Z toward the player.
# Build disconnected solids in one mesh so that the whole housing draws in one call.
verts, faces, colors = [], [], []


def block(tint, x, y, z, width, height, depth, bevel=0):
    bm = bmesh.new()
    matrix = Matrix.Translation((x, -z, y + height / 2)) @ Matrix.Diagonal((width, depth, height, 1))
    bmesh.ops.create_cube(bm, size=1, matrix=matrix)
    if bevel:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=1, affect='EDGES')
    bm.verts.index_update()
    start = len(verts)
    verts.extend(tuple(v.co) for v in bm.verts)
    faces.extend([start + v.index for v in f.verts] for f in bm.faces)
    rgb = tuple(c / 255 for c in bytes.fromhex(tint))
    colors.extend([(*rgb, 1)] * len(bm.verts))
    bm.free()


cream, edge, shade = "eadfc5", "fff8dc", "b5a88f"
ink, navy, slate = "191c33", "343651", "5c6279"
brass, gold, mint = "bb7434", "ffbe44", "73ebc0"

# Rubber feet, stepped shoe, storage cabinet and vent bank.
for x in [-16, 16]:
    block(ink, x, 0, 0, 9, 3, 24, 0.6)
block(navy, 0, 2, 0, 46, 5, 28, 1.2)
block(shade, 0, 7, 0, 41, 2, 24)
block(cream, 0, 9, 0, 43, 29, 25, 1.7)
for x in range(-16, 5, 4):
    block(navy, x, 12, 12.6, 2, 8, 0.6)
for z in [-8, -4, 0, 4, 8]:
    block(slate, -21.55, 12, z, 0.5, 9, 2)
block(brass, 13, 13, 12.6, 8, 6, 0.8)
block(gold, 13, 14, 13.1, 8, 5, 0.6)

# LED window (lit by scanner.js) and a raised mechanical key.
block(shade, 0, 23, 12.5, 40, 13, 2, 0.8)
block(navy, 0, 24, 13.5, 39, 12, 1.5, 0.6)
block(ink, -5, 26, 14.25, 25, 8, 0.5)
block(ink, 13, 25.5, 14.25, 9, 9, 0.5)
block(brass, 13, 26.5, 14.5, 7, 7, 0.6)
block(gold, 13, 27.5, 14.8, 7, 6, 0.4)

# A narrow throat with guide rails. The head overhangs the cabinet.
block(ink, 0, 38, -1, 35, 10, 20)
block(slate, 0, 40, 9, 26, 2, 0.5)
for x in [-17, 17]:
    block(shade, x, 38, 0, 5, 10, 22, 0.6)
    block(brass, x, 40, 11, 4, 6, 1)
block(navy, 0, 48, 0, 46, 3, 27, 0.8)
block(cream, 0, 51, 0, 50, 11, 30, 1.7)
block(ink, -4, 54, 14.7, 33, 4, 0.9)
block(mint, -4, 55, 15.1, 29, 1.8, 0.3)
for x in [16, 20]:
    block(brass, x, 54, 15, 2, 4, 0.5)
for z in [-8, -4, 0, 4, 8]:
    block(navy, -25, 54, z, 0.5, 4, 2)

# Dark gasket, mint platen with a broad reflection, and brass registration marks.
block(edge, 0, 61, 0, 48, 2, 28, 0.8)
block(ink, 0, 62.7, 0, 43, 1.2, 24, 0.4)
block("388b93", 0, 63.8, 0, 39, 0.12, 20)
block("5ac5b2", 0, 63.92, 0, 38, 0.04, 18)
block("a6f8cd", -11, 63.96, 0, 4, 0.04, 18)
block("a6f8cd", -6, 63.96, 0, 1, 0.04, 18)
for x in [-22.5, 22.5]:
    for z in [-9, 9]:
        block(gold, x, 63, z, 2, 1, 6)

mesh = bpy.data.meshes.new("Optical scanner")
mesh.from_pydata(verts, [], faces)
mesh.update()
paint = mesh.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="POINT")
for sample, color in zip(paint.data, colors):
    sample.color_srgb = color

obj = bpy.data.objects.new(mesh.name, mesh)
bpy.context.collection.objects.link(obj)
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.context.view_layer.objects.active = obj
bpy.ops.export_scene.gltf(
    filepath=str(Path(sys.argv[sys.argv.index("--") + 1]).resolve()),
    export_format="GLB", use_selection=True, export_yup=True,
    export_materials="NONE", export_texcoords=False, export_animations=False,
    export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True,
)
