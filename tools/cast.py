"""Bake the original toy cast to public/cast.webp, without runtime mesh loading.
blender -b --factory-startup --python tools/cast.py
Requires Blender 4.3 with Pillow available to its Python interpreter.
The renderer points left in all poses. Tile anchor (0.5, 0.942) is at the
soles. Pack Chef at row 0, Mira at row 5, guests at 10, 12 and 14.
Each character has idle and walk clips, both workers additionally demonstrate
mix, bake and sell. Eight frames per clip. These indices match src/scene.ts.

For quick diagnosis render an isolated pose with environment variables
ROWS=2 FRAMES=0,4 SAMPLES=6 and inspect scratch/cast/preview.jpg. A partial
render never overwrites the runtime atlas.
"""

import os
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector
from PIL import Image

W, H = 208, 248
folder = Path("scratch/cast")
folder.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.render.film_transparent = True
scene.render.resolution_x = W
scene.render.resolution_y = H
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.compression = 12
scene.cycles.samples = int(os.getenv("SAMPLES", "36"))
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 2
scene.cycles.diffuse_bounces = 1
scene.cycles.glossy_bounces = 1
scene.cycles.sample_clamp_indirect = 2
scene.render.use_persistent_data = True
scene.view_settings.view_transform = "Khronos PBR Neutral"
scene.world = bpy.data.worlds.new("Light tent")
scene.world.use_nodes = True
sky = scene.world.node_tree.nodes.get("Background").inputs
sky["Color"].default_value = (0.83, 0.84, 0.95, 1)
sky["Strength"].default_value = 0.484
bpy.ops.object.camera_add(location=(0, -11, 4.95))
scene.camera = bpy.context.object
scene.camera.data.type = "ORTHO"
scene.camera.data.ortho_scale = 3.17
scene.camera.rotation_euler = (
    (Vector((0, 0, 1.47)) - scene.camera.location).to_track_quat("-Z", "Y").to_euler()
)


def light(p, power, color, size):
    bpy.ops.object.light_add(type="AREA", location=p)
    o = bpy.context.object
    o.data.energy = power
    o.data.color = color
    o.data.shape = "DISK"
    o.data.size = size
    o.rotation_euler = (Vector((0, 0, 1.35)) - o.location).to_track_quat("-Z", "Y").to_euler()


light((-3, -4, 6), 345, (1, 0.87, 0.72), 3.8)
light((3, 0.9, 4), 343, (1, 0.72, 0.43), 2.5)
light((0, -3, 1.05), 25, (1, 0.8, 0.75), 2.4)
mats = {}


def material(hexcode):
    if hexcode in mats:
        return mats[hexcode]
    m = bpy.data.materials.new(hexcode)
    m.use_nodes = True
    p = m.node_tree.nodes.get("Principled BSDF").inputs
    rgba = tuple((int(hexcode[i : i + 2], 16) / 255.0) ** 2.2 for i in (0, 2, 4)) + (1,)
    p["Base Color"].default_value = rgba
    p["Roughness"].default_value = 0.22 if hexcode in ("130c20", "ffae19") else 0.5
    p["Specular IOR Level"].default_value = 0.22
    if hexcode == "ffae19":
        p["Metallic"].default_value = 0.42
    if hexcode == "feffff":
        p["Emission Color"].default_value = rgba
        p["Emission Strength"].default_value = 0.5
    mats[hexcode] = m
    return m


shapes = {}


def geometry(kind):
    if kind in shapes:
        return shapes[kind]
    if kind == "orb":
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=20)
    elif kind == "band":
        bpy.ops.mesh.primitive_cylinder_add(vertices=48)
    elif kind == "ring":
        bpy.ops.mesh.primitive_torus_add(major_radius=1, minor_radius=0.085)
    sphere = bpy.context.object
    mesh = sphere.data
    for f in mesh.polygons:
        f.use_smooth = len(f.vertices) < 10
    mesh.materials.append(material("ffffff"))
    bpy.data.objects.remove(sphere, do_unlink=True)
    shapes[kind] = mesh
    return mesh


def node(parent, p=(0, 0, 0), rot=(0, 0, 0), mesh=None):
    ob = bpy.data.objects.new("Cast", mesh)
    scene.collection.objects.link(ob)
    ob.location = p
    ob.rotation_euler = rot
    ob.parent = parent
    return ob


