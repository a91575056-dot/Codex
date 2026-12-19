"""Inspect the untransformed rectangular panels in the two MIEZ bakeries.
Run blender -b art/bakery4.blend --python-exit-code 1 -P tools/audit4.py
Repeat with art/bakery.blend to compare V3. No files are written.
"""
from collections import defaultdict

import bpy


def audit():
    groups = defaultdict(list)
    pairs, rectangles, area = 0, 0, 0.0
    for obj in bpy.data.objects:
        if obj.type != 'MESH':
            continue
        coords = [tuple(round(x, 5) for x in v.co) for v in obj.data.vertices]
        for face in obj.data.polygons:
            if len(face.vertices) != 4:
                continue
            points = [coords[i] for i in face.vertices]
            spans = [sorted({p[i] for p in points}) for i in range(3)]
            if sorted(map(len, spans)) != [1, 2, 2]:
                continue
            axis = next(i for i, span in enumerate(spans) if len(span) == 1)
            normal = round(face.normal[axis])
            if not normal:
                continue
            rectangles += 1
            a, b = [s for s in spans if len(s) == 2]
            key = (normal, axis, spans[axis][0])
            label = f'{obj.name}#{face.index}'
            for c, d, other in groups[key]:
                width = min(a[1], c[1]) - max(a[0], c[0])
                depth = min(b[1], d[1]) - max(b[0], d[0])
                if width > 0 and depth > 0:
                    pairs += 1
                    area += width * depth
                    print(key, label, other, width * depth)
            groups[key].append((a, b, label))
    print(f'PANELS {rectangles} PAIRS {pairs} SUM_M2 {area:.6f}')


audit()
