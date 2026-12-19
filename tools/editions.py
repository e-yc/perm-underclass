"""Build the three collectible editions in a fresh Blender 5.2 process.

blender -b --factory-startup -P tools/editions.py
Optionally append -- DIRECTORY to read the 64px reference PNGs and write the
GLBs there. The artwork supplies screen printing. All relief is modeled, with
no textures, runtime image decoding, or materials required by the game.
"""

from collections import defaultdict
from pathlib import Path
import sys

import bpy

DIR = (Path(sys.argv[sys.argv.index("--") + 1]) if "--" in sys.argv else
       Path(__file__).resolve().parents[1] / "assets" / "editions")


class Model:
    """Integer grid, image X/Y (down), depth increasing towards the viewer."""

    def __init__(self, name):
        self.name = name
        self.cells = {}
        art = bpy.data.images.load(str((DIR / (name + ".png")).resolve()))
        art.colorspace_settings.name = "Non-Color"  # read the original sRGB bytes
        assert tuple(art.size) == (64, 64)
        pixels = art.pixels[:]
        self.ink = {(x, 63-y): int.from_bytes(bytes(round(v*255) for v in pixels[i:i+3]), "big")
                    for y in range(64) for x in range(64)
                    if pixels[(i := 4*(64*y+x))+3] > .5}
        bpy.data.images.remove(art)

    def block(self, x, y, w, h, back, front, color, trim=0):
        """A stepped rectangular solid. A None color cuts right through it."""
        for j in range(h):
            skip = max(0, trim-min(j, h-1-j))
            for i in range(skip, w-skip):
                for z in range(back, front):
                    key = (x+i, y+j, z)
                    if color is None:
                        self.cells.pop(key, None)
                    else:
                        self.cells[key] = color

    def panels(self):
        # Work in cyclic face coordinates. Combine contiguous coplanar cells
        # of the same color and discard every enclosed face before export.
        planes = defaultdict(set)
        for point, color in self.cells.items():
            for axis in range(3):
                d, u, v = point[axis:] + point[:axis]
                for sign in (-1, 1):
                    neighbor = point[:axis] + (d+sign,) + point[axis+1:]
                    if neighbor not in self.cells:
                        planes[axis, sign, d+(sign > 0), color].add((u, v))
        for (axis, sign, d, color), cells in planes.items():
            for u, v in sorted(cells, key=lambda p: (p[1], p[0])):
                if (u, v) not in cells:
                    continue
                r, b = u+1, v+1
                while (r, v) in cells:
                    r += 1
                while all((i, b) in cells for i in range(u, r)):
                    b += 1
                cells.difference_update((i, j) for i in range(u, r) for j in range(v, b))
                quad = [(d, u, v), (d, r, v), (d, r, b), (d, u, b)]
                if sign > 0:
                    quad.reverse()  # Y goes down on the grid
                yield [p[-axis:]+p[:-axis] for p in quad], color

    def build(self):
        coords = list(zip(*self.cells))
        cx, cy, cz = ((min(c)+max(c)+1)/2 for c in coords)
        scale = 1 / max(max(c)-min(c)+1 for c in coords[:2])
        verts, faces, colors, keys = [], [], [], {}
        depth = scale * .95
        for quad, rgb in self.panels():
            face = []
            for x, y, z in quad:
                key = (x, y, z, rgb)
                if key not in keys:
                    keys[key] = len(verts)
                    # Blender Y -> glTF -Z. Blender Z -> glTF Y.
                    verts.append(((x-cx)*scale, (cz-z)*depth, (cy-y)*scale))
                    colors.extend((((rgb >> n) & 255)/255 for n in (16, 8, 0)))
                    colors.append(1.)
                face.append(keys[key])
            faces.append(face)
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(verts, [], faces)
        mesh.update()
        attr = mesh.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="POINT")
        attr.data.foreach_set("color_srgb", colors)
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        print(self.name, len(faces)*2, "triangles")
        return obj

    def export(self):
        obj = self.build()
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        result = bpy.ops.export_scene.gltf(
            filepath=str((DIR / (self.name + ".glb")).resolve()),
            use_selection=True, export_format="GLB", export_yup=True,
            export_materials="NONE", export_normals=True, export_texcoords=False,
            export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True,
            export_animations=False, export_cameras=False, export_lights=False)
        assert result == {"FINISHED"}