def shape(paren, c, p, r, rot=(0, 0, 0), kind="orb"):
    ob = node(paren, p, rot, geometry(kind))
    ob.material_slots[0].link = "OBJECT"
    ob.material_slots[0].material = material(c)
    ob.scale = (r, r, r) if isinstance(r, (int, float)) else r
    if kind == "band":
        mod = ob.modifiers.new("Hem", "BEVEL")
        mod.width = 0.18
        mod.segments = 3
    return ob


def between(o, a, b, r):
    a, b = Vector(a), Vector(b)
    o.location = (a + b) / 2
    o.scale = (r, r, (b - a).length * 0.5 + r * 0.65)
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = (b - a).to_track_quat("Z", "Y")


def ribbon(parent, c, points, width):
    path = bpy.data.curves.new("Embroidery", "CURVE")
    path.dimensions = "3D"
    path.bevel_depth = width
    path.bevel_resolution = 3
    path.resolution_u = 6
    path.use_fill_caps = True
    spline = path.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for p, co in zip(spline.bezier_points, points):
        p.co = co
        p.handle_left_type = p.handle_right_type = "AUTO"
    path.materials.append(material(c))
    return node(parent, mesh=path)


white = "fff6df"
gold = "ffae19"
deep = "351826"


def build(who):
    actor = node(None)
    body = node(actor)
    head = node(body, (0, 0, 1.66))
    worker = who < 2
    mira = who == 1
    girl = who in (1, 2)
    elder = who == 4
    cloth = ["07978b", "ed4536", "aa36ba", "3872bc", "53715b"][who]
    trim = ["ffb823", "ffce4d", "ff8baf", "ff8634", "df6836"][who]
    shirt = white if who != 3 else "ec5126"
    hair = ["61251b", "67222d", "9d411d", "321725", "bab1a6"][who]
    streak = ["8d3620", "aa3931", "d96f25", "542437", "efdbc6"][who]
    skin = ["ffab70", "d87a46", "ffb675", "a85738", "f39669"][who]
    blush = ["ec6044", "e34c34", "fb6340", "b5382d", "e6543f"][who]
    # Sculpted hair at the nape and ears, then face and expression.
    shape(head, hair, (0, 0.14, 0.09), (0.676, 0.553, 0.547))
    shape(head, skin, (0, -0.05, 0.005), (0.656, 0.567, 0.611))
    shape(head, skin, (0, -0.073, -0.145), (0.605, 0.53, 0.478))
    if mira:
        for x in (-1, 1):
            shape(head, hair, (x * 0.62, 0.16, 0.32), (0.285, 0.29, 0.3))
            shape(head, streak, (x * 0.68, 0.06, 0.47), (0.18, 0.14, 0.131))
            shape(head, trim, (x * 0.643, -0.06, 0.247), (0.12, 0.12, 0.127))
    if who == 2:
        for s in (-1, 1):
            for n in range(4):
                shape(
                    head,
                    hair if n % 2 == 0 else streak,
                    (s * (0.635 - 0.025 * n), 0.09 + n * 0.012, -0.25 - n * 0.171),
                    (0.159, 0.137, 0.18),
                )
            shape(head, trim, (s * 0.56, 0.06, -0.76), (0.177, 0.167, 0.075))
    eyes = []
    for s in (-1, 1):
        shape(head, skin, (s * 0.609, -0.018, -0.122), (0.136, 0.105, 0.167))
        shape(head, blush, (s * 0.658, -0.099, -0.143), (0.069, 0.028, 0.079))
        if girl:
            shape(head, gold, (s * 0.683, -0.062, -0.26), 0.057)
        # Round glossy eyes, tiny reflected glints and brows.
        eye = node(head, (s * 0.244, -0.576, -0.071), (0.04, 0, 0.38 * s))
        lid = ribbon(
            head,
            deep,
            [(s * 0.141, -0.64, -0.079), (s * 0.252, -0.626, -0.055), (s * 0.356, -0.554, -0.088)],
            0.019,
        )
        eyes.append((eye, lid))
        shape(eye, "fff8e7", (0, 0, -0.006), (0.117, 0.049, 0.152))
        shape(eye, "59242a", (-0.009, -0.028, 0), (0.102, 0.055, 0.145))
        shape(eye, "130c20", (-0.012, -0.054, 0.02), (0.086, 0.044, 0.119))
        shape(eye, "feffff", (-0.045, -0.096, 0.066), 0.035)
        shape(eye, "feffff", (0.022, -0.099, -0.018), 0.015)
        if girl:
            ribbon(
                eye,
                deep,
                [
                    (-s * 0.085, -0.03, 0.1),
                    (s * 0.004, -0.047, 0.146),
                    (s * 0.12, -0.02, 0.086),
                    (s * 0.155, 0, 0.101),
                ],
                0.015,
            )
        ribbon(
            head,
            hair if not elder else "73483f",
            [(s * 0.162, -0.581, 0.166), (s * 0.245, -0.55, 0.194), (s * 0.355, -0.481, 0.14)],
            0.024 if girl else 0.034,
        )
        shape(head, blush, (s * 0.366, -0.478, -0.24), (0.088, 0.023, 0.051), (0.34, 0, 0.69 * s))
        if elder:
            shape(
                head,
                "603033",
                (s * 0.279, -0.665, -0.07),
                (0.186, 0.211, 0.182),
                (pi / 2, 0, 0.384 * s),
                "ring",
            )
            ribbon(
                head,
                "603033",
                [(s * 0.396, -0.514, -0.06), (s * 0.566, -0.35, -0.031), (s * 0.66, 0.003, -0.064)],
                0.018,
            )
        if not elder:
            shape(head, hair, (s * 0.545, -0.226, 0.107), (0.13, 0.172, 0.217), (0, -0.25 * s, 0))
    if elder:
        ribbon(
            head,
            "603033",
            [(-0.108, -0.697, -0.07), (0, -0.704, -0.033), (0.108, -0.697, -0.07)],
            0.021,
        )
        for s in (-1, 1):
            shape(head, streak, (s * 0.12, -0.57, -0.273), (0.172, 0.083, 0.084), (0, 0.32 * s, 0))
    shape(head, skin, (0, -0.625, -0.182), (0.079, 0.062, 0.06) if not elder else (0.132, 0.104, 0.108))
    if not elder:
        ribbon(
            head,
            "75212a",
            [(-0.108, -0.569, -0.277), (0, -0.551, -0.33), (0.112, -0.569, -0.277)],
            0.017,
        )
        shape(head, "c52635", (0, -0.56, -0.304), (0.085, 0.011, 0.036), (0.52, 0, 0))
    # Chunky swooped fringe and silhouette accents.
    for i, (x, z, slant) in enumerate(
        [(-0.43, 0.31, -0.58), (-0.19, 0.401, -0.56), (0.134, 0.418, 0.38), (0.399, 0.341, 0.71)]
    ):
        shape(head, hair if i != 1 else streak, (x, -0.272, z), (0.207, 0.165, 0.207), (0, slant, 0))
    if who == 0:
        toque = node(head, (0, 0, 0.474), (0, 0.101, 0))
        shape(toque, white, (0, 0, 0.05), (0.763, 0.689, 0.19), kind="band")
        shape(toque, "eddcbb", (0, 0, -0.079), (0.769, 0.694, 0.038), kind="band")
        shape(toque, white, (0, 0.011, 0.29), (0.729, 0.653, 0.317))
        for k in range(9):
            angle = 2 * pi * k / 9
            shape(
                toque,
                white,
                (0.518 * sin(angle), -0.476 * cos(angle), 0.309 + 0.039 * cos(2 * angle)),
                (0.254, 0.264, 0.28 + 0.056 * sin(angle)),
            )
        shape(toque, cloth, (0, -0.701, 0.01), (0.123, 0.031, 0.117))
        for side in (-1, 1):
            for n in range(3):
                shape(
                    toque,
                    gold,
                    (side * 0.032, -0.734, n * 0.041 - 0.045),
                    (0.019, 0.014, 0.039),
                    (0, -side * 0.6, 0),
                )
    elif who == 1:
        shape(head, cloth, (0, 0, 0.446), (0.733, 0.657, 0.253))
        shape(head, "ffedc4", (0, -0.542, 0.382), (0.562, 0.105, 0.044))
        for s in (-1, 1):
            shape(head, cloth, (s * 0.174, -0.519, 0.594), (0.221, 0.124, 0.153), (0, -0.441 * s, 0))
        shape(head, trim, (0, -0.611, 0.579), 0.103)
    elif who == 2:
        shape(head, "fdb245", (0, 0, 0.461), (0.774, 0.71, 0.138))
        shape(head, "f8a73a", (0, 0.067, 0.502), (0.572, 0.56, 0.361))
        shape(head, cloth, (0, 0.025, 0.611), (0.578, 0.562, 0.082), kind="band")
        for a in range(5):
            shape(
                head,
                white,
                (0.314 + 0.093 * sin(a * 1.257), -0.442, 0.631 + 0.092 * cos(a * 1.257)),
                0.08,
            )
        shape(head, trim, (0.314, -0.512, 0.631), 0.09)
    elif who == 3:
        shape(head, "e84621", (0, 0.008, 0.37), (0.791, 0.704, 0.427))
        shape(head, trim, (0, -0.58, 0.291), (0.649, 0.431, 0.072), (0.1, 0, 0))
        shape(head, trim, (0, 0, 0.771), 0.085)
        shape(head, white, (0, -0.703, 0.474), (0.123, 0.025, 0.121))
        shape(head, cloth, (0, -0.723, 0.474), 0.072)
    else:
        shape(head, "713425", (0, 0, 0.448), (0.82, 0.73, 0.268), (0, 0.145, 0))
        shape(head, "a85529", (0, -0.51, 0.302), (0.651, 0.377, 0.067), (0.075, 0.145, 0))
    # Tailored aprons with piped pocket, brass buttons and scarf.
    shape(body, shirt, (0, 0, 0.814), (0.405, 0.322, 0.45))
    shape(body, cloth, (0, -0.046, 0.617), (0.42, 0.345, 0.309))
    shape(body, cloth, (0, -0.239, 0.82), (0.301, 0.143, 0.292))
    for s in (-1, 1):
        ribbon(
            body,
            cloth,
            [(s * 0.204, -0.329, 0.831), (s * 0.234, -0.258, 1.02), (s * 0.257, -0.116, 1.108)],
            0.063,
        )
        shape(body, gold, (s * 0.21, -0.321, 0.91), 0.045)
    if worker:
        shape(body, trim, (0, -0.378, 0.638), (0.177, 0.03, 0.029))
        shape(body, cloth, (0, -0.361, 0.562), (0.16, 0.037, 0.093))
        for side in (-1, 1):
            for n in range(3):
                shape(
                    body,
                    white,
                    (side * 0.027, -0.389, n * 0.035 + 0.735),
                    (0.014, 0.012, 0.034),
                    (0, -side * 0.58, 0),
                )
            shape(body, gold, (side * 0.215, -0.321, 0.879), 0.035)
        shape(body, gold, (0, -0.395, 0.553), 0.028)
    elif who == 2:
        shape(body, cloth, (0, -0.018, 0.569), (0.503, 0.416, 0.235))
        shape(body, white, (0, -0.031, 0.484), (0.487, 0.405, 0.156))
        for i in range(-2, 3):
            shape(body, trim, (i * 0.138, -0.435 + 0.022 * i * i, 0.563), 0.039)
    elif who == 3:
        shape(body, white, (0, -0.062, 0.497), (0.431, 0.354, 0.077))
        ribbon(body, white, [(0, -0.384, 0.926), (0, -0.393, 0.763), (0, -0.393, 0.529)], 0.022)
    else:
        for i in range(3):
            shape(body, gold, (0, -0.393, 0.828 - 0.142 * i), 0.037)
        for s in (-1, 1):
            shape(body, "a31c20", (s * 0.092, -0.36, 0.938), (0.126, 0.061, 0.078), (0, -0.225 * s, 0))
        shape(body, "de311d", (0, -0.413, 0.941), 0.063)
    shape(body, trim if who else "ec321f", (0, -0.074, 1.094), (0.392, 0.294, 0.123))
    shape(
        body, trim if who else "ec321f", (0.068, -0.328, 1.018), (0.091, 0.073, 0.136), (0, -0.518, 0)
    )
    limbs = []
    for side in (-1, 1):
        foot = node(actor)
        shape(foot, "50202a", (0, -0.024, 0.07), (0.159, 0.218, 0.064))
        shape(
            foot,
            "9b4121" if worker else ["b22f64", "f9f4d4", "401e25"][who - 2],
            (0, -0.027, 0.125),
            (0.161, 0.221, 0.104),
        )
        shape(foot, trim, (0, -0.081, 0.187), (0.117, 0.047, 0.047))
        leg = shape(actor, "343250", (0, 0, 0), 0.11)
        sleeve = shape(body, shirt, (0, 0, 0), 0.1)
        cuff = shape(body, trim, (0, 0, 0), 0.115)
        arm = shape(body, skin, (0, 0, 0), 0.098)
        palm = node(body)
        shape(palm, skin, (0, 0, 0), (0.129, 0.117, 0.134))
        shape(palm, skin, (-side * 0.071, -0.017, 0.069), 0.077)
        limbs.append((side, leg, foot, sleeve, cuff, arm, palm))
    return actor, body, head, eyes, limbs


