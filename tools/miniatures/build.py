"""blender -b --factory-startup --python-exit-code 1 -P tools/miniatures/build.py -- OUTPUT_DIR [names...]"""
from math import radians, ceil
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mesh import Model
import keepsakes, equipment, curios, figures, trimmings

args = sys.argv[sys.argv.index("--")+1:]
out = Path(args[0]).resolve()
out.mkdir(parents=True, exist_ok=True)
catalog = {
    keepsakes: "card homework diary album painting wave",
    equipment: "tape game movies songs voice itself",
    curios: "starter novel vase laws languages seeds",
    figures: "bonsai dinosaur statue seagod mammoth",
    trimmings: "baseball lock sprout pencil trident ribbon controller",
}
builders = {name: module for module, names in catalog.items() for name in names.split()}
details = dict(canopy=figures, skull=figures, clapper=equipment, capsule=equipment,
               breaker=keepsakes, notes=keepsakes)
builders.update(details)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
enamel = bpy.data.materials.new("Hand-painted enamel")
enamel.use_nodes = True
nodes = enamel.node_tree.nodes
paint = nodes.new("ShaderNodeVertexColor")
paint.layer_name = "Paint"
paint.location = (-320, 240)
shader = nodes.get("Principled BSDF")
enamel.node_tree.links.new(paint.outputs["Color"], shader.inputs["Base Color"])
shader.inputs["Roughness"].default_value = .46

objects = []
for name in args[1:] or builders:
    module = builders[name]
    m = Model()
    getattr(module, name)(m)
    obj = m.build(name, enamel)
    objects.append(obj)
    print("Built", name, sum(len(f)-2 for f in m.faces), "triangles", flush=True)

# All geometry in game coordinates, no node transforms, images or per-face material changes.
bpy.ops.export_scene.gltf(
    filepath=str(out/"miniatures.glb"), export_format="GLB", export_yup=True,
    export_materials="NONE", export_normals=True, export_texcoords=False,
    export_vertex_color="ACTIVE", export_active_vertex_color_when_no_material=True,
    export_animations=False, export_cameras=False, export_lights=False)

# Stage a separate, editable collection for the studio proof.
cols = min(len(objects), 6)
rows = ceil(len(objects)/cols)
step = 1.36
for i, obj in enumerate(objects):
    width = min(len(objects)-(i//cols)*cols, cols)
    if obj.name in details or obj.name in catalog[trimmings].split():
        obj.scale *= .74
    obj.location.x = (i%cols-(width-1)/2)*step
    obj.location.z = ((rows-1)/2-i//cols)*step
    obj.rotation_euler = (radians(16), 0, radians(-29 if obj.name not in ('dinosaur','mammoth','voice') else 25))

def place(obj, pos):
    obj.location = pos
    obj.rotation_euler = (-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    scene.collection.objects.link(obj)

camera = bpy.data.cameras.new("Proof")
scene.camera = bpy.data.objects.new("Proof",camera)
place(scene.camera, (0,-11,0))
camera.type = 'ORTHO'
camera.ortho_scale = cols*step+.1
bpy.ops.mesh.primitive_plane_add(size=60, location=(0,.69,0), rotation=(radians(90),0,0))
board = bpy.data.materials.new("Midnight")
board.use_nodes = True
backdrop = board.node_tree.nodes.get("Principled BSDF")
backdrop.inputs["Base Color"].default_value = (.032,.048,.082,1)
backdrop.inputs["Roughness"].default_value = .93
bpy.context.object.data.materials.append(board)
for name,pos,watts,size,tint in [
    ("Key",(-4,-5,6),780,5,(1,.90,.78)), ("Fill",(4,-4,2),480,5,(.69,.8,1)),
    ("Rim",(1,.25,5),530,3,(.67,.87,1))]:
    light = bpy.data.lights.new(name, 'AREA')
    light.energy, light.size, light.color = watts,size,tint
    place(bpy.data.objects.new(name, light), pos)
scene.world = bpy.data.worlds.new("Skylight")
scene.world.color = (.56,.64,.82)
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons["cycles"].preferences
if "OPTIX" in {d[0] for d in prefs.get_device_types(bpy.context)}:
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for device in prefs.devices:
        device.use = device.type == "OPTIX"
        if device.use:
            print("Rendering on", device.name)
            scene.cycles.device = "GPU"
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.render.resolution_x, scene.render.resolution_y = 336*cols, 336*rows
scene.render.resolution_percentage = 100
scene.render.filepath = "//miniatures.png"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(out/"miniatures.blend"), compress=True, relative_remap=False)
bpy.ops.render.render(write_still=True)