def scorecard():
    m = Model("scorecard")
    b = m.block
    # Two laminations of wood and a stack of graph paper.
    b(12, 6, 40, 54, 0, 3, 0x592D18, 1)
    b(13, 7, 38, 52, 0, 4, 0x9A5328, 1)
    b(13, 8, 1, 49, 3, 4, 0xCE744C)
    b(14, 7, 36, 1, 3, 4, 0xD78451)
    b(15, 10, 34, 47, 4, 5, 0x60351F)
    b(16, 11, 32, 45, 4, 6, 0xF9FED4)
    b(19, 18, 26, 33, 5, 6, 0x748DD3)
    for x, w in [(20, 3), (24, 4), (29, 3), (33, 3), (37, 3), (41, 3)]:
        for y in range(19, 51, 4):
            b(x, y, w, 3, 5, 6, 0xFCFBFC)

    # Brass spring jaw, hanging eyelet and two raised steel rivets.
    b(21, 4, 22, 11, 3, 8, 0x471D0C, 1)
    b(22, 5, 20, 9, 6, 9, 0xF9CC61, 1)
    b(23, 6, 18, 7, 8, 9, 0xECBD03)
    b(23, 10, 18, 3, 8, 10, 0xCC8B01)
    b(22, 5, 10, 1, 8, 9, 0xFFFBDF)
    b(28, 0, 8, 8, 4, 8, 0x592D18, 2)
    b(29, 1, 6, 7, 7, 9, 0xECBD03, 1)
    b(30, 3, 4, 4, 8, 9, 0xFFFBDF, 1)
    b(31, 4, 2, 2, 3, 10, None)
    for x in (24, 36):
        b(x, 7, 4, 4, 8, 10, 0x471D0C, 1)
        b(x+1, 8, 2, 2, 9, 11, 0xFCFBFC)

    # Baseball overlaps the corner of the board. The shell continues behind
    # the visible rim, and the red stitches follow its stepped curvature.
    for y in range(41, 63):
        for x in range(34, 56):
            r2 = (x-44.5)**2 + (y-51.5)**2
            if r2 > 122:
                continue
            half = 2 + sum(r2 < r for r in (112, 95, 74, 50, 24))
            z = 11+half
            leather = 0x131F3D if r2 > 98 else 0x96A6E3 if x+y > 102 else 0xFCFBFC
            b(x, y, 1, 1, 11-half, z, leather)
            if m.ink.get((x, y)) == 0xA71D37:
                b(x, y, 1, 1, z-1, z+1, 0xBD2241)
    return m