def prop(actor, action):
    group = node(actor)
    if action == 2:
        shape(group, "a44323", (0, -0.591, 0.571), (0.57, 0.366, 0.041))
        shape(group, "ffcd78", (0, -0.591, 0.607), (0.56, 0.361, 0.037))
        dough = shape(group, "ffe7ac", (0, -0.654, 0.666), (0.302, 0.222, 0.078))
        pin = node(group)
        shape(pin, "8d3823", (0, 0, 0), (0.516, 0.052, 0.052))
        shape(pin, "df782e", (0, 0, 0), (0.109, 0.109, 0.284), (0, pi / 2, 0), "band")
        return group, pin, dough
    elif action == 3:
        shape(group, "a44729", (0, -0.021, 0), (0.051, 0.68, 0.053))
        shape(group, "ffc264", (0, -0.806, 0), (0.316, 0.372, 0.051))
        loaf(group, (0, -0.813, 0.056))
    elif action == 4:
        shape(group, "dc7632", (0, 0, -0.047), (0.465, 0.321, 0.062))
        shape(group, "fff0c5", (0, 0, -0.029), (0.45, 0.316, 0.064))
        loaf(group, (0, 0, 0.043))
        shape(group, "e94432", (0, 0, 0.106), (0.045, 0.219, 0.142))
    return group, None, None


