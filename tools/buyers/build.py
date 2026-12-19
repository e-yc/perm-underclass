"""Build the modular customers with Blender 5.2 in a separate process.
blender -b --factory-startup -P tools/buyers/build.py -- <output-directory>
Copy buyers.glb.gz to assets/ and buyer-palette.js to js/.
"""
import gzip
import json
from pathlib import Path
import sys

import bpy

out = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
out.mkdir(parents=True, exist_ok=True)
if not bpy.app.background or bpy.data.filepath:
    raise RuntimeError("Build the kit in a fresh background Blender process.")
bpy.ops.wm.read_factory_settings(use_empty=True)
# PixelLab sheet d3946fe6-fa3b-55ed-8a81-2249bc6744ff. Sample the original
# sprites in 48 x 80 cells so the game and the model source share the paint.
sheet = bpy.data.images.load(str(Path(__file__).with_name("shoppers.png")))
sheet.use_fake_user = True
sheet.pack()
pixels = sheet.pixels[:]
assert tuple(sheet.size) == (192, 160)


def sample(cell, x, y):
    i = 4 * ((159 - (cell // 4 * 80 + y)) * 192 + cell % 4 * 48 + x)
    assert pixels[i+3] > .9
    return ''.join('%02x' % round(t*255) for t in pixels[i:i+3])


def tint(c, f):
    return ''.join('%02x' % min(255, round(f*v)) for v in bytes.fromhex(c))


# Paint in sRGB; sample only flat regions, away from semi-transparent edges.
red, teal, white = sample(0, 21, 13), sample(0, 19, 45), sample(0, 15, 33)
lilac, silver = sample(1, 13, 44), sample(2, 14, 15)
butter, ginger, ocean = sample(2, 12, 47), sample(3, 18, 25), sample(3, 17, 7)
pink, chestnut = sample(4, 22, 5), sample(5, 5, 7)
gold, navy, denim, green = sample(6, 17, 5), sample(6, 14, 37), sample(7, 13, 40), sample(7, 8, 9)
fair, brown, tan = sample(0, 25, 30), sample(1, 9, 20), sample(6, 16, 24)
ink, curls, plum, honey = "231a32", sample(1, 23, 9), "613953", "ffe89a"
red, teal, ocean, pink, green = [tint(c, 1.24) for c in [red, teal, ocean, pink, green]]
skins = [fair, brown, fair, tan, "ffc7a1", "b76042", tan, fair,
         "99513c", "7d4436", brown, fair, tan, "8e4934", "ba6542", "f4ac70"]
hair = [curls, curls, silver, ginger, pink, chestnut, ink, ginger,
        ink, "512834", "efeee6", chestnut, "744bc0", ink, "695450", "48293a"]
hats = [red, gold, "df2436", ocean, pink, red, gold, green,
        "3d96ea", "42dbcb", "a12650", "e55635", "e977ff", "ffb826", "fa732c", "548dcf"]
shirts = [teal, lilac, butter, navy, "373045", red, navy, denim,
          "ae2b52", "36bca2", "ee8450", "4b3b80", "63385d", "318a75", "204454", "6452a5"]
trim = [white, "ffda85", "a25732", gold, pink, white, "ff992b", white,
        honey, white, "553952", "6ee3de", "60dfe7", white, "efb722", honey]
sleeves = [trim[n] if n % 8 in (0, 5, 7) else color for n, color in enumerate(shirts)]

# Local coordinates use X across the belt, Y up and +Z facing the player.
# Small corner cuts retain the block silhouettes under a moving camera.
parts = bpy.data.collections.new("Walk-up buyers")
bpy.context.scene.collection.children.link(parts)
verts, faces, colors = [], [], []


def box(c, x, y, z, w, h, d, cut=0):
    a, b = w/2, d/2
    t = min(cut, a*.9, b*.9)
    ring = [(-a+t, -b), (a-t, -b), (a, -b+t), (a, b-t),
            (a-t, b), (-a+t, b), (-a, b-t), (-a, -b+t)] if t else [(-a,-b), (a,-b), (a,b), (-a,b)]
    start, n = len(verts), len(ring)
    for height in (y-h/2, y+h/2):
        verts.extend((x+u, v-z, height) for u, v in ring)
    colors.extend([(*[v/255 for v in bytes.fromhex(c)], 1)] * (2*n))
    faces.append([start+i for i in reversed(range(n))])
    faces.append([start+n+i for i in range(n)])
    for i in range(n):
        j = (i+1) % n
        faces.append([start+i, start+j, start+n+j, start+n+i])


def finish(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    paint = mesh.color_attributes.new(name="PixelLab", type='BYTE_COLOR', domain='POINT')
    for v, col in zip(paint.data, colors):
        v.color_srgb = col
    obj = bpy.data.objects.new(name, mesh)
    parts.objects.link(obj)
    obj.select_set(True)
    verts.clear()
    faces.clear()
    colors.clear()
    return obj


def head(n):
    k, skin, h, hat = n % 8, skins[n], hair[n], hats[n]
    dark, gleam = tint(h, .74), tint(h, 1.30)
    # The plane of the animated eyes is z = 10, y = 0.
    box(skin, 0, 0, 0, 27, 21, 20, 2)
    box(skin, 0, -11, .15, 23, 2.5, 18, 2)
    box(tint(skin, .91), 0, 6, 10.12, 23, 1.6, .45)
    for s in [-1, 1]:
        box(skin, s*13.6, -2, 3.5, 3.6, 6, 6, .7)
        box(tint(skin,.8), s*14.15, -2, 6.6, 1.6, 2.7, .5)
        box(tint(skin,.90), s*9, -3.6, 10.13, 3.4, 1.7, .47)
    box(dark, 0, 3, -6, 30, 23.5, 11, 2.3)
    box(h, 0, 10, -.5, 30, 10, 23.4, 2)
    for s in [-1, 1]:
        box(h, s*12.7, 5, 5, 4.5, 11, 12.8, .65)
    if k == 0:  # backward cap, snap strap, tufts through opening
        box(hat, 0, 13, -.7, 32, 7, 25, 2.5)
        box(hat, 0, 17, -.7, 25, 3, 20, 2)
        box(tint(hat,.76), 0, 10, -13, 24, 2, 11, 2)
        box(dark, 0, 12.4, 11.9, 12, 5.7, 1)
        box(hat, 0, 10.3, 12.6, 31, 2, 1)
        for x in [-3, 0, 3]:
            box(dark, x, 10.3, 13.2, 1, 1, .4)
        for x, y, w in [(-8, 6, 5), (2, 7.2, 8), (9, 5, 4)]:
            box(gleam, x, y, 11.35, w, 5, 1.6)
        box(hat, 0, 19, 0, 4, 1.5, 4)
    elif k == 1:  # curls, padded headband and cups
        for i, (x, y, w) in enumerate([(-13,8,8),(-9,12,10),(-3,13,9),(4,12,9),(11,10,10),(14,5,7)]):
            box((gleam,h)[i%2], x, y+1, 1, w, w+1, 22+i*.48, 1.4)
            box(h, x+1.4, y-1, 11.9+i*.27, w*.74, 6, 3, 1)
        box(hat, 0, 17.5, 0, 24, 2.7, 6, .7)
        for s in [-1, 1]:
            box(hat, s*14, 12, 0, 5, 8, 6)
            box(hat, s*16, 5, 0, 3, 12, 5)
            box(ink, s*15.5, -1, 1, 5, 11, 13, 1)
            box(hat, s*17.3, -1, 1, 4.5, 9, 11, 1.3)
            box(white, s*19.65, -1, 1, .45, 4, 5)
    elif k == 2:  # bob and open frames leave the eyes free to squint
        box(h, 0, 15, -.5, 25, 4.5, 21, 2)
        for s in [-1, 1]:
            box(h, s*13.6, 0, 1.4, 5, 23, 19, 1)
            box(dark, s*14.1, -10, 1.4, 5, 3, 18)
            box(gleam, s*7, 8, 11.8, 8, 5, 2)
            for x in [s*1.6, s*11.4]:
                box(hat, x, .1, 11.5, 1.5, 7.5, 2)
            for y in [-3.6, 3.9]:
                box(hat, s*6.5, y, 11.6, 10, 1.5, 2.1)
            box(hat, s*13.8, 1.4, 5.7, 4, 1.6, 12.5)
        box(hat, 0, 1.2, 11.6, 4, 1.5, 2.2)
    elif k == 3:  # folded ribbed knit
        box(hat, 0, 13, -.5, 30, 8, 24.3, 2)
        box(hat, 0, 17, -.5, 22, 3, 21, 2)
        box(tint(hat,.80), 0, 9, -.5, 33, 5, 26.6, 1)
        for x in range(-14, 15, 4):
            box(hat, x, 9, 13, 2.8, 5.2, 1)
        box(white, 9, 9, 13.8, 5, 4, 1)
        box(hat, 0, 20, -.5, 8, 5, 9, 1.3)
        for x in [-8, 4, 11]:
            box(gleam, x, 5, 11, 5, 4, 2)
    elif k == 4:  # stepped side sweep and stud
        box(ink, 12, 5, 1, 5.8, 11.6, 21, 1)
        box(h, -4, 14, 1, 22, 7, 23, 1)
        for i in range(5):
            box(h if i%2 else tint(h,1.1), 6-i*4.6, 12.3-i*1.9, 11.6+i*.32, 6, 10, 2.6)
        box(dark, -14, 0, 8, 4.3, 16, 8)
        box(gold, 14.8, -5.3, 6.7, 2, 3, 2)
        for x in [0, 4]:
            box(gleam, x, 14.5, 13.6, 3, 2, 1)
    elif k == 5:  # twin buns and tied bows
        for s in [-1, 1]:
            box(h, s*13, 13, -4, 12, 12, 14, 2)
            box(gleam, s*13, 18, -4, 8, 4, 10, 1)
            box(hat, s*11, 12, 6.8, 4, 6, 10)
            box(hat, s*15, 10, 7, 4.4, 4.4, 10)
            box(gold, s*13, 11.3, 12.4, 2.5, 2.5, 2)
            box(gleam, s*6, 8, 11.3, 7, 5, 2)
            box(gold, s*14, -5, 6.5, 2, 2, 2)
    elif k == 6:  # hard hat and moustache
        box(hat, 0, 12, 0, 32, 9, 24, 2.5)
        box(hat, 0, 16, 0, 25, 4, 22, 2)
        for x in [-9, 0, 9]:
            box(tint(hat,1.15), x, 14, 0, 4, 10, 25, 1.5)
        box(tint(hat,.83), 0, 7.4, 1, 35, 2.4, 29, 1.8)
        box(hat, 0, 8.5, 2, 35.3, 1.5, 28, 2)
        box(white, 0, 12.6, 12.7, 6, 6, 1)
        box(navy, 0, 12.6, 13.4, 2, 4, 1)
        box(navy, 0, 12.6, 13.6, 4, 2, 1)
        for s in [-1, 1]:
            box(h, s*2.8, -4.5, 11, 5.7, 2.4, 2)
            box(h, s*6, -5.5, 10.8, 2, 2.3, 2)
    else:  # frog bucket hat
        box(hat, 0, 12, -.5, 32, 9, 25, 2)
        box(tint(hat,.83), 0, 8, .5, 35, 3, 27, 2)
        for s in [-1, 1]:
            box(hat, s*10, 16, 4, 10, 9, 11, 1)
            box(white, s*10, 16.5, 9.8, 7.3, 7.3, 2, .6)
            box(ink, s*9, 16.5, 11, 3.5, 5, 1)
            box(h, s*12.5, .3, 8, 4, 14, 7)
            for x in [7, 9.5]:
                box(dark, s*x, -3-s*x%2, 10.55, 1.2, 1.1, .6)
        box(ink, 0, 11.5, 12.2, 5, 1, 1)
    return finish('head'+str(n))


def coat(n):
    k, main, edge = n%8, shirts[n], trim[n]
    shade = tint(main, .74)
    box(main, 0, 30.8, 0, 22.5, 19, 14.6, 1.4)
    box(shade, 0, 21, 0, 22.7, 3, 14.9, 1.4)
    if k in (0, 2, 4, 6):
        box(ink if k == 6 else white, 0, 31, 7.5, 5, 18, .8)
        for s in [-1, 1]:
            box(shade, 3*s, 31, 7.9, 1.3, 19, .9)
            box(edge, 5*s, 39, 6.3, 6.5, 3, 5)
        if k == 0:
            box(edge, 0, 22, 7.7, 20, 1, .7)
            box(white, 7, 34, 8.1, 4, 5, 1)
            box(main, 7, 34.8, 8.8, 1, 1.7, .6)
        if k == 2:
            for y in (24, 29, 34):
                box(edge, -2.8, y, 8.5, 1.7, 1.7, 1.2)
            box(shade, 7, 25, 8, 5, 5, 1)
        if k == 4:
            for s in [-1, 1]:
                box(edge, s*5, 36, 7.8, 3, 4, 2)
                box(silver, s*6, 37, 9, 1.6, 1.6, 1)
            box(silver, 0, 21, 8, 5, 3, 1.4)
        if k == 6:
            for s in [-1, 1]:
                box(edge, s*7, 31, 8, 7.5, 19, 1.5)
                box(butter, s*7, 32, 8.9, 2, 15, .6)
                box(white, s*7, 26, 9.3, 7, 2.7, 1)
    elif k == 1:
        box(shade, 0, 39, -3, 25, 6, 18, 2)
        box(main, 0, 39, 0, 24, 4, 17, 2)
        box(shade, 0, 25, 7.8, 15, 6, 2)
        for s in [-1, 1]:
            box(white, 2*s, 35.5, 8.5, 1.2, 7, 1)
            box(edge, 2*s, 32.1, 8.7, 1.5, 2, 1)
    elif k == 3:
        for y in (26, 35):
            box(edge, 0, y, 0, 22.9, 4, 15.2, 1.6)
        box(white, 0, 39, 5.9, 14, 3.6, 5)
    else:
        box(edge, 0, 35, -.2, 22.8, 11.5, 15.3, 1.6)
        box(main, 0, 28, 7.6, 21, 9, 1.5)
        for s in [-1, 1]:
            box(main, s*7, 36, 7.1, 4, 9, 3)
            box(gold, s*7, 34, 9, 2.5, 2.5, 1)
        box(shade, 0, 28, 8.6, 9, 6, 1)
        box(tint(main,1.2), 0, 30.5, 9, 9, 1, .6)
    return finish('coat'+str(n))


bpy.ops.object.select_all(action='DESELECT')
outfits = [(head(i), coat(i)) for i in range(16)]
bpy.context.view_layer.objects.active = outfits[0][0]
glb = out / 'buyers.glb'
bpy.ops.export_scene.gltf(
    filepath=str(glb), export_format='GLB', use_selection=True, export_yup=True,
    export_materials='NONE', export_animations=False, export_texcoords=False,
    export_vertex_color='ACTIVE', export_active_vertex_color_when_no_material=True,
)
glb.with_suffix('.glb.gz').write_bytes(gzip.compress(glb.read_bytes(), mtime=0))

# Follow the palette of each detachable part on animated hands, sleeves and shoes.
with (out / 'buyer-palette.js').open('w', encoding='utf8', newline='\n') as f:
    print('// Generated alongside buyers.glb.gz by tools/buyers/build.py.', file=f)
    for label, palette in [('skin', skins), ('sleeve', sleeves), ('trim', trim), ('shirt', shirts)]:
        print('export const ' + label + ' = ' + json.dumps(['#'+c for c in palette]) + ';', file=f)

# Assemble the kit in neutral poses for browsing in the source file.
for i, (top, jacket) in enumerate(outfits):
    for side in (-1, 1):
        box(ink, side*6, 12, 0, 9, 17, 10)
        box(shirts[i], side*6, 4, 2, 11, 5, 14)
        box(white, side*6, 1.5, 2, 11, 2, 14)
        box(sleeves[i], side*14, 32, 0, 7, 16, 10)
        box(skins[i], side*14, 21, 0, 6, 7, 7)
        box(ink, side*6, 55, 10.4, 3, 5.6, 1.2)
        box(white, side*6-.6, 56.5, 11.1, 1.2, 1.2, .5)
    box(ink, 0, 47.2, 10.3, 5, 1.5, 1.1)
    box(skins[i], 0, 41, 0, 10, 7, 10)
    rig = finish('neutral'+str(i))
    for part in (rig, top, jacket):
        part.location.x = (i%8-3.5)*52
        part.location.z = (55 if part == top else 0) + (1-i//8)*88
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.shading.color_type = 'VERTEX'
        view.overlay.show_overlays = False
        view.region_3d.view_location = (0, 0, 82)
        view.region_3d.view_distance = 352
        view.region_3d.view_rotation = (0.766, 0.643, 0, 0)
        view.region_3d.view_perspective = 'ORTHO'
bpy.ops.wm.save_as_mainfile(filepath=str(out / 'buyers.blend'))
