"""Work out the gap between every pair of letters from their shapes."""
from shapely.geometry import LineString

from .drawing import moved

SIDE = 25           # space built into each side of a glyph
WORD_SPACE = 250
PUNCTUATION = set(".,·:;!?’‘“”-–—/()…+")

AREA = 86           # average white space wanted between two letters
DEPTH = 95          # white space deeper than this doesn't count
EXTRA = 10
MIN_GAP = 40        # closest two letters may come

# Pairs that need a different closest distance: (left glyphs, right glyphs, gap)
EXCEPTIONS = [
    ({"R", "K", "Q"}, {"A", "A.alt", "M", "X", "K", "S"}, 12),  # kicked legs tuck in
    ({"A"}, {"V", "W"}, 64),                                    # parallel diagonals need air
    ({"V", "W"}, {"A"}, 64),
    ({"A", "A.alt"}, {"M", "K", "X", "R"}, 22),
]


def _edges(shape, right):
    x0, _, x1, _ = shape.bounds
    out = []
    for y in range(20, 700, 20):
        cut = shape.intersection(LineString([(-999, y), (1999, y)]))
        out.append(300 if cut.is_empty else (x1 - cut.bounds[2] if right else cut.bounds[0] - x0))
    return out


def _min_gap(a, b):
    for left, right, gap in EXCEPTIONS:
        if a in left and b in right:
            return gap
    return MIN_GAP


def pair_gap(glyphs, a, b):
    """Distance from the right edge of a to the left edge of b."""
    if a in PUNCTUATION or b in PUNCTUATION:
        return 54
    left, right = glyphs[a], glyphs[b]
    space = [x + y for x, y in zip(_edges(left, True), _edges(right, False))]
    lo, hi = -250, 250
    for _ in range(24):
        mid = (lo + hi) / 2
        if sum(min(max(s + mid, 0), DEPTH) for s in space) / len(space) < AREA:
            lo = mid
        else:
            hi = mid
    gap = lo
    left = moved(left, -left.bounds[2])
    right = moved(right, -right.bounds[0])
    closest = _min_gap(a, b)
    while left.distance(moved(right, gap)) < closest:
        gap += 2
    return gap + EXTRA


def kerning(glyphs):
    """{(a, b): adjustment} for every pair that needs one."""
    out = {}
    for a in glyphs:
        for b in glyphs:
            value = round(pair_gap(glyphs, a, b) - 2 * SIDE)
            if value:
                out[a, b] = value
    return out
