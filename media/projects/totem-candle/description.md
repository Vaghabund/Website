Every year I make a new totem candle: a small wax figure with a round peg on top and a matching recess underneath, so each year's candle can stand on the one before it. The 2025 candle is a worried face resting between two paws, the 2026 one a cat with its eyes closed.

A figure like this is hard to cast, because ears, noses and paws lock into a rigid mould. So the mould is 3D-printed in wedges, like slices of a cake, that stand on a baseplate and are held together by a piece of PVC pipe. Once the wax has set, the pipe comes off and every wedge is pulled straight outwards. The year is raised on the baseplate and ends up in the bottom of the candle.

I used to rebuild that mould by hand in Fusion for each new figure. Now a small desktop app I wrote, mould-anything, does it. It takes any closed 3D model, scales it to fit the pipe, adds the peg and the recess, and works out where to cut. For every possible angle it measures how much of the surface would catch on its wedge, marks those spots in red, and suggests the cuts that let go most easily. The cuts can also be dragged by hand. The result is a set of files ready for the 3D printer.

The app is written in Python, with a three.js view for the preview. The pictures of the candles and the mould are 3D renders of the real models. The photo shows the 2026 candle fresh out of its mould.
