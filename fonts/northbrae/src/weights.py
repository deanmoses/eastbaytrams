"""Turn the raw drawings into Regular and Bold."""
from shapely import affinity

from .drawing import CAP, crisp, soften
from .letters import CORNERS, DEFAULT_CORNERS, draw

BOLD_GROW = 22      # units added on every side
BOLD_WIDEN = 1.035  # reopens the inside spaces a little


def regular():
    return {c: soften(g, *CORNERS.get(c, DEFAULT_CORNERS)) for c, g in draw().items()}


def _embolden(g):
    g = g.simplify(0.25).buffer(BOLD_GROW, join_style=2, mitre_limit=1.75)
    k = CAP / (CAP + 2 * BOLD_GROW)     # squeeze back to the same cap height
    g = affinity.affine_transform(g, [BOLD_WIDEN, 0, 0, k, 0, BOLD_GROW * k])
    return g.buffer(6, resolution=12).buffer(-6, resolution=12).buffer(-3).buffer(3)


def bold():
    return {c: _embolden(crisp(g, CORNERS.get(c, DEFAULT_CORNERS)[0])) for c, g in draw().items()}


MASTERS = {"Regular": regular, "Bold": bold}
