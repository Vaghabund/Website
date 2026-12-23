"""Totem Candle: this year's candle standing on last year's.

blender -b -P scripts/visuals/totem-candle-stack.py -- <lower OBJ> <upper STL> <output folder> [samples] [wax colour of the upper candle]

Lower: the bare 2025 figure (Kerze2025_small.obj), without peg. Upper: out/2026/preview_candle_2026.stl.
"""
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import studio as st
from mathutils import Matrix, Vector

args = sys.argv[sys.argv.index('--') + 1:]
lower, upper, out = (os.path.abspath(a) for a in args[:3])
samples = int(args[3]) if len(args) > 3 else 128
colour = args[4] if len(args) > 4 else '#d98a78'
FLOOR, STEP = .05, .56   # candles start 5 mm up in the mould; each one adds 56 mm to the stack


def wax(c):
    m = st.wax()
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = st.lin(c)
    return m


def lower_candle(mat):
    """Import the figure facing the camera, STEP high, with its flat top centred on the axis.
    The peg is left out: in the stack it sits hidden inside the upper candle."""
    bpy.ops.wm.obj_import(filepath=lower)
    o = bpy.context.selected_objects[0]
    o.data.transform(Matrix.Rotation(math.radians(90), 4, 'Z') @ o.matrix_world)
    o.matrix_world = Matrix()
    zs = [v.co.z for v in o.data.vertices]
    o.data.transform(Matrix.Scale(STEP / (max(zs) - min(zs)), 4))
    top = max(v.co.z for v in o.data.vertices)
    rim = [v.co for v in o.data.vertices if v.co.z > top - .005]
    mid = [(min(c[i] for c in rim) + max(c[i] for c in rim)) / 2 for i in (0, 1)]
    o.data.transform(Matrix.Translation(Vector((-mid[0], -mid[1], FLOOR + STEP - top))))
    o.data.materials.clear(); o.data.materials.append(mat)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))


for theme in ('dark', 'light'):
    st.setup(theme, samples=samples)
    lower_candle(wax('#a9ada6'))
    st.stl(upper, wax(colour), (0, 0, STEP))
    up = STEP + .5
    st.lines([([(0, 0, up), (.012, .005, up + .2), (.025, .01, up + .36)], False)],
             st.material('wick', '#d8d2c4', .9), .011)
    look = (0, 0, .7)
    st.camera((-1.5, -6, 1.9), look, 105)
    st.lights(theme, look)
    st.render(os.path.join(out, f'totem-candle-stack{"" if theme == "dark" else "-light"}.png'))
