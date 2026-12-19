"""Build the faceted prints in a new Blender process.

After -- pass the folder containing catalog.json and its 8-column PNGs.
Optional sheet names restrict the export to those sheets. All coordinates
are in the same space as the scanner models (Y up, Z toward the player).
"""

from itertools import groupby
from math import radians, ceil
import gzip
import json
from pathlib import Path
import sys
import bpy
from mathutils import Quaternion
from importlib import import_module

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here.parent / "miniatures")]
from mesh import Model

args = sys.argv[sys.argv.index("--") + 1 :]
out = Path(args[0]).resolve()
catalog = json.loads((out / "catalog.json").read_text(encoding="utf8"))
bpy.ops.wm.read_factory_settings(use_empty=True)
enamel = bpy.data.materials.new("Painted enamel")
enamel.use_nodes = True
paint = enamel.node_tree.nodes.new("ShaderNodeVertexColor")
paint.layer_name = "Paint"
paint.location = (-320, 240)
shader = enamel.node_tree.nodes.get("Principled BSDF")
enamel.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
shader.inputs["Roughness"].default_value = 0.46


def inks(file, count):
    sheet = bpy.data.images.load(str(out / (file + ".png")))
    sheet.colorspace_settings.name = "Non-Color"
    w, h = sheet.size
    assert w == 512 and h == 64 * ceil(count / 8)
    pixels = bytes(round(255 * c) for c in sheet.pixels[:])
    bpy.data.images.remove(sheet)
    for tile in range(count):
        ink = {}
        for y in range(64):
            for x in range(64):
                k = 4 * ((h - 1 - y - 64 * (tile // 8)) * w + 64 * (tile % 8) + x)
                if pixels[k + 3] >= 128:
                    ink[x, y] = int.from_bytes(pixels[k : k + 3], "big")
        assert len(ink) > 150, (file, tile)
        yield ink


def model(entry, ink):
    index = entry["tile"]
    if entry.get("pack") in ("showtime", "wander", "wildlife", "inventions",
                             "regalia", "wonders", "mythic", "beyond",
                             "kitchen", "playroom", "pets", "keepsakes2"):
        module = entry["pack"]
    elif entry.get("pack") == "branches":
        module = next(name for end, name in [
            (5, "playoffs"), (11, "expedition"), (16, "cosmos"), (20, "bakery"), (24, "carnival")
        ] if index < end)
    elif entry.get("pack"):
        index += 16 * (int(entry["pack"].removeprefix("prints")) - 1)
        module = ("treasures", "workshop", "legends", "horizon")[index // 64]
    else:
        module = "collection"
    m = Model()
    import_module(module).build(m, index, ink)
    assert m.faces, entry["name"]
    extent = [max(a) - min(a) for a in zip(*m.points)]
    assert min(extent) > 0, entry["name"]
    if extent[2] > max(extent[:2]):
        # Preserve the game's unit front silhouette for long objects.
        ratio = max(extent[:2]) / extent[2]
        for p in m.points:
            p.z *= ratio
    obj = m.build(entry["art"], enamel)
    obj["design"] = entry["name"]
    print("Built", entry["art"], sum(len(f) - 2 for f in m.faces), flush=True)
    return obj


def export_selected(raw):
    result = bpy.ops.export_scene.gltf(
        filepath=str(raw),
        use_selection=True,
        export_format="GLB",
        export_yup=True,
        export_materials="NONE",
        export_normals=True,
        export_texcoords=False,
        export_vertex_color="ACTIVE",
        export_active_vertex_color_when_no_material=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
    )
    assert result == {"FINISHED"}


def sheet_name(entry):
    return entry.get("pack", "discoveries")


assert len({entry["art"] for entry in catalog}) == len(catalog)
assert set(args[1:]) <= {sheet_name(entry) for entry in catalog}
objects = []
portrait = None
for file, group in groupby(catalog, sheet_name):
    if args[1:] and file not in args[1:]:
        continue
    entries = list(group)
    assert [e["tile"] for e in entries] == list(range(len(entries)))
    bpy.ops.object.select_all(action="DESELECT")
    for entry, ink in zip(entries, inks(file, len(entries))):
        if entry["art"] == "mix_album_painting":
            portrait = ink
        obj = model(entry, ink)
        obj.select_set(True)
        objects.append(obj)
    raw = out / (file + ".glb")
    export_selected(raw)
    (out / (file + ".glb.gz")).write_bytes(gzip.compress(raw.read_bytes(), compresslevel=9, mtime=0))

# Family Vault reuses the portrait's paint, but ships outside the 46-tile pack.
if portrait is not None:
    import vault
    bpy.ops.object.select_all(action="DESELECT")
    m = Model()
    vault.build(m, portrait)
    obj = m.build("vault", enamel)
    obj["design"] = "Family Vault"
    obj.select_set(True)
    export_selected(out / "vault.glb")
    objects.append(obj)

# Arrange the sheet in the editable file only. The GLB loader expects all
# node transforms to be identity and reads each object by mesh name.
cols = 16 if len(objects) > 64 else 8
rows = ceil(len(objects) / cols)
for i, obj in enumerate(objects):
    obj.location = ((i % cols - (cols - 1) / 2) * 1.45, 0, ((rows - 1) / 2 - i // cols) * 1.4)
    obj.rotation_euler = (radians(15), 0, radians(-24))
    obj.name = obj["design"]
bpy.ops.object.select_all(action="DESELECT")
for area in bpy.context.screen.areas:
    if area.type == "VIEW_3D":
        space = area.spaces.active
        space.overlay.show_overlays = False
        space.shading.type = "SOLID"
        space.shading.color_type = "VERTEX"
        space.shading.light = "STUDIO"
        space.region_3d.view_perspective = "ORTHO"
        space.region_3d.view_location = (0, 0, 0)
        space.region_3d.view_rotation = Quaternion((1, 0, 0), radians(90))
        space.region_3d.view_distance = max(cols * 1.1, rows * 1.8)
sheets = set(args[1:]) or {sheet_name(e) for e in catalog}
if len(sheets) == 1:
    scene = next(iter(sheets))
elif sheets <= {"regalia", "wonders", "mythic", "beyond"}:
    scene = "rare"
elif sheets <= {"kitchen", "playroom", "pets", "keepsakes2"}:
    scene = "middle"
else:
    scene = "collection" if "discoveries" in sheets else "regular" if "prints1" in sheets else "workshop"
bpy.ops.wm.save_as_mainfile(filepath=str(out / (scene + ".blend")), compress=True)
