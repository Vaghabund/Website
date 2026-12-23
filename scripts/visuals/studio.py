"""Shared Blender studio for the portfolio renders. See STYLE.md.

A scene script imports this, builds its objects and calls render(). Example: totem-candle.py
"""
import bpy, math
from mathutils import Vector

BG = {'dark': '#1e1e1e', 'light': '#f3f4f1'}     # image background, per version
INK = {'dark': '#c9c9c9', 'light': '#6e6e6e'}    # thin lines and wires
FAINT = {'dark': '#5a5a5a', 'light': '#b4b4b2'}  # lines further back
ACCENT = {'dark': '#79b6f4', 'light': '#2f7de0'} # one highlighted element at most


def lin(h):
    """'#rrggbb' to linear RGBA."""
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(((x + .055) / 1.055) ** 2.4 if x > .04 else x / 12.92 for x in c) + (1,)


def setup(theme, w=1600, h=1200, samples=128, ambient=None, transparent=False):
    """Empty Cycles scene. The camera sees the exact page-ready background colour, the
    objects are lit by a neutral ambient (low on dark, higher on light)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.resolution_x = w; sc.render.resolution_y = h
    sc.view_settings.view_transform = 'Standard'          # keeps the background colour exact
    sc.render.film_transparent = transparent
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    a = ambient if ambient is not None else (.10 if theme == 'dark' else .22)
    world = bpy.data.worlds.new('studio'); sc.world = world; world.use_nodes = True
    t = world.node_tree; t.nodes.clear()
    path, amb, bg, mix, out = (t.nodes.new('ShaderNode' + n) for n in
                               ('LightPath', 'Background', 'Background', 'MixShader', 'OutputWorld'))
    amb.inputs[0].default_value = (a, a, a, 1); bg.inputs[0].default_value = lin(BG[theme])
    t.links.new(path.outputs['Is Camera Ray'], mix.inputs[0])
    t.links.new(amb.outputs[0], mix.inputs[1]); t.links.new(bg.outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], out.inputs[0])
    return sc


def material(name, colour, rough=.5, metal=0., sss=0., emit=False):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes['Principled BSDF']
    n.inputs['Base Color'].default_value = lin(colour)
    n.inputs['Roughness'].default_value = rough; n.inputs['Metallic'].default_value = metal
    if sss:
        n.inputs['Subsurface Weight'].default_value = sss
        n.inputs['Subsurface Radius'].default_value = (1, .55, .3)
        n.inputs['Subsurface Scale'].default_value = .06
    if emit:                                              # flat colour, for lines
        n.inputs['Base Color'].default_value = (0, 0, 0, 1); n.inputs['Specular IOR Level'].default_value = 0
        n.inputs['Emission Color'].default_value = lin(colour); n.inputs['Emission Strength'].default_value = 1
    return m


def chrome(): return material('chrome', '#f3f3f3', .04, 1)
def wax(): return material('wax', '#e9e2d2', .42, sss=.6)
def plastic(theme, light=False):
    """Matte 3D print. `light` is the paler second part."""
    return material('plastic', {('dark', 0): '#8f9194', ('light', 0): '#6f7174',
                                ('dark', 1): '#c9cacb', ('light', 1): '#a9abad'}[theme, int(light)], .5)
def ink(theme, kind=INK): return material('ink', kind[theme], emit=True)


def stl(path, mat, loc=(0, 0, 0), scale=.01, angle=35):
    """Import an STL (mm to 0.1 m units by default) with smooth shading and hard edges."""
    bpy.ops.wm.stl_import(filepath=path, global_scale=scale)
    o = bpy.context.selected_objects[0]
    o.data.materials.clear(); o.data.materials.append(mat); o.location = loc
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(angle))
    return o


def lines(polylines, mat, radius=.004):
    """Thin round lines. polylines: [(points, closed), ...]"""
    cu = bpy.data.curves.new('lines', 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = radius; cu.bevel_resolution = 2
    for pts, closed in polylines:
        s = cu.splines.new('POLY'); s.points.add(len(pts) - 1)
        for q, c in zip(s.points, pts): q.co = (*c, 1)
        s.use_cyclic_u = closed
    cu.materials.append(mat)
    o = bpy.data.objects.new('lines', cu); bpy.context.scene.collection.objects.link(o)
    return o


def area(loc, target, size, power):
    l = bpy.data.lights.new('area', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power
    o = bpy.data.objects.new('area', l); bpy.context.scene.collection.objects.link(o)
    o.location = loc; o.visible_camera = False
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def lights(theme, target=(0, 0, 0)):
    """House light for a subject of about 1 unit: soft key front left, narrow strip right, rim from behind."""
    k, s, r = (150, 70, 120) if theme == 'dark' else (95, 40, 40)
    area((-3.5, -3, 4), target, (2.5, 1), k)
    area((4, -1, 2), target, (.8, 4), s)
    area((1, 4, 3), target, (3, 1), r)


def camera(loc, look, lens=105):
    c = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', c)
    sc = bpy.context.scene; sc.collection.objects.link(o); sc.camera = o
    c.lens = lens; o.location = loc
    o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return o


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