def loaf(parent, p):
    bread = node(parent, p)
    shape(bread, "c2551f", (0, 0, 0.056), (0.318, 0.214, 0.122))
    for n in (-1, 0, 1):
        shape(
            bread,
            "ffad2a",
            (n * 0.149, 0, 0.13),
            (0.102, 0.2 - 0.029 * abs(n), 0.117 - 0.022 * abs(n)),
            (0, 0, 0.406),
        )
        shape(
            bread,
            "ffe298",
            (n * 0.149 - 0.054, 0, 0.211 - 0.022 * abs(n)),
            (0.018, 0.119, 0.012),
            (0, -0.406, 0.406),
        )


def pose(rig, tool, who, action, frame):
    actor, body, head, eyes, limbs = rig
    obj, pin, dough = tool
    t = frame * pi / 4
    wave = cos(t)
    stride = sin(t)
    power = (1 - wave) * 0.5
    walk = action == 1
    rhythm = 0.053 * abs(stride) if walk else 0.021 * wave
    body.location = (0, 0, rhythm)
    body.rotation_euler = (0, 0.043 * stride, 0.101 * wave) if walk else (0, 0.022 * stride, 0)
    actor.rotation_euler.z = -0.472 - (0.263 if walk else 0.092 if action > 1 else 0)
    head.rotation_euler = (-0.246 - 0.031 * wave, -0.042 * stride, 0.051 * stride)
    for eye, lid in eyes:
        blink = action == 0 and frame == 5
        eye.scale = (0.0, 0.0, 0.0) if blink else (1.0, 1.0, 1.0)
        lid.hide_render = not blink
    if action == 2:
        head.rotation_euler.x = -0.081 + 0.136 * power
        body.rotation_euler.x = 0.058 * power
        pin.location = (0, -0.474 - 0.35 * power, 0.81 - 0.052 * power)
        dough.scale = (0.268 + 0.031 * power, 0.19 + 0.085 * power, 0.093 - 0.038 * power)
    elif action == 3:
        head.rotation_euler.x = -0.206 + 0.094 * wave
        obj.location = (0, -0.524 - 0.241 * power, 0.736 + 0.109 * power)
        obj.rotation_euler.x = -0.103 + 0.154 * wave
    elif action == 4:
        head.rotation_euler.x = -0.18 + 0.041 * wave
        head.rotation_euler.y = 0.09 * stride
        obj.location = (0, -0.423 - 0.221 * power, 0.655 + 0.233 * power)
    for side, leg, foot, sleeve, cuff, arm, palm in limbs:
        lift = max(0, -side * stride) if walk else 0
        foot.location = (side * 0.206, -0.031 - side * 0.218 * wave if walk else 0, 0.148 * lift)
        foot.rotation_euler = (lift * 0.351, 0, 0.128 * side)
        between(
            leg, (side * 0.163, 0.012, 0.489 + rhythm), foot.location + Vector((0, 0, 0.172)), 0.127
        )
        shoulder = (side * 0.346, -0.037, 0.924)
        elbow = (side * 0.475, -0.062, 0.782)
        hand = (side * 0.46, -0.126 - 0.041 * stride, 0.622 + 0.019 * wave)
        if walk:
            elbow = (side * 0.498, side * 0.138 * wave, 0.76)
            hand = (side * 0.472, -0.106 + side * 0.329 * wave, 0.604 + 0.083 * abs(wave))
        elif action == 2:
            elbow = (side * 0.49, -0.282 - 0.181 * power, 0.889 - 0.087 * power)
            hand = (side * 0.392, pin.location.y, pin.location.z)
        elif action == 3:
            elbow = (side * 0.427, -0.259 - 0.102 * power, 0.781 + 0.067 * power)
            hand = (side * 0.115, obj.location.y + 0.063 + side * 0.114, obj.location.z)
        elif action == 4:
            elbow = (side * 0.493, -0.227 - 0.111 * power, 0.786)
            hand = (side * 0.403, obj.location.y, obj.location.z - 0.033)
        between(sleeve, shoulder, elbow, 0.163)
        cuff.location = elbow
        cuff.scale = (0.141, 0.139, 0.126)
        between(arm, elbow, hand, 0.1)
        palm.location = hand


