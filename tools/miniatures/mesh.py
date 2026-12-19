"""Small faceted solids, in the game's coordinate system (+Y up, +Z front)."""
from math import cos, radians, sin, tau
from itertools import product
import bpy
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree


def rotation(degrees):
    return Euler(tuple(map(radians, degrees))).to_matrix()


def circle(n):
    for j in range(n):
        a = tau * j / n
        yield cos(a), sin(a)


class Model:
    def __init__(self):
        self.points = []
        self.faces = []
        self.inks = []

    def face(self, points, color):
        start = len(self.points)
        self.points.extend(map(Vector, points))
        self.faces.append(tuple(range(start, len(self.points))))
        self.inks.append(color)

    def bridge(self, a, b, color):
        for j in range(len(a)):
            self.face([a[j-1], a[j], b[j], b[j-1]], color)

    def box(self, center, size, color, bevel=0, rot=(0, 0, 0)):
        # Six panels, optionally with a straight chamfer on every edge.
        half = Vector(size) * .5
        b = min(bevel, .96 * min(half))
        R = rotation(rot)
        def corner(sign, axis):
            return Vector(center) + R @ Vector(tuple(
                sign[j] * (h if j == axis else h-b) for j, h in enumerate(half)))
        def panel(pts, normal):
            if (pts[1]-pts[0]).cross(pts[2]-pts[0]).dot(R @ Vector(normal)) < 0:
                pts.reverse()
            self.face(pts, color)
        signs = (-1, 1)
        for axis in range(3):
            u, v = (axis+1) % 3, (axis+2) % 3
            for k in signs:
                normal = [0, 0, 0]
                normal[axis] = k
                pts = []
                for a, c in ((1,1), (-1,1), (-1,-1), (1,-1)):
                    s = normal.copy()
                    s[u], s[v] = a, c
                    pts.append(corner(s, axis))
                panel(pts, normal)
            if b:
                for a, c in product(signs, repeat=2):
                    s = [0, 0, 0]
                    s[u], s[v] = a, c
                    pts = []
                    for k, j in ((1,u), (1,v), (-1,v), (-1,u)):
                        s[axis] = k
                        pts.append(corner(s, j))
                    s[axis] = 0
                    panel(pts, s)
        if b:
            for s in product(signs, repeat=3):
                panel([corner(s, j) for j in range(3)], s)

    def ball(self, center, radii, color, n=10, rings=6, rot=(0, 0, 0)):
        R = rotation(rot)
        rx, ry, rz = radii
        def point(x, y, z):
            return Vector(center) + R @ Vector((rx*x, ry*y, rz*z))
        for j in range(1, rings):
            a = (j/rings - .5) * tau/2
            row = [point(x*cos(a), sin(a), -z*cos(a)) for x, z in circle(n)]
            if j > 1:
                self.bridge(prev, row, color)
            else:
                for i in range(n):
                    self.face([row[i], row[i-1], point(0,-1,0)], color)
            prev = row
        for i in range(n):
            self.face([prev[i-1], prev[i], point(0,1,0)], color)

    def rod(self, start, end, radius, color, n=10, r2=None):
        direction = (Vector(end) - Vector(start)).normalized()
        a = direction.orthogonal().normalized()
        b = direction.cross(a)
        def rim(p, r):
            return [Vector(p) + r*(x*a+y*b) for x,y in circle(n)]
        bottom = rim(start, radius)
        top = rim(end, radius if r2 is None else r2)
        self.face(bottom[::-1], color)
        if r2 == 0:
            for i in range(n):
                self.face([bottom[i-1], bottom[i], end], color)
        else:
            self.bridge(bottom, top, color)
            self.face(top, color)

    def path(self, points, radius, color, n=8):
        for p, q in zip(points, points[1:]):
            self.rod(p, q, radius, color, n)
        for p in points[1:-1]:
            self.ball(p, (radius,)*3, color, n, 4)

    def ring(self, center, outer, inner, depth, color, n=24):
        def rim(radius, dz):
            return [Vector(center)+Vector((x*radius, y*radius, dz)) for x,y in circle(n)]
        rims = [rim(outer,-depth/2), rim(outer,depth/2), rim(inner,depth/2), rim(inner,-depth/2)]
        for i in range(4):
            self.bridge(rims[i-1], rims[i], color)

    def lathe(self, profile, color, n=20):
        rings = [[(r*x, y, -r*z) for x,z in circle(n)] for y,r in profile]
        inks = color if isinstance(color, (list, tuple)) else [color]*(len(profile)-1)
        if profile[0][1]:
            self.face(rings[0][::-1], inks[0])
        for i, (a, b) in enumerate(zip(rings, rings[1:])):
            if profile[i][1] and profile[i+1][1]:
                self.bridge(a, b, inks[i])
            else:
                for j in range(n):
                    self.face([a[j-1], a[j], b[j]] if profile[i][1] else
                              [a[j-1], b[j], b[j-1]], inks[i])
        if profile[-1][1]:
            self.face(rings[-1], inks[-1])

    def poly(self, pointsXY, zBack, zFront, color):
        pts = list(pointsXY)
        if sum(pts[i-1][0]*p[1] - pts[i-1][1]*p[0] for i,p in enumerate(pts)) < 0:
            pts.reverse()
        a = [(x, y, zBack) for x,y in pts]
        b = [(x, y, zFront) for x,y in pts]
        self.face(a[::-1], color)
        self.bridge(a, b, color)
        self.face(b, color)

    def add(self, part, offset=(0,0,0), rot=(0,0,0)):
        R = rotation(rot)
        pts = [R @ p + Vector(offset) for p in part.points]
        for face, ink in zip(part.faces, part.inks):
            self.face([pts[i] for i in face], ink)

    def build(self, name, material):
        # Unit-sized, origin at the centre. Blender Z is game Y.
        axes = list(zip(*self.points))
        center = Vector([(min(a)+max(a))/2 for a in axes])
        scale = 1/max(max(a)-min(a) for a in axes)
        verts = [(x, -z, y) for x,y,z in ((p-center)*scale for p in self.points)]
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(verts, [], self.faces)
        mesh.update()
        assert not mesh.validate(), name
        # A little contact shade is baked into each face corner for the unshadowed belt.
        tree = BVHTree.FromPolygons(verts, self.faces)
        paint = mesh.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="POINT")
        rgba = []
        for f, ink in zip(mesh.polygons, self.inks):
            normal = f.normal
            u = normal.orthogonal().normalized()
            v = normal.cross(u)
            rays = [normal*.64 + (u*x+v*y)*.77 for x,y in circle(8)]
            for i in f.vertices:
                p = Vector(verts[i]).lerp(f.center, .18) + normal*.002
                hits = sum(tree.ray_cast(p, ray, .066)[0] is not None for ray in rays)
                value = (1-.027*hits) * (.966 + .064*verts[i][2])
                rgba.extend(min(1, ((ink >> s) & 255)*value/255) for s in (16,8,0))
                rgba.append(1.)
        paint.data.foreach_set("color_srgb", rgba)
        mesh.materials.append(material)
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj
