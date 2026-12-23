"""Generates the illustrative gym images used until the club supplies real photographs.

Every image is an original 3D render: no stock licence, no real place, no real person.
Usage: python render.py OUT_DIR SCENE [SCENE...] [--draft]
Requires: pip install bpy (Python 3.13)
"""
import math
import random
import sys

import bpy
from mathutils import Vector

WARM = (1.0, 0.76, 0.52)
CHAMPAGNE = (0.55, 0.36, 0.145)
D = bpy.data


# ---------- materials ----------
def material(name, color, rough=0.5, metal=0.0, bump=0.0, scale=8.0, mottling=0.0, coat=0.0):
    if name in D.materials:
        return D.materials[name]
    m = D.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if bump or mottling:
        coord = nt.nodes.new("ShaderNodeTexCoord")
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = scale
        noise.inputs["Detail"].default_value = 9
        noise.inputs["Roughness"].default_value = 0.65
        nt.links.new(coord.outputs["Object"], noise.inputs["Vector"])
        if mottling:
            ramp = nt.nodes.new("ShaderNodeValToRGB")
            lo, hi = 1 - mottling, 1 + mottling
            ramp.color_ramp.elements[0].position = 0.35
            ramp.color_ramp.elements[1].position = 0.68
            ramp.color_ramp.elements[0].color = (*[c * lo for c in color], 1)
            ramp.color_ramp.elements[1].color = (*[c * hi for c in color], 1)
            nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
            nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
        if bump:
            bn = nt.nodes.new("ShaderNodeBump")
            bn.inputs["Strength"].default_value = bump
            bn.inputs["Distance"].default_value = 0.02
            nt.links.new(noise.outputs["Fac"], bn.inputs["Height"])
            nt.links.new(bn.outputs["Normal"], b.inputs["Normal"])
    return m


def emissive(name, color, strength):
    m = D.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (0, 0, 0, 1)
    b.inputs["Emission Color"].default_value = (*color, 1)
    b.inputs["Emission Strength"].default_value = strength
    return m


class Mat:
    @staticmethod
    def load():
        Mat.concrete = material("concrete", (0.2, 0.192, 0.182), 0.82, bump=0.25, scale=2.2, mottling=0.28)
        Mat.floor = material("floor", (0.018, 0.018, 0.019), 0.34, bump=0.12, scale=40, mottling=0.35)
        Mat.ceiling = material("ceiling", (0.012, 0.012, 0.013), 0.9)
        Mat.steel = material("steel", (0.05, 0.05, 0.053), 0.36, metal=0.7)
        Mat.chrome = material("chrome", (0.62, 0.6, 0.57), 0.2, metal=1)
        Mat.rubber = material("rubber", (0.014, 0.014, 0.015), 0.46, bump=0.05, scale=90)
        Mat.leather = material("leather", (0.045, 0.036, 0.029), 0.42, bump=0.1, scale=70)
        Mat.gold = material("gold", CHAMPAGNE, 0.3, metal=1)
        Mat.wood = material("wood", (0.115, 0.082, 0.056), 0.4, bump=0.1, scale=12, mottling=0.3)


# ---------- geometry ----------
def add(mesh, mat, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0):
    o = D.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot
    if mat and not mesh.materials:
        mesh.materials.append(mat)
    if bevel:
        mod = o.modifiers.new("bevel", "BEVEL")
        mod.width, mod.segments = bevel, 4
        for p in mesh.polygons:
            p.use_smooth = True
        mesh.set_sharp_from_angle(angle=math.radians(60))
        o.modifiers.new("wn", "WEIGHTED_NORMAL")
    return o


def box(size, loc, mat, rot=(0, 0, 0), bevel=0.004):
    x, y, z = (s / 2 for s in size)
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    me = D.meshes.new("box")
    me.from_pydata(v, [], f)
    return add(me, mat, loc, rot, bevel)


def lathe(name, profile, n=72):
    """Revolves (x, radius) points around the X axis."""
    if name in D.meshes:
        return D.meshes[name]
    verts, faces = [], []
    for x, r in profile:
        for i in range(n):
            a = 2 * math.pi * i / n
            verts.append((x, r * math.cos(a), r * math.sin(a)))
    for j in range(len(profile) - 1):
        for i in range(n):
            k = (i + 1) % n
            faces.append((j * n + i, j * n + k, (j + 1) * n + k, (j + 1) * n + i))
    me = D.meshes.new(name)
    me.from_pydata(verts, [], faces)
    for p in me.polygons:
        p.use_smooth = True
    me.set_sharp_from_angle(angle=math.radians(35))
    return me


def rod(a, b, r, mat):
    a, b = Vector(a), Vector(b)
    d = b - a
    me = lathe(f"rod{r:.4f}{d.length:.4f}", [(0, 0), (0, r), (d.length, r), (d.length, 0)], 32)
    o = add(me, None, a, d.to_track_quat("X", "Z").to_euler())
    if not me.materials:
        me.materials.append(mat)
    return o


def rounded(x0, x1, r, b):
    pts = []
    for i in range(6):
        t = math.pi / 2 * i / 5
        pts.append((x0 + b - b * math.cos(t), r - b + b * math.sin(t)))
    for i in range(6):
        t = math.pi / 2 * i / 5
        pts.append((x1 - b + b * math.sin(t), r - b + b * math.cos(t)))
    return pts


def dumbbell(loc, size=1.0, rot=(0, 0, 0), ring=True):
    """Handle along X. size scales the head radius and length."""
    r, w = 0.052 + 0.034 * size, 0.05 + 0.055 * size
    root = D.objects.new("db", None)
    bpy.context.collection.objects.link(root)
    root.location, root.rotation_euler = loc, rot
    key = f"{size:.3f}"
    parts = [(lathe("grip", [(-0.075, 0.014), (-0.05, 0.0165), (0, 0.0185), (0.05, 0.0165), (0.075, 0.014)]), Mat.chrome, 0, False)]
    head = lathe("head" + key, [(0, 0)] + [(0, 0.03)] + rounded(0, w, r, 0.012) + [(w, r * 0.66), (w - 0.006, r * 0.62), (w - 0.006, 0)])
    band = lathe("band" + key, [(w - 0.0058, r * 0.60), (w - 0.003, r * 0.595), (w - 0.003, r * 0.545), (w - 0.0058, r * 0.54)])
    for side in (1, -1):
        parts.append((head, Mat.rubber, 0.07 * side, side < 0))
        if ring:
            parts.append((band, Mat.gold, 0.07 * side, side < 0))
    for me, mat, x, flip in parts:
        o = add(me, mat, (x, 0, 0), (0, 0, math.pi if flip else 0))
        o.parent = root
    return r


def plate(loc, r=0.225, w=0.05, rot=(0, 0, 0), gold=False):
    k = f"{r:.3f}{w:.3f}"
    me = lathe("plate" + k, [(-w / 2, 0.026), (-w / 2, 0.06), (-w / 2 + 0.008, 0.066), (-w / 2 + 0.008, r * 0.72), (-w / 2, r * 0.77)]
               + rounded(-w / 2, w / 2, r, 0.007)
               + [(w / 2, r * 0.77), (w / 2 - 0.008, r * 0.72), (w / 2 - 0.008, 0.066), (w / 2, 0.06), (w / 2, 0.026)], 128)
    add(me, Mat.rubber, loc, rot)
    hub = lathe("hub" + k, [(-w / 2 - 0.002, 0.0255), (-w / 2 - 0.002, 0.052), (w / 2 + 0.002, 0.052), (w / 2 + 0.002, 0.0255)], 96)
    add(hub, Mat.chrome, loc, rot)
    if gold:
        g = lathe("trim" + k, [(w / 2 - 0.0075, r * 0.70), (w / 2 - 0.003, r * 0.695), (w / 2 - 0.003, r * 0.665), (w / 2 - 0.0075, r * 0.66)], 128)
        add(g, Mat.gold, loc, rot)


def barbell(center, plates=2, rot=0.0, gold=True):
    c = Vector(center)
    ax = Vector((math.cos(rot), math.sin(rot), 0))
    rod(c - ax * 0.66, c + ax * 0.66, 0.014, Mat.chrome)
    for s in (1, -1):
        rod(c + ax * 0.655 * s, c + ax * 1.09 * s, 0.025, Mat.chrome)
        rod(c + ax * 0.65 * s, c + ax * 0.68 * s, 0.038, Mat.chrome)
        for i in range(plates):
            plate(c + ax * s * (0.71 + i * 0.056), rot=(0, 0, rot + (math.pi if s < 0 else 0)), gold=gold and i == plates - 1)


def kettlebell(loc, s=1.0, rot=0.0):
    r = 0.1 * s
    pts = [(-r * 0.86, 0), (-r * 0.86, r * 0.5)] + [(-r * math.cos(t), r * math.sin(t)) for t in [0.55 + i * 0.2 for i in range(12)]] + [(r * 0.97, 0)]
    o = add(lathe(f"kb{s}", pts), Mat.rubber, (loc[0], loc[1], loc[2] + r * 0.86), (0, -math.pi / 2, 0))
    cu = D.curves.new("h", "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution = "3D", 0.017 * s, 8
    sp = cu.splines.new("NURBS")
    p = [(-0.055, 0, 0.13), (-0.075, 0, 0.19), (-0.062, 0, 0.245), (0, 0, 0.255), (0.062, 0, 0.245), (0.075, 0, 0.19), (0.055, 0, 0.13)]
    sp.points.add(len(p) - 1)
    for q, (x, y, z) in zip(sp.points, p):
        q.co = (x * s, y * s, z * s, 1)
    sp.use_endpoint_u, sp.order_u = True, 4
    h = D.objects.new("h", cu)
    cu.materials.append(Mat.steel)
    bpy.context.collection.objects.link(h)
    h.location, h.rotation_euler = loc, (0, 0, rot)
    band = lathe(f"kbb{s}", [(r * 0.55, r * 0.845), (r * 0.55, r * 0.852), (r * 0.66, r * 0.765), (r * 0.66, r * 0.758)])
    add(band, Mat.gold, (loc[0], loc[1], loc[2] + r * 0.86), (0, -math.pi / 2, 0))


def dumbbell_rack(x, y0, n, tiers=3, spacing=0.235, face=1, big=1.15):
    """Rack running along Y; dumbbell handles point along X (towards the aisle)."""
    L = n * spacing + 0.16
    yc = y0 + L / 2
    for t in range(tiers):
        z, dx = 0.24 + t * 0.37, -0.13 * t * face
        for s in (-0.085, 0.085):
            box((0.045, L, 0.02), (x + dx + s, yc, z), Mat.steel, bevel=0.003)
        for i in range(n):
            size = big - 0.62 * t / max(1, tiers) - 0.012 * i
            r = 0.052 + 0.034 * size
            dumbbell((x + dx, y0 + 0.08 + spacing * (i + 0.5), z + 0.01 + r * 0.97), size)
    for y in (y0 + 0.02, y0 + L - 0.02):
        box((0.06, 0.05, 1.2), (x - 0.16 * face, y, 0.6), Mat.steel, rot=(0, -0.32 * face, 0))
        box((0.62, 0.05, 0.05), (x - 0.05 * face, y, 0.03), Mat.steel)


def bench(loc, rot=0.0, incline=0.0):
    root = D.objects.new("bench", None)
    bpy.context.collection.objects.link(root)
    root.location, root.rotation_euler = loc, (0, 0, rot)
    parts = [box((0.27, 0.34, 0.07), (0, -0.33, 0.44), Mat.leather, bevel=0.022)]
    c, s = math.cos(incline), math.sin(incline)
    parts.append(box((0.27, 0.86, 0.07), (0, -0.13 + 0.44 * c, 0.44 + 0.44 * s), Mat.leather, rot=(incline, 0, 0), bevel=0.022))
    parts += [box((0.07, 1.15, 0.06), (0, 0.05, 0.2), Mat.steel), box((0.46, 0.06, 0.05), (0, -0.5, 0.03), Mat.steel),
              box((0.5, 0.06, 0.05), (0, 0.62, 0.03), Mat.steel), box((0.06, 0.06, 0.36), (0, -0.4, 0.22), Mat.steel),
              box((0.06, 0.06, 0.36), (0, 0.4, 0.22), Mat.steel)]
    for p in parts:
        p.parent = root


def power_rack(x, y, rot=0.0, plates=2, bar_z=1.32, loaded=True):
    c, s = math.cos(rot), math.sin(rot)

    def w(px, py, pz):
        return (x + px * c - py * s, y + px * s + py * c, pz)
    r = (0, 0, rot)
    for px in (-0.55, 0.55):
        for py in (-0.62, 0.62):
            box((0.075, 0.075, 2.35), w(px, py, 1.175), Mat.steel, r)
        box((0.075, 1.3, 0.075), w(px, 0, 0.04), Mat.steel, r)
        box((0.075, 1.3, 0.075), w(px, 0, 2.31), Mat.steel, r)
        box((0.05, 1.2, 0.06), w(px, 0, 0.72), Mat.steel, r)
        box((0.085, 0.14, 0.06), w(px, -0.7, bar_z - 0.045), Mat.gold, r)
    for py in (-0.62, 0.62):
        box((1.15, 0.075, 0.1), w(0, py, 2.31), Mat.steel, r)
    if loaded:
        barbell(w(0, -0.73, bar_z), plates, rot)
    for i, z in enumerate((0.45, 0.95)):
        for px in (-0.55, 0.55):
            sg = 1 if px > 0 else -1
            for k in range(2):
                plate(w(px + sg * (0.09 + k * 0.055), 0.62, z), rot=(0, 0, rot + (0 if sg > 0 else math.pi)), gold=False)


def cable_station(x, y, rot=0.0):
    c, s = math.cos(rot), math.sin(rot)

    def w(px, py, pz):
        return (x + px * c - py * s, y + px * s + py * c, pz)
    r = (0, 0, rot)
    for px in (-0.36, 0.36):
        box((0.08, 0.12, 2.25), w(px, 0, 1.125), Mat.steel, r)
    box((0.86, 0.16, 0.12), w(0, 0, 2.22), Mat.steel, r)
    box((0.9, 0.7, 0.05), w(0, -0.1, 0.03), Mat.steel, r)
    for i in range(16):
        box((0.42, 0.12, 0.05), w(0, 0, 0.13 + i * 0.056), Mat.rubber, r, bevel=0.003)
    for px in (-0.14, 0.14):
        rod(w(px, 0, 0.1), w(px, 0, 2.2), 0.012, Mat.chrome)
    rod(w(0, -0.12, 0.5), w(0, -0.12, 2.15), 0.004, Mat.chrome)
    rod(w(-0.18, -0.16, 1.5), w(0.18, -0.16, 1.5), 0.014, Mat.chrome)


# ---------- architecture ----------
class Lights:
    strength = 34.0


def light_line(a, b, width=0.05, strength=None, color=WARM):
    a, b = Vector(a), Vector(b)
    d, mid = b - a, (a + b) / 2
    strength = 0.02 if Lights.strength == 0 else strength or Lights.strength
    name = f"line{strength}{color}"
    m = D.materials.get(name) or emissive(name, color, strength)
    if name not in D.materials:
        m.name = name
    box((d.length, width, 0.025), mid, m, rot=(0, 0, math.atan2(d.y, d.x)), bevel=0)
    box((d.length + 0.03, width + 0.035, 0.05), mid + Vector((0, 0, 0.028)), Mat.steel, rot=(0, 0, math.atan2(d.y, d.x)), bevel=0)


def hall(w=11, l=26, h=3.9, y0=-5, windows=True, columns=((-1.0, 0),)):
    box((w, l, 0.1), (0, y0 + l / 2, -0.05), Mat.floor, bevel=0)
    box((w, l, 0.1), (0, y0 + l / 2, h + 0.05), Mat.ceiling, bevel=0)
    box((0.2, l, h), (-w / 2 - 0.1, y0 + l / 2, h / 2), Mat.concrete, bevel=0)
    box((w, 0.2, h), (0, y0 + l + 0.1, h / 2), Mat.concrete, bevel=0)
    box((w, 0.2, h), (0, y0 - 0.1, h / 2), Mat.concrete, bevel=0)
    if windows:
        # Full-height glazing at dusk on the right-hand side.
        dusk = emissive("dusk", (0.15, 0.2, 0.28), 0.11)
        box((0.05, l, h), (w / 2 + 0.6, y0 + l / 2, h / 2), dusk, bevel=0)
        k = int(l / 1.6)
        for i in range(k + 1):
            box((0.1, 0.07, h), (w / 2, y0 + i * l / k, h / 2), Mat.steel, bevel=0)
        for z in (0.05, 2.75, h - 0.05):
            box((0.1, l, 0.09), (w / 2, y0 + l / 2, z), Mat.steel, bevel=0)
    else:
        box((0.2, l, h), (w / 2 + 0.1, y0 + l / 2, h / 2), Mat.concrete, bevel=0)
    for k in range(int(l / 2.4)):  # exposed ducts and beams
        box((w, 0.16, 0.24), (0, y0 + 1.2 + k * 2.4, h - 0.13), Mat.ceiling, bevel=0)


def camera(loc, target, lens=30, focus=None, fstop=2.8, shift=(0, 0)):
    cd = D.cameras.new("cam")
    o = D.objects.new("cam", cd)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cd.lens, cd.shift_x, cd.shift_y = lens, *shift
    if focus is not None:
        cd.dof.use_dof = True
        cd.dof.focus_distance = (Vector(focus) - Vector(loc)).length
        cd.dof.aperture_fstop = fstop
    bpy.context.scene.camera = o


def area(loc, target, size, power, color=WARM):
    l = D.lights.new("a", "AREA")
    l.shape, l.size, l.size_y, l.energy, l.color = "RECTANGLE", size[0], size[1], power, color
    o = D.objects.new("a", l)
    bpy.context.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    o.visible_camera = False


# ---------- scenes ----------
def gym_floor(lit=True):
    hall()
    if not lit:
        Lights.strength = 0.0
        D.materials["dusk"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.3
    for x in (-3.35, -0.2, 2.95):
        for k in range(7):
            light_line((x, -3 + k * 3.35, 3.25), (x, -0.55 + k * 3.35, 3.25))
    # Lit coves: one along the concrete wall, one at the far end.
    light_line((-5.42, -4.8, 3.72), (-5.42, 20.8, 3.72), 0.03, 26)
    light_line((-5.3, 20.85, 3.72), (5.3, 20.85, 3.72), 0.03, 26)
    for y in (4.2, 9.6, 15):
        box((0.75, 0.75, 3.9), (1.35, y, 1.95), Mat.concrete, bevel=0.01)
    dumbbell_rack(-4.55, -1.6, 14, face=1)
    dumbbell_rack(-4.55, 2.6, 14, face=1)
    for i, y in enumerate((-0.2, 2.0, 4.2, 6.4)):
        bench((-2.35, y, 0), math.pi / 2 + 0.05 * (i % 2), 0.0 if i % 2 else 0.62)
    for y in (3.0, 6.0, 9.0, 12.0):
        power_rack(3.7, y, math.pi / 2)
    for y in (9.2, 10.8, 12.4, 14, 15.6, 17.2):
        cable_station(-4.7, y, math.pi / 2)
    for y in (12.4, 14.8, 17.2):
        power_rack(-1.4, y, 0)


def scene_hero():
    gym_floor()
    camera((-0.75, -3.9, 1.28), (-0.35, 8, 1.62), 25, (-2.4, 3.5, 1), 5.6)
    return 2000, 1125


def scene_hero_eteint():
    """Same frame as the hero with the lights off: used for the switch-on sequence."""
    gym_floor(lit=False)
    camera((-0.75, -3.9, 1.28), (-0.35, 8, 1.62), 25, (-2.4, 3.5, 1), 5.6)
    return 1200, 675


def scene_studio():
    hall(l=15, windows=False)
    box((11, 15, 0.02), (0, 2.5, 0.01), Mat.wood, bevel=0)
    for i in range(46):
        box((0.004, 15, 0.002), (-5.4 + i * 0.24, 2.5, 0.0205), Mat.ceiling, bevel=0)
    for k in range(3):
        light_line((-3.6, 1.2 + k * 2.3, 3.1), (3.6, 1.2 + k * 2.3, 3.1), strength=26)
    light_line((-5.3, 9.85, 0.07), (5.3, 9.85, 0.07), 0.03, 30)
    mat = lathe("mat", [(-0.32, 0), (-0.32, 0.055)] + rounded(-0.32, 0.32, 0.075, 0.006) + [(0.32, 0.055), (0.32, 0)])
    for i, (x, y, r) in enumerate(((-1.2, 3.0, 0.2), (-0.42, 3.35, 0.05), (0.5, 3.1, -0.12))):
        add(mat, Mat.leather if i != 1 else Mat.rubber, (x, y, 0.095), (0, 0, r))
        for s in (-0.17, 0.17):
            add(lathe("strap", [(-0.012, 0.0752), (-0.012, 0.077), (0.012, 0.077), (0.012, 0.0752)]), Mat.gold,
                (x + s * math.cos(r), y + s * math.sin(r), 0.095), (0, 0, r))
    kettlebell((1.55, 3.7, 0.02), 1.1, 0.4)
    area((-2.6, 0.6, 2.6), (0, 3, 0), (0.6, 2.4), 90)
    camera((-1.0, 0.75, 0.72), (0.05, 4.2, 0.5), 30, (-0.6, 3.0, 0.1), 4)
    return 1200, 1500


def scene_hero_portrait():
    gym_floor()
    camera((-1.55, -4.1, 1.2), (-1.5, 8, 1.95), 30, (-2.4, 3, 1), 5.6)
    return 1080, 1620


def scene_halteres():
    hall(columns=())
    for k in range(5):
        light_line((-3.0, -3 + k * 3.35, 3.0), (-3.0, -0.5 + k * 3.35, 3.0), strength=42)
    light_line((-5.42, -4.8, 2.6), (-5.42, 20, 2.6), 0.03, 30)
    dumbbell_rack(-4.6, -1.2, 26, face=1)
    camera((-3.72, -1.35, 1.12), (-4.62, 1.6, 0.86), 50, (-4.5, 0.1, 0.95), 2.2)
    return 1200, 1500


def scene_barre():
    hall(windows=False)
    light_line((-1.6, 1.7, 1.95), (2.4, 1.7, 1.95), 0.04, 60)
    light_line((-3, 6, 3), (3, 6, 3), strength=40)
    light_line((-3, 9, 3), (3, 9, 3), strength=40)
    barbell((-0.55, 0, 0.226), 3)
    area((2.6, 0.9, 1.5), (0.7, 0, 0.2), (0.3, 1.8), 60)
    area((1.9, -1.6, 2.1), (0.4, 0, 0.2), (0.25, 1.8), 30)
    camera((1.62, -1.12, 0.42), (0.28, 0.03, 0.235), 62, (0.585, -0.06, 0.24), 3.2)
    return 1800, 1125


def scene_racks():
    hall(windows=True)
    for k in range(6):
        light_line((-4.6 + k * 1.75, 2.2, 3.2), (-3.3 + k * 1.75, 2.2, 3.2), strength=40)
        light_line((-4.6 + k * 1.75, 5.2, 3.2), (-3.3 + k * 1.75, 5.2, 3.2), strength=30)
    light_line((-5.3, 20.85, 3.72), (5.3, 20.85, 3.72), 0.03, 26)
    for x in (-3.1, 0.0, 3.1):
        power_rack(x, 3.2, 0)
        bench((x, 2.75, 0), 0, 0)
    for x in (-3.6, -1.2, 1.2, 3.6):
        cable_station(x, 8.5, 0)
    camera((-3.5, -2.2, 1.18), (0.1, 3.2, 1.2), 30, (-1.6, 2.4, 1.2), 5.6)
    return 1800, 1125


def scene_kettlebells():
    hall(windows=False)
    light_line((-5.4, 3.95, 0.055), (5.4, 3.95, 0.055), 0.035, 40)
    box((11, 0.4, 3.9), (0, 4.25, 1.95), Mat.concrete, bevel=0)
    light_line((-2.4, 1.2, 3), (2.4, 1.2, 3), strength=46)
    random.seed(4)
    for i, s in enumerate((1.28, 1.16, 1.04, 0.94, 0.85)):
        kettlebell((-0.78 + i * 0.36, 1.05 + i * 0.13, 0), s, 0.35 + random.uniform(-0.25, 0.25))
    area((-2.2, -0.6, 1.8), (0, 1.2, 0.1), (0.3, 1.6), 20)
    camera((-0.95, -1.05, 0.52), (0.02, 1.4, 0.34), 44, (-0.55, 1.05, 0.15), 2.8)
    return 1400, 1400


def scene_final():
    hall(l=16, windows=False)
    # A single vertical field of light behind one loaded rack.
    for x in (-2.5, -1.5, -0.5, 0.5, 1.5, 2.5):
        m = D.materials.get("tall") or emissive("tall", WARM, 15)
        m.name = "tall"
        box((0.045, 0.03, 3.5), (x, 7.6, 1.85), m, bevel=0)
    box((11, 0.2, 3.9), (0, 7.75, 1.95), Mat.concrete, bevel=0)
    power_rack(0, 4.4, 0, plates=3)
    bench((0, 4.05, 0), 0, 0)
    camera((0, -2.6, 0.92), (0, 5, 1.32), 32, (0, 3.6, 1.2), 5.6)
    return 2000, 1000


def setup(draft, w, h, exposure):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 40 if draft else 72
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.04
    sc.cycles.use_denoising = True
    sc.cycles.denoiser = "OPENIMAGEDENOISE"
    sc.cycles.max_bounces = 7
    sc.cycles.sample_clamp_indirect = 4
    sc.cycles.caustics_reflective = sc.cycles.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 28 if draft else 100
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.view_settings.exposure = exposure
    sc.world = D.worlds.new("w")
    sc.world.use_nodes = True
    sc.world.node_tree.nodes["Background"].inputs[0].default_value = (0.02, 0.02, 0.025, 1)
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 95


SCENES = {
    "hero": (scene_hero, 1.05), "hero-eteint": (scene_hero_eteint, 1.05), "hero-portrait": (scene_hero_portrait, 1.05), "halteres": (scene_halteres, 1.0),
    "barre": (scene_barre, 1.15), "racks": (scene_racks, 1.15), "kettlebells": (scene_kettlebells, 0.9), "studio": (scene_studio, 0.9), "final": (scene_final, 0.45),
}

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if a != "--draft"]
    draft = "--draft" in sys.argv
    out, names = args[0], args[1:] or list(SCENES)
    for name in names:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        Lights.strength = 34.0
        Mat.load()
        build, exposure = SCENES[name]
        w, h = build()
        setup(draft, w, h, exposure)
        bpy.context.scene.render.filepath = f"{out}/{name}.jpg"
        bpy.ops.render.render(write_still=True)
        print("rendered", name, flush=True)