def secret():
    m = Model("secret")
    b = m.block
    # Hardback, paper signatures stepping out below the cover and a tab.
    b(9, 8, 43, 48, 0, 2, 0x240E46, 2)
    b(10, 9, 41, 46, 0, 1, 0x6E397E, 2)
    for z, shade in enumerate((0x949396, 0xD8D7D8, 0xBCBBBB, 0xFEFCF5), 2):
        b(12, 10, 38, 45-z, z, z+1, shade, 1)
    b(50, 26, 6, 12, 2, 6, 0x240E46, 2)
    b(51, 28, 4, 8, 5, 7, 0x6E397E, 1)
    b(51, 28, 3, 1, 6, 7, 0xAD53BE)
    b(9, 8, 43, 40, 6, 8, 0x240E46, 2)
    b(10, 9, 40, 38, 7, 8, 0x6E397E, 1)
    b(18, 9, 31, 2, 7, 8, 0xAF59C3)
    b(10, 10, 7, 43, 1, 8, 0x3B2354, 2)
    b(11, 9, 6, 39, 5, 9, 0xAD53BE, 1)
    b(16, 9, 2, 38, 7, 9, 0x240E46)

    # Teal binding straps actually wrap around the spine to the back.
    for y in (11, 24, 36):
        b(8, y, 6, 10, 0, 10, 0x240E46, 1)
        b(8, y+1, 5, 8, 0, 10, 0x0A6876, 1)
        b(9, y+1, 3, 7, 9, 11, 0x00E2D6, 1)

    # Foil heart. Lift its gold and white glints above the dark edging.
    for y in range(18, 32):
        for x in range(21, min(38, 62-y)):
            color = m.ink[x, y]
            if color in (0x6E397E, 0x6B377D, 0x673675, 0x3B2354):
                continue
            h = 9 if color < 0x400000 else 10 if color < 0xD00000 else 11
            b(x, y, 1, 1, 8, h, color)

    # Faceted diagonal pencil with a sharpened wooden point, graphite,
    # lacquer, and a silver ferrule. u runs across the pencil, not along it.
    for y in range(19, 52):
        left = 63 if y < 44 else (64, 65, 65, 66, 67, 67, 67, 69)[y-44]
        right = min(74, 67+2*(y-19), 71+2*(51-y))
        for u in range(left, right):
            x = u-y
            color = m.ink[x, y]
            bevel = min(u-left, right-1-u, 2)
            z = 12+bevel
            if x-y > 16:
                z += 1
            if x-y < -24:
                z -= 1
            b(x, y, 1, 1, 8, z-1, 0x9B5F20 if x-y < 16 else 0x725669)
            b(x, y, 1, 1, z-1, z, color)
    return m


def audio():
    m = Model("audio")
    b = m.block
    # Split injection-molded shell, dark seam and a recessed label.
    b(7, 15, 50, 34, 0, 8, 0x0C0621, 2)
    for z in (0, 5):
        b(7, 15, 50, 34, z, z+3, 0x239FAD, 2)
    b(8, 16, 48, 32, 0, 9, 0x57DACE, 1)
    b(9, 16, 45, 1, 8, 9, 0x9AF4E7)
    b(11, 19, 41, 20, 8, 9, 0x0C0621, 2)
    b(12, 20, 39, 18, 8, 9, 0xFCFBFC, 1)
    b(12, 27, 39, 11, 8, 9, 0xC62D8E, 1)
    for y in (29, 31):
        b(12, y, 39, 1, 8, 9, 0xFCFBFC)
    for y in range(18, 28):
        for x in range(24, 36):
            color = m.ink[x, y]
            if color in (0xEA4982, 0xAE1117):
                b(x, y, 1, 1, 9, 11, color)
            elif color < 0x110000:
                b(x, y, 1, 1, 9, 10, 0x0C0621)

    # Recessed tape window and hubs. Cut through the shell so that the
    # square drives and the white reel teeth read from either direction.
    b(17, 28, 27, 8, 7, 9, 0x0C0621, 1)
    b(26, 30, 9, 4, 7, 9, None)
    b(26, 30, 9, 4, 6, 7, 0xA44CC9)
    b(26, 30, 9, 1, 6, 7, 0xD992EB)
    for x in (21, 40):
        b(x-3, 29, 6, 6, 0, 10, 0x431479, 2)
        b(x-2, 30, 4, 4, 0, 11, 0xFCFBFC, 1)
        b(x-2, 30, 4, 4, 1, 10, 0xA44CC9, 1)
        b(x-1, 31, 2, 2, 0, 11, None)
    for x in (9, 52):
        for y in (17, 44):
            b(x, y, 3, 3, 0, 10, 0x431479)
            b(x+1, y+1, 1, 1, 8, 10, None)
            b(x+1, y+1, 1, 1, 7, 8, 0x0C0621)

    # Stepped head guard, alignment bores and openings for the capstans.
    b(16, 41, 30, 8, 0, 10, 0x0C0621, 2)
    b(17, 42, 28, 7, 0, 11, 0x57DACE, 1)
    for x, w, h in ((19, 3, 5), (24, 2, 3), (36, 2, 3), (40, 3, 5)):
        b(x-1, 43, w+2, min(6, h+2), 1, 10, 0x0C0621, 1)
        b(x, 44, w, h, 0, 11, None, int(w == 3))
    return m


if __name__ == "__main__":
    for build in (scorecard, secret, audio):
        build().export()
