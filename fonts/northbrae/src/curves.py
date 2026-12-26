"""Fit smooth curves to the flattened shapes, so font files hold real Beziers.

Uses Philip Schneider's method ("An Algorithm for Automatically Fitting
Digitized Curves", Graphics Gems, 1990).
"""
import math

import numpy as np
from shapely.geometry import LineString
from shapely.geometry.polygon import orient

TOLERANCE = 0.6             # units of error allowed, on a 1000-unit em
CORNER = math.radians(32)   # sharper turns than this stay corners
STRAIGHT = 55               # edges longer than this stay straight lines


def _at(curve, t):
    t = t[:, None]
    return ((1 - t) ** 3 * curve[0] + 3 * t * (1 - t) ** 2 * curve[1]
            + 3 * t * t * (1 - t) * curve[2] + t ** 3 * curve[3])


def _unit(v):
    n = np.hypot(*v)
    return v / n if n else v


def _best_curve(p, u, start_dir, end_dir):
    a1 = (3 * u * (1 - u) ** 2)[:, None] * start_dir
    a2 = (3 * u * u * (1 - u))[:, None] * end_dir
    c = np.array([[np.sum(a1 * a1), np.sum(a1 * a2)], [np.sum(a1 * a2), np.sum(a2 * a2)]])
    rest = p - (((1 - u) ** 3 + 3 * u * (1 - u) ** 2)[:, None] * p[0]
                + ((u ** 3 + 3 * u * u * (1 - u))[:, None]) * p[-1])
    x = np.array([np.sum(a1 * rest), np.sum(a2 * rest)])
    chord = np.hypot(*(p[-1] - p[0]))
    third = np.array([chord / 3, chord / 3])
    try:
        reach = np.linalg.solve(c, x)
    except np.linalg.LinAlgError:
        reach = third
    if reach.min() < 1e-3 * chord or reach.max() > 3 * chord:
        reach = third
    return np.array([p[0], p[0] + start_dir * reach[0], p[-1] + end_dir * reach[1], p[-1]])


def _fit(p, start_dir, end_dir):
    if len(p) == 2:
        d = np.hypot(*(p[1] - p[0])) / 3
        return [np.array([p[0], p[0] + start_dir * d, p[1] + end_dir * d, p[1]])]
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    u = s / s[-1]
    for _ in range(12):
        c = _best_curve(p, u, start_dir, end_dir)
        off = _at(c, u) - p
        error = np.hypot(*off.T)
        worst = int(error.argmax())
        if error[worst] < TOLERANCE:
            return [c]
        d1 = (3 * ((1 - u) ** 2)[:, None] * (c[1] - c[0]) + 6 * (u * (1 - u))[:, None] * (c[2] - c[1])
              + 3 * (u * u)[:, None] * (c[3] - c[2]))
        d2 = 6 * (1 - u)[:, None] * (c[2] - 2 * c[1] + c[0]) + 6 * u[:, None] * (c[3] - 2 * c[2] + c[1])
        slope = np.sum(d1 * d1, 1) + np.sum(off * d2, 1)
        slope[abs(slope) < 1e-9] = 1e-9
        u = np.maximum.accumulate(np.clip(u - np.sum(off * d1, 1) / slope, 0, 1))
    i = min(max(worst, 1), len(p) - 2)
    middle = _unit(p[i - 1] - p[i + 1])
    return _fit(p[: i + 1], start_dir, middle) + _fit(p[i:], -middle, end_dir)


def _contour(ring, pen):
    p = np.array(LineString(ring.coords).simplify(0.12).coords)[:-1]
    n = len(p)
    edge = np.roll(p, -1, 0) - p
    length = np.hypot(*edge.T)
    angle = np.arctan2(edge[:, 1], edge[:, 0])
    turn = np.abs((angle - np.roll(angle, 1) + np.pi) % (2 * np.pi) - np.pi)
    straight = length > STRAIGHT
    breaks = np.flatnonzero((turn > CORNER) | straight | np.roll(straight, 1))
    if len(breaks) == 0:
        breaks = np.array([0, n // 2])
    pen.moveTo(tuple(p[breaks[0]]))
    for a, b in zip(breaks, np.r_[breaks[1:], breaks[0] + n]):
        if b - a == 1:
            if b < breaks[0] + n:
                pen.lineTo(tuple(p[b % n]))
            continue
        run = np.array([p[k % n] for k in range(a, b + 1)])
        before, after = (a - 1) % n, b % n
        # Leave a straight edge in its own direction, so the join is smooth.
        start = (edge[before] / length[before] if straight[before] and turn[a % n] < 0.3
                 else _unit(run[1] - run[0]))
        end = (-edge[after] / length[after] if straight[after] and turn[after] < 0.3
               else _unit(run[-2] - run[-1]))
        for c in _fit(run, start, end):
            pen.curveTo(*[tuple(q) for q in c[1:]])
    pen.closePath()


def draw_shape(shape, pen):
    """Draw a shape with any fontTools pen."""
    for part in getattr(shape, "geoms", [shape]):
        part = orient(part, 1)
        for ring in [part.exterior, *part.interiors]:
            _contour(ring, pen)