def remove_tree(tree):
    for child in list(tree.children):
        remove_tree(child)
    bpy.data.objects.remove(tree, do_unlink=True)


def render():
    atlas = Image.new("RGBA", (W * 8, H * 16))
    rows = [int(r) for r in os.getenv("ROWS", ",".join(map(str, range(16)))).split(",")]
    frames = [int(f) for f in os.getenv("FRAMES", "0,1,2,3,4,5,6,7").split(",")]
    for who, base in enumerate([0, 5, 10, 12, 14]):
        rig = build(who)
        for action in range(5 if who < 2 else 2):
            row = base + action
            tool = prop(rig[0], action)
            for frame in range(8):
                image = folder / f"{row:02}-{frame}.png"
                if frame in frames and row in rows:
                    pose(rig, tool, who, action, frame)
                    scene.render.filepath = str(image.absolute())
                    bpy.ops.render.render(write_still=True)
                if image.exists():
                    atlas.paste(Image.open(image), (frame * W, row * H))
            remove_tree(tool[0])
        remove_tree(rig[0])
    preview = Image.new("RGB", (W * len(frames), H * len(rows)), "#ffd4a1")
    for j, row in enumerate(rows):
        for i, frame in enumerate(frames):
            tile = atlas.crop((frame * W, row * H, frame * W + W, row * H + H))
            preview.paste(tile, (i * W, j * H), tile)
    preview.save(folder / "preview.jpg", quality=97)
    if sorted(frames) == list(range(8)) and sorted(rows) == list(range(16)):
        # Keep transparent gutters for texture filtering at fractional scale.
        for j in rows:
            for i in frames:
                left, top, right, bottom = atlas.crop(
                    (i * W, j * H, (i + 1) * W, (j + 1) * H)
                ).getbbox()
                assert left > 0 and top > 0 and right < W and bottom < H, (i, j, "pose clipped")
        atlas.save("public/cast.webp", quality=85, method=5)


render()
