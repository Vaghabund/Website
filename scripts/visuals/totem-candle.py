"""Totem Candle renders. Also the example to copy for a new project.

blender -b -P scripts/visuals/totem-candle.py -- <STL folder> <output folder> [samples] [turn] [shots]

The STL folder is the output of TotemCandle's `totem_candle.py`, e.g. out/2025. `turn` rotates
everything about the axis, in degrees, if the figure does not face the camera (Kerze2025_small.obj: 90).
`shots` is a comma list, default hero,mould.
"""
import sys, os, glob, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import studio as st

args = sys.argv[sys.argv.index('--') + 1:]
src, out = (os.path.abspath(a) for a in args[:2])
samples = int(args[2]) if len(args) > 2 else 128
turn = math.radians(float(args[3])) if len(args) > 3 else 0
shots = args[4].split(',') if len(args) > 4 else ['hero', 'mould']
find = lambda pattern: sorted(glob.glob(os.path.join(src, pattern)))

for theme in ('dark', 'light'):
    suffix = '' if theme == 'dark' else '-light'
    for shot in shots:
        st.setup(theme, samples=samples)
        up = 0 if shot == 'hero' else .1                  # exploded: level with the wedges, in the middle of the ring
        st.stl(find('preview_candle_*.stl')[0], st.wax(), (0, 0, up)).rotation_euler.z = turn
        st.lines([([(0, 0, up + .5), (.012, .005, up + .7), (.025, .01, up + .86)], False)],
                 st.material('wick', '#d8d2c4', .9), .011)
        if shot == 'hero':
            look = (0, 0, .38); st.camera((-1.1, -4, 1.4), look, 105)
        else:                                             # exploded view
            look = (0, 0, .42); st.camera((-.9, -6.6, 4.6), look, 70)
            pale, grey = st.plastic(theme, light=True), st.plastic(theme)
            st.stl(find('baseplate_*.stl')[0], pale, (0, 0, -.75)).rotation_euler.z = turn
            bridge = st.stl(find('wick_holder.stl')[0], pale, (0, 0, 1.5))
            bridge.rotation_euler.x = math.pi             # the STL lies in print orientation; in use the clips point down
            for f in find('wedge_*.stl'):                 # pull each wedge straight outwards
                o = st.stl(f, grey)
                pts = [v.co for v in o.data.vertices if math.hypot(v.co.x, v.co.y) > .4]
                x, y = sum(p.x for p in pts), sum(p.y for p in pts); d = math.hypot(x, y)
                x, y = x * math.cos(turn) - y * math.sin(turn), x * math.sin(turn) + y * math.cos(turn)
                o.rotation_euler.z = turn
                o.location = (x / d * .95, y / d * .95, .1)
        st.lights(theme, look)
        st.render(os.path.join(out, f'totem-candle-{shot}{suffix}.png'))
