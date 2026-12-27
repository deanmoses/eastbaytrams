"""Drawing tools: turn short path descriptions into shapes.

Units: 1000 per em. The baseline is y=0 and capitals are 700 high. y points up.
Paths use SVG-style commands M, L, Q and C with absolute coordinates only.
"""

import itertools
import math
import re

from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union

CAP = 700

_ARGS = {"M": 1, "L": 1, "Q": 2, "C": 3}
_CAP_BAND = box(-200, 0, 1200, CAP)


def join(*shapes):
    return unary_union(shapes)


def _bezier(points, steps=28):
    out = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        if len(points) == 4:
            weights = (u**3, 3 * u * u * t, 3 * u * t * t, t**3)
        else:
            weights = (u * u, 2 * u * t, t * t)
        out.append(tuple(sum(w * p[axis] for w, p in zip(weights, points)) for axis in (0, 1)))
    return out


def points(path):
    """Flatten a path description to a list of points."""
    tokens = re.findall(r"[MLCQ]|-?[\d.]+", path)
    i, out, cmd = 0, [], ""
    while i < len(tokens):
        if tokens[i] in _ARGS:
            cmd = tokens[i]
            i += 1
        n = _ARGS[cmd]
        args = [(float(tokens[i + 2 * k]), float(tokens[i + 2 * k + 1])) for k in range(n)]
        i += 2 * n
        out += args if n == 1 else _bezier([out[-1]] + args)[1:]
    return out


def shape(path):
    """A filled outline."""
    return Polygon(points(path)).buffer(0)


def stroke(path, width, start=0, end=0, reach=70):
    """A pen stroke along a centerline.

    width: one number, or [(t, width), ...] with t running from 0 to 1.
    start, end: extra half-width flared on at each end, over `reach` units.
    """
    if not isinstance(width, list):
        width = [(0, width), (1, width)]
    line = LineString(points(path))
    length, steps = line.length, 120
    left, right = [], []
    for i in range(steps + 1):
        t = i / steps
        s = length * i / steps
        p = line.interpolate(s)
        a = line.interpolate(max(0, s - 1.5))
        b = line.interpolate(min(length, s + 1.5))
        dx, dy = b.x - a.x, b.y - a.y
        m = math.hypot(dx, dy)
        nx, ny = -dy / m, dx / m
        for (t0, w0), (t1, w1) in itertools.pairwise(width):
            if t0 <= t <= t1:
                k = (t - t0) / (t1 - t0)
                k = k * k * (3 - 2 * k)
                half = (w0 + (w1 - w0) * k) / 2
        if s < reach:
            half += start * (1 - s / reach) ** 2.2
        if length - s < reach:
            half += end * (1 - (length - s) / reach) ** 2.2
        left.append((p.x + nx * half, p.y + ny * half))
        right.append((p.x - nx * half, p.y - ny * half))
    # A quad per step, merged, so tight curves can't fold over themselves.
    return unary_union([Polygon([left[i], left[i + 1], right[i + 1], right[i]]).buffer(0.05) for i in range(steps)])


def trim(s):
    """Cut a stroke flat at the baseline and cap height."""
    return s.intersection(_CAP_BAND)


def ellipse(cx, cy, rx, ry):
    return affinity.scale(Point(cx, cy).buffer(1, 64), rx, ry)


def rotated(s, origin="center"):
    return affinity.rotate(s, 180, origin=origin)


def mirrored(s):
    return affinity.scale(s, -1, 1)


def moved(s, dx, dy=0):
    return affinity.translate(s, dx, dy)


def soften(s, inside, outside):
    """Ease corners by the given radii, for a printed look."""
    s = s.buffer(0.5).buffer(-0.5)
    s = s.buffer(inside).buffer(-inside)
    return s.buffer(-outside).buffer(outside)


def crisp(s, inside):
    """Like soften, but keeps outside corners sharp. Bold is grown from these."""
    s = s.buffer(0.5, join_style=2).buffer(-0.5, join_style=2)
    return s.buffer(inside).buffer(-inside, join_style=2)
