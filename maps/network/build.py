"""Trace the historic network along today's streets and write it as geometry.

    python3 build.py            write data/network.geojson
    python3 build.py --check    fail if the file is not what the records make

Reads the records in data/rail/ (the tracks, and the services that rode them), the claims and sources in
data/evidence/, settings.json (the places, the ways off the streets and the streets' other names), and
data/streets.json and data/towns.json (the base data that fetch.py extracts). Writes data/network.geojson,
whose shape data/schemas/network-map.schema.json gives, and prints what it could not trace or place. Standard
library only. The website's map component draws the file.

How it goes:

1. Every run of every service is traced along the streets its legs name, as one line, so that a corner is where
   the whole run is shortest. A stub's tracks are joined into runs wherever one ends in the next one's street.
2. Each block of a street that a run rides is given the leg's track, and on it the service with its routing's day.
3. Each track is traced alone, from end to end. Each `between` of its `use` and `stretches` is found along that
   line, and so is each block, so a block takes the evidence and the days that cover it.
4. Blocks side by side on which the same is known are joined into a stretch, and a stretch is cut at a town limit.
"""

import heapq
import itertools
import json
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[1] / "data"
OUT = HERE / "data" / "network.geojson"
# Two streets with no junction in common still count as meeting if they come this close, in metres.
NEAR = 170
# Two pieces of one street are joined across a gap up to this long, in metres.
GAP = 420
# A street's dead end is a side stub, and no way on, where the straight link over the gap beside it would turn back
# by more than this many degrees. The gap is then joined at the junction the stub leaves.
BACK = 90
# A divided street: two stretches of one street that run side by side between these distances apart, in metres,
# for at least this share of the shorter one's length, are the two roadways of it.
TWIN_FROM, TWIN_TO, TWIN_SHARE = 5, 45, 0.6
# One junction: the Census draws a big junction as several points joined by short links. Two points joined by a
# link no longer than MERGE, in metres, count as one junction, so long as no junction grows wider than WIDEST.
MERGE, WIDEST = 35, 45
# A stretch's own points within this many metres of a junction that was moved are left out.
SETTLE = 25
# Two pieces of one street whose ends come this close, in metres, are one street: the ends are one junction.
TOUCH = 25
# A roadway left out for no more than this many metres is put back, and its twin left out instead, when leaving
# it out cuts the street in two: it was the way through, and the twin a slip beside it.
SLIP = 200
# A stray point of the Census's: one where a stretch turns by KINK degrees or more, and which lies within JOG
# metres of the straight line between the points before and after it. It is left out. A real corner drawn with
# points this close together loses at most that much of its shape.
KINK, JOG = 40, 10
# A cross street is on a track's line if its junction with the street lies this near the line, in metres. One
# farther off is taken at the line's nearest point, as data/check_legs.py takes a street that stands apart.
ON_LINE = 40
# A block is on a stretch of a track if its middle lies no farther than this beyond the stretch's ends, in metres.
# A dated fact or a stretch of a track told `between` two names holds on a block whose middle is no more than this
# far outside them, in metres. Small, or a fact that ends at a corner is given to the block beyond the corner.
INSIDE = 10
# data/check_legs.py lets a leg lie that far beyond its track's end: its SLACK.
SLACK = 70
# A track's end is on the map where a block of the track ends this near it, in metres.
AT_END = 80

M_PER_DEG = 111_320
# A degree of longitude is this much shorter than one of latitude, for measuring in metres anywhere in the East Bay.
M_SQUASH = math.cos(math.radians(37.8))
ABOUT = (
    "Built by maps/network/build.py from the records in data/rail/: do not edit. The historic network, with each "
    "stretch of street drawn once. data/schemas/network-map.schema.json gives its shape. A line is a stretch of "
    "one street on which the same is known from end to end: the `tracks` that lay there, each with the `evidence` "
    "its rails rest on, the dated `use` that holds there and the `services` that rode those rails. A point is where a "
    "track or a service's run ends. The file holds ids and where things are: names, companies, kinds, sources and "
    "reasons are in the records, by id. `town` is the town whose limits of today a stretch lies in, from the "
    "Census Bureau's places. "
    "The street geometry is from the US Census Bureau's TIGER/Line files."
)
# A line is tried against the towns' limits every this many metres.
TOWN_STEP = 10
# A piece of a line shorter than this many metres, with more of the line on both sides of it, is counted with the
# piece before it. A street that runs along a town limit would otherwise be cut wherever the two drawings of it cross.
SLIVER = 100


def metres(a, b):
    return math.hypot((a[0] - b[0]) * M_SQUASH, a[1] - b[1]) * M_PER_DEG


# ---------------------------------------------------------------------------
# Tracing a run along the streets


def xy_m(p):
    return (p[0] * M_SQUASH * M_PER_DEG, p[1] * M_PER_DEG)


def one_roadway(stretches, crossed):
    """A street's stretches with the second roadway of any divided part left out.

    The Census draws a street with a median as two roadways. Left alone, two lines on such a street can be
    traced along different roadways and look like two streets. So where two stretches run side by side, one
    is dropped: the roadways are told apart by following each straight on from block to block, and of each
    pair of roadways the one that meets fewer other streets goes, or the shorter if they meet as many.
    `crossed` is the set of junctions that some other street here also touches.

    Returns the stretches kept, and what the roadway left out leaves hanging: a dict from each of its junctions
    that a kept stretch still comes to, to the junctions of the roadway kept beside it. one_junction() joins them.
    """
    lines = [[xy_m(p) for p in points] for _, _, points in stretches]
    # Every stretch cut into samples about 15 m apart: (x, y, heading), found again through a grid of 50 m cells.
    samples, grid = [], {}
    for i, line in enumerate(lines):
        mine = []
        for (ax, ay), (bx, by) in itertools.pairwise(line):
            length = math.hypot(bx - ax, by - ay)
            if not length:
                continue
            heading = math.atan2(by - ay, bx - ax)
            for k in range(max(1, round(length / 15))):
                f = (k + 0.5) / max(1, round(length / 15))
                mine.append((ax + (bx - ax) * f, ay + (by - ay) * f, heading))
        samples.append(mine)
        for x, y, heading in mine:
            grid.setdefault((int(x // 50), int(y // 50)), []).append((x, y, heading, i))
    # The twins of each stretch: the stretches beside it for most of its length.
    twins = {}
    for i, mine in enumerate(samples):
        beside = {}
        for x, y, heading in mine:
            seen = set()
            for cx in (-1, 0, 1):
                for cy in (-1, 0, 1):
                    for ox, oy, other, j in grid.get((int(x // 50) + cx, int(y // 50) + cy), []):
                        turn = abs((heading - other + math.pi / 2) % math.pi - math.pi / 2)
                        if j != i and j not in seen and turn < 0.35:
                            # Beside means off to the side, not further along the same roadway.
                            dx, dy = ox - x, oy - y
                            off = abs(dx * -math.sin(heading) + dy * math.cos(heading))
                            on = abs(dx * math.cos(heading) + dy * math.sin(heading))
                            if TWIN_FROM <= off <= TWIN_TO and on <= 20:
                                seen.add(j)
            for j in seen:
                beside[j] = beside.get(j, 0) + 1
        for j, count in beside.items():
            if mine and count >= TWIN_SHARE * min(len(mine), len(samples[j])):
                twins.setdefault(i, set()).add(j)
                twins.setdefault(j, set()).add(i)
    if not twins:
        return stretches, {}
    # Which stretches carry straight on from which, at a junction they share.
    at = {}
    for i in twins:
        a, b, _ = stretches[i]
        at.setdefault(a, []).append((i, lines[i][0], lines[i][1]))
        at.setdefault(b, []).append((i, lines[i][-1], lines[i][-2]))
    onward = {}
    for here in at.values():
        for i, p, q in here:
            for j, _, r in here:
                if j != i and j not in twins[i]:
                    turn = math.atan2(q[1] - p[1], q[0] - p[0]) - math.atan2(r[1] - p[1], r[0] - p[0])
                    if abs(abs((turn + math.pi) % (2 * math.pi) - math.pi) - math.pi) < 0.6:
                        onward.setdefault(i, set()).add(j)
    # Give each stretch a side: the same as the one it carries on from, the other from its twin.
    side = {}
    for start in sorted(twins):
        if start in side:
            continue
        side[start] = (start, 0)
        stack = [start]
        while stack:
            i = stack.pop()
            group, s = side[i]
            for j, flip in [(j, 0) for j in onward.get(i, ())] + [(j, 1) for j in twins[i]]:
                if j not in side:
                    side[j] = (group, s ^ flip)
                    stack.append(j)
    worth = {}
    for i, key in side.items():
        met, length = worth.get(key, (set(), 0))
        met |= {node for node in stretches[i][:2] if node in crossed}
        worth[key] = (met, length + sum(math.dist(p, q) for p, q in zip(lines[i], lines[i][1:])))
    score = {key: (len(met), length, -key[1]) for key, (met, length) in worth.items()}
    dropped = {i for i, (group, s) in side.items() if score[(group, s)] < score.get((group, 1 - s), (-1,))}

    def pieces(out):
        """How many pieces the street is in without the stretches in `out`."""
        piece = {}
        for i, (a, b, _) in enumerate(stretches):
            if i not in out:
                piece.setdefault(a, [a])
                piece.setdefault(b, [b])
                if piece[a] is not piece[b]:
                    piece[a] += piece[b]
                    for node in piece[a]:
                        piece[node] = piece[a]
        return len({id(nodes) for nodes in piece.values()})

    # Where leaving a short run of roadway out cut the street in two, its twin goes instead: the twin was a slip
    # beside the street, or the short roadway of a wide junction, and not the way through. A run is the stretches
    # left out that join end to end at junctions nothing kept comes to.
    stays = {node for i, (a, b, _) in enumerate(stretches) if i not in dropped for node in (a, b)}
    run = {i: [i] for i in dropped}
    ends = {}
    for i in sorted(dropped):
        for node in stretches[i][:2]:
            j = ends.setdefault(node, i)
            if node not in stays and run[i] is not run[j]:
                run[i] += run[j]
                for k in run[i]:
                    run[k] = run[i]
    for i in sorted(dropped):
        back = set(run[i])
        if run[i][0] != i or not back <= dropped:
            continue  # counted with another stretch of its run, or put back since
        if sum(math.dist(p, q) for k in back for p, q in zip(lines[k], lines[k][1:])) > SLIP:
            continue
        swapped = (dropped - back) | {j for k in back for j in twins[k] if j not in dropped}
        if pieces(swapped) < pieces(dropped):
            dropped = swapped
    kept = [stretch for i, stretch in enumerate(stretches) if i not in dropped]
    stays = {node for a, b, _ in kept for node in (a, b)}
    hanging = {}
    for i in sorted(dropped):
        beside = {node for j in twins[i] if j not in dropped for node in stretches[j][:2]}
        for node in stretches[i][:2]:
            if (node in stays or node in crossed) and node not in beside:
                hanging.setdefault(node, set()).update(beside)
    return kept, hanging


def one_junction(streets, touched, hanging):
    """Which junction each of the Census's points belongs to: a dict from every point's id to its junction's,
    and a dict from every point's id to where it is.

    The shortest links are taken first, and a link is passed over if merging its ends would make a junction
    wider than WIDEST. A junction takes the id and the place of its point that the most streets here touch.
    """
    at, short = {}, []
    for stretches in streets.values():
        for a, b, points in stretches:
            at[a], at[b] = tuple(points[0]), tuple(points[-1])
    for name, stretches in streets.items():
        for a, b, points in stretches:
            length = sum(metres(p, q) for p, q in itertools.pairwise(points))
            if a != b and length <= MERGE:
                short.append((length, a, b))
        # Two pieces of one street that all but touch, as where one roadway of a divided street was left out
        # and the other carries on a few metres to the side, are joined the same way.
        piece = {}
        for a, b, _ in stretches:
            piece.setdefault(a, [a])
            piece.setdefault(b, [b])
            if piece[a] is not piece[b]:
                piece[a] += piece[b]
                for node in piece[a]:
                    piece[node] = piece[a]
        nodes = sorted(piece)
        for i, a in enumerate(nodes):
            for b in nodes[i + 1 :]:
                if piece[a] is not piece[b] and metres(at[a], at[b]) <= TOUCH:
                    short.append((metres(at[a], at[b]), a, b))
        # So is a junction that a left-out roadway leaves hanging, to the nearest junction of the roadway kept
        # in its place, which lies up to a roadway's width away.
        for a, kept in sorted(hanging[name].items()):
            if a not in at:
                continue  # every street that came to it has left it out
            reach = min(((metres(at[a], at[b]), a, b) for b in kept if b in piece), default=(math.inf,))
            if reach[0] <= TWIN_TO and (a not in piece or piece[a] is not piece[reach[2]]):
                short.append(reach)
    group = {node: [node] for node in at}
    for _, a, b in sorted(short):
        if group[a] is not group[b] and all(metres(at[p], at[q]) <= WIDEST for p in group[a] for q in group[b]):
            group[a] += group[b]
            for node in group[a]:
                group[node] = group[a]
    return {node: min(members, key=lambda n: (-len(touched[n]), n)) for node, members in group.items()}, at


def crossings(streets, one, at):
    """Where each junction is: a dict from a junction's id to its place.

    A junction of one point is at that point. One made of several is put where the streets through it cross:
    the place nearest to every street's own line, each taken from where the street comes in and the way it is
    heading there. Put at any one of its points, it would pull the other streets to the side as they pass.
    Where that place falls outside the junction's own points, the middle of them is used.
    """
    members, arms = {}, {}
    for node, junction in one.items():
        members.setdefault(junction, []).append(node)
    for stretches in streets.values():
        for a, b, points in stretches:
            if one[a] == one[b]:
                continue
            for node, line in ((a, points), (b, points[::-1])):
                if len(members[one[node]]) > 1:
                    # The heading is taken to a point a little way off, since the last few metres often bend.
                    far = next((p for p in line[1:] if metres(line[0], p) >= SETTLE), line[-1])
                    arms.setdefault(one[node], []).append((xy_m(line[0]), xy_m(far)))
    where = {}
    for junction, nodes in members.items():
        where[junction] = at[junction]
        if len(nodes) == 1:
            continue
        middle = [sum(xy_m(at[n])[i] for n in nodes) / len(nodes) for i in (0, 1)]
        # Least squares: the point with the smallest sum of squared distances to the lines, held a little
        # to the middle of the junction's points so that streets side by side still give an answer.
        sxx, sxy, syy, bx, by = 0.05, 0.0, 0.05, 0.05 * middle[0], 0.05 * middle[1]
        for (px, py), (qx, qy) in arms.get(junction, []):
            length = math.hypot(qx - px, qy - py)
            if not length:
                continue
            nx, ny = -(qy - py) / length, (qx - px) / length
            along = nx * px + ny * py
            sxx, sxy, syy, bx, by = sxx + nx * nx, sxy + nx * ny, syy + ny * ny, bx + nx * along, by + ny * along
        det = sxx * syy - sxy * sxy
        x, y = (syy * bx - sxy * by) / det, (sxx * by - sxy * bx) / det
        # Streets that meet at a narrow angle cross far from where the Census has them meet: keep to the middle.
        if math.hypot(x - middle[0], y - middle[1]) > max(math.dist(middle, xy_m(at[n])) for n in nodes):
            x, y = middle
        where[junction] = (round(x / (M_SQUASH * M_PER_DEG), 6), round(y / M_PER_DEG, 6))
    return where


def unkinked(points):
    """A stretch's points without the Census's stray ones: a point between two junctions where the line turns
    by KINK degrees or more, and which lies within JOG of the straight line between its neighbors."""
    kept = [points[0]]
    for here, after in itertools.pairwise(points[1:]):
        (ax, ay), (bx, by), (cx, cy) = xy_m(kept[-1]), xy_m(here), xy_m(after)
        turn = math.atan2((bx - ax) * (cy - by) - (by - ay) * (cx - bx), (bx - ax) * (cx - bx) + (by - ay) * (cy - by))
        off = abs((cx - ax) * (by - ay) - (cy - ay) * (bx - ax)) / (math.hypot(cx - ax, cy - ay) or 1)
        if abs(math.degrees(turn)) < KINK or off > JOG:
            kept.append(here)
    return kept + [points[-1]]


def with_straightened(streets, changes):
    """The streets, with a stretch that has been bent since the trams put back the way it ran: settings.json's
    `straightened`.

    Each entry names today's stretch by its two ends, `today`, and gives the `points` it ran by. As with a way in
    `own ground`, an end written as the very point of a street's junction is that junction.
    """
    at = {
        tuple(points[end]): node for its in streets.values() for a, b, points in its for node, end in ((a, 0), (b, -1))
    }
    streets = dict(streets)
    for name, entries in changes.items():
        for entry in entries:
            today = {tuple(point) for point in entry["today"]}
            kept = [its for its in streets.get(name, []) if {tuple(its[2][0]), tuple(its[2][-1])} != today]
            if len(kept) != len(streets.get(name, [])) - 1:
                raise SystemExit(f"settings.json: `straightened` names no one stretch of {name!r} in data/streets.json")
            points = entry["points"]
            ends = [at.get(tuple(point)) for point in (points[0], points[-1])]
            if None in ends:
                raise SystemExit(f"settings.json: `straightened` ends {name!r} at a point that is no street's junction")
            streets[name] = [*kept, [*ends, points]]
    return streets


def with_own_ground(streets, ways):
    """The streets, with the ways in settings.json's `own ground` that rails took off the streets.

    Each is one stretch. An end written as the very point of a street's junction is that junction, so the line
    turns there from one to the other. Any other end is a point of its own.
    """
    at = {
        tuple(points[end]): node for its in streets.values() for a, b, points in its for node, end in ((a, 0), (b, -1))
    }
    streets, new = dict(streets), itertools.count(-1, -1)
    for name, pieces in ways.items():
        # A piece that carries on a street of today lengthens it. Any other way has a name no street has.
        if (name in streets) != all(piece.get("carries on") for piece in pieces):
            raise SystemExit(f"settings.json: `own ground` has {name!r}: only a street of today can be carried on")
        streets[name] = list(streets.get(name, []))
        for piece in pieces:
            points = piece["points"]
            for end in (tuple(points[0]), tuple(points[-1])):
                if end not in at:
                    at[end] = next(new)
            streets[name].append([at[tuple(points[0])], at[tuple(points[-1])], points])
    return streets


class Streets:
    def __init__(self, data):
        self.links = {}  # street -> junction -> [(other junction, metres, points from here to there)]
        data = {name: [(a, b, unkinked(points)) for a, b, points in stretches] for name, stretches in data.items()}
        touched = {}
        for name, stretches in data.items():
            for a, b, _ in stretches:
                touched.setdefault(a, set()).add(name)
                touched.setdefault(b, set()).add(name)
        crossed = {node for node, names in touched.items() if len(names) > 1}
        roadways = {name: one_roadway(stretches, crossed) for name, stretches in data.items()}
        kept = {name: stretches for name, (stretches, _) in roadways.items()}
        one, at = one_junction(kept, touched, {name: hanging for name, (_, hanging) in roadways.items()})
        self.where = crossings(kept, one, at)
        for name, stretches in kept.items():
            links = self.links.setdefault(name, {})
            for a, b, points in stretches:
                if one[a] == one[b]:
                    continue  # a link inside one junction
                a, b = one[a], one[b]
                # The stretch is drawn to where its junctions are. Its own points close to an end that moved
                # are left out, or the line would jog on its way in.
                inner = [
                    p
                    for p in points[1:-1]
                    if all(
                        metres(end, self.where[node]) < 1 or min(metres(p, end), metres(p, self.where[node])) > SETTLE
                        for end, node in ((points[0], a), (points[-1], b))
                    )
                ]
                points = [list(self.where[a])] + inner + [list(self.where[b])]
                length = sum(metres(p, q) for p, q in itertools.pairwise(points))
                links.setdefault(a, []).append((b, length, points))
                links.setdefault(b, []).append((a, length, points[::-1]))
        for links in self.links.values():
            self.bridge(links)
        self.cache = {}

    def bridge(self, links):
        """Join the pieces of one street across short gaps, such as a square or a freeway crossing.

        Each gap gets a straight link.
        """
        piece = {}
        for start in links:
            if start in piece:
                continue
            stack = [start]
            while stack:
                node = stack.pop()
                if node not in piece:
                    piece[node] = start
                    stack += [other for other, _, _ in links[node]]
        closest = {}
        nodes = sorted(links)
        for i, a in enumerate(nodes):
            for b in nodes[i + 1 :]:
                if piece[a] != piece[b]:
                    d = metres(self.where[a], self.where[b])
                    key = tuple(sorted((piece[a], piece[b])))
                    if d <= GAP and d < closest.get(key, (math.inf,))[0]:
                        closest[key] = (d, a, b)
        ends = [self.past_stub(links, a, b) for _, a, b in closest.values()]
        for a, b in ends:
            d = metres(self.where[a], self.where[b])
            # A gap counts as a little longer than it is, so that a run which could as well go by a street
            # that is drawn there takes the street.
            links[a].append((b, d * 1.1, [list(self.where[a]), list(self.where[b])]))
            links[b].append((a, d * 1.1, [list(self.where[b]), list(self.where[a])]))

    def past_stub(self, links, a, b):
        """The two junctions to join over a gap, given the two that lie closest: past any side stub.

        Where a street breaks off, a stub of it to one side can reach nearer to the far piece than its true end
        does. Joined at the stub's tip, the line would go out along the stub and come back.
        """
        for _ in range(2):
            a, b = b, a
            onward = links[a]
            if len(onward) == 1:
                (ax, ay), (bx, by) = xy_m(self.where[a]), xy_m(self.where[b])
                nx, ny = xy_m(self.where[onward[0][0]])
                # The way on from the link's end: more than BACK degrees from the way the link comes in.
                turn = math.atan2(
                    (ax - bx) * (ny - ay) - (ay - by) * (nx - ax), (ax - bx) * (nx - ax) + (ay - by) * (ny - ay)
                )
                if abs(math.degrees(turn)) > BACK:
                    a = onward[0][0]
        return a, b

    def along(self, street, start):
        """Shortest way from one junction to every other, staying on one street."""
        key = (street, start)
        if key not in self.cache:
            best, back, heap = {start: 0.0}, {}, [(0.0, start)]
            while heap:
                d, node = heapq.heappop(heap)
                if d > best[node]:
                    continue
                for other, length, points in self.links[street][node]:
                    if d + length < best.get(other, math.inf):
                        best[other] = d + length
                        back[other] = (node, points)
                        heapq.heappush(heap, (d + length, other))
            self.cache[key] = (best, back)
        return self.cache[key]

    def path(self, street, start, end):
        _, back = self.along(street, start)
        legs, node = [], end
        while node != start:
            node, points = back[node]
            legs.append(points)
        return [p for leg in reversed(legs) for p in leg]

    def hops(self, street, start, end):
        """The same way as path(), as the stretches between junctions: (from, to, points)."""
        _, back = self.along(street, start)
        hops, node = [], end
        while node != start:
            before, points = back[node]
            hops.append((before, node, [tuple(p) for p in points]))
            node = before
        return hops[::-1]

    def meetings(self, a, b):
        """Where two streets meet: pairs of (junction on a, junction on b).

        The same junction twice if they share one.
        """
        shared = set(self.links[a]) & set(self.links[b])
        if shared:
            return [(n, n) for n in shared]
        pairs = []
        for n in self.links[a]:
            for m in self.links[b]:
                d = metres(self.where[n], self.where[m])
                if d <= NEAR:
                    pairs.append((d, n, m))
        return [(n, m) for _, n, m in sorted(pairs)[:4]]

    def nearest(self, street, point):
        return min(self.links[street], key=lambda n: metres(self.where[n], point))


def trace(run, streets, places):
    """Turn a run into its stretches: a list of (street, points, hops), one for each street it rides.

    The points are (lon, lat). The hops are the same stretch cut at every junction, each as (from, to, points).

    A run is a list of names. The tram runs along every name but the first
    and last, which only say where it starts and ends: each is a cross street
    or a place from settings.json.
    """
    ridden = run[1:-1]
    for name in ridden:
        if name not in streets.links:
            raise ValueError(f"no street named {name!r} in data/streets.json: run fetch.py")
    # The choices at each change of street:
    # (junction where the old street is left, junction where the new one is joined).
    stages = []
    for before, after in itertools.pairwise(run):
        if before in places:
            n = streets.nearest(after, places[before])
            stages.append([(n, n)])
        elif after in places:
            n = streets.nearest(before, places[after])
            stages.append([(n, n)])
        else:
            if before not in streets.links or after not in streets.links:
                missing = before if before not in streets.links else after
                raise ValueError(f"no street named {missing!r} in data/streets.json: run fetch.py")
            found = streets.meetings(before, after)
            if not found:
                raise ValueError(f"{before} and {after} do not meet")
            stages.append(found)
    # Pick the choices that make the whole run shortest.
    best = {choice: (0.0, None) for choice in stages[0]}
    history = [best]
    for street, stage in zip(ridden, stages[1:]):
        new = {}
        for choice in stage:
            for prev, (cost, _) in best.items():
                reach, _ = streets.along(street, prev[1])
                if choice[0] not in reach:
                    continue
                hop = metres(streets.where[choice[0]], streets.where[choice[1]])
                total = cost + reach[choice[0]] + hop
                if total < new.get(choice, (math.inf,))[0]:
                    new[choice] = (total, prev)
        if not new:
            raise ValueError(f"cannot get along {street}: its pieces do not join up")
        best = new
        history.append(best)
    choice = min(best, key=lambda c: best[c][0])
    chosen = []
    for stage in reversed(history):
        chosen.append(choice)
        choice = stage[choice][1]
    chosen.reverse()
    legs = []
    left = None  # the junction where the street before was left
    for street, start, end in zip(ridden, chosen, chosen[1:]):
        leg = streets.path(street, start[1], end[0]) or [streets.where[start[1]]]
        hops = streets.hops(street, start[1], end[0])
        if legs and legs[-1][1][-1] != tuple(leg[0]):
            # The two streets do not share a junction: carry the line across the short gap between them.
            leg = [legs[-1][1][-1]] + list(leg)
            hops = [(left, start[1], [streets.where[left], streets.where[start[1]]])] + hops
        left = end[0]
        leg = [tuple(p) for p in leg]
        legs.append((street, [p for i, p in enumerate(leg) if i == 0 or p != leg[i - 1]], hops))
    return legs


def joined(legs):
    """A run's stretches as one line."""
    points = [p for _, leg, _ in legs for p in leg]
    return [p for i, p in enumerate(points) if i == 0 or p != points[i - 1]]


class Towns:
    """The towns' limits of today, from data/towns.json, and which town a point lies in."""

    def __init__(self, towns):
        self.towns = []
        for town in towns:
            xs = [x for ring in town["rings"] for x, _ in ring]
            ys = [y for ring in town["rings"] for _, y in ring]
            self.towns.append((town["name"], (min(xs), min(ys), max(xs), max(ys)), town["rings"]))

    def at(self, point):
        """The town a point lies in, or None. A point is inside when a ray from it crosses the rings an odd number
        of times, so a hole in a town, as Piedmont is in Oakland, is outside it."""
        x, y = point
        for name, (west, south, east, north), rings in self.towns:
            if not (west <= x <= east and south <= y <= north):
                continue
            inside = False
            for ring in rings:
                for (x1, y1), (x2, y2) in itertools.pairwise(ring):
                    if (y1 > y) != (y2 > y) and x < x1 + (y - y1) * (x2 - x1) / (y2 - y1):
                        inside = not inside
            if inside:
                return name
        return None

    def cut(self, points):
        """Cut a line where it crosses a town limit. Return a list of (town, points), in the line's order."""

        def along(a, b, t):
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

        # Each piece is a town, its length and its points. A cut is found to within a metre by halving.
        pieces = []
        for a, b in itertools.pairwise(points):
            length = metres(a, b)
            steps = max(1, math.ceil(length / TOWN_STEP))
            start, was = 0.0, self.at(along(a, b, 0.5 / steps))
            if pieces and pieces[-1][0] == was:
                piece = pieces[-1]
            else:
                piece = [was, 0.0, [a]]
                pieces.append(piece)
            for step in range(1, steps):
                now = self.at(along(a, b, (step + 0.5) / steps))
                if now == was:
                    continue
                low, high = (step - 0.5) / steps, (step + 0.5) / steps
                while (high - low) * length > 1:
                    mid = (low + high) / 2
                    low, high = (mid, high) if self.at(along(a, b, mid)) == was else (low, mid)
                edge = tuple(round(v, 6) for v in along(a, b, high))
                piece[1] += (high - start) * length
                piece[2].append(edge)
                start, was = high, now
                piece = [was, 0.0, [edge]]
                pieces.append(piece)
            piece[1] += (1 - start) * length
            piece[2].append(b)
        kept = []
        for i, (town, length, line) in enumerate(pieces):
            sliver = 0 < i < len(pieces) - 1 and length < SLIVER
            if kept and (sliver or kept[-1][0] == town):
                kept[-1][1] += length
                kept[-1][2] += line[1:]
            else:
                kept.append([town, length, line])
        return [(town, line) for town, _, line in kept]


# ---------------------------------------------------------------------------
# The records


def folder(*parts):
    """Every record under a folder of data/, by its id."""
    return {
        record["id"]: record
        for path in sorted(DATA.joinpath(*parts).rglob("*.json"))
        if (record := json.loads(path.read_text()))
    }


def days(when):
    """A record's `when` as the file writes it: each end's date, without what it rests on."""
    return {end: moment["date"] for end, moment in when.items()}


def chained(rides):
    """Rides of one street each, as (track, [end, street, end]), joined into runs wherever one ends in the next
    one's street. Returns each run's names, and its rides in the run's order as (track, the two ends, in order).

    A stub does not say which of its tracks made one run, so this joins all that can be joined.
    """
    runs = [(names, [(track, (names[0], names[-1]))]) for track, names in rides]

    def turned(run):
        return (run[0][::-1], [(track, ends[::-1]) for track, ends in run[1][::-1]])

    while True:
        for i, j in ((i, j) for i in range(len(runs)) for j in range(len(runs)) if i != j):
            for first in (runs[i], turned(runs[i])):
                for second in (runs[j], turned(runs[j])):
                    if first[0][-1] == second[0][1] and second[0][0] == first[0][-2]:
                        names = first[0][:-1] + second[0][1:]
                    elif first[0][-2] == second[0][1] and first[0][-1] == second[0][0]:
                        names = first[0][:-1] + second[0][2:]
                    else:
                        continue
                    runs = [run for at, run in enumerate(runs) if at not in (i, j)] + [(names, first[1] + second[1])]
                    break
                else:
                    continue
                break
            else:
                continue
            break
        else:
            return runs


def along_of(line, point):
    """A line's nearest point to `point`: how far off it is, and how far along the line, both in metres."""
    best, run = (math.inf, 0.0), 0.0
    px, py = xy_m(point)
    for a, b in itertools.pairwise(line):
        (ax, ay), (bx, by) = xy_m(a), xy_m(b)
        dx, dy = bx - ax, by - ay
        length = math.hypot(dx, dy)
        share = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (length * length))) if length else 0.0
        off = math.hypot(px - ax - dx * share, py - ay - dy * share)
        if off < best[0]:
            best = (off, run + length * share)
        run += length
    return best


def middle(points):
    """The point half way along a line."""
    half = sum(metres(a, b) for a, b in itertools.pairwise(points)) / 2
    for a, b in itertools.pairwise(points):
        length = metres(a, b)
        if length >= half and length:
            return (a[0] + (b[0] - a[0]) * half / length, a[1] + (b[1] - a[1]) * half / length)
        half -= length
    return points[-1]


class Network:
    """The records laid on the streets."""

    def __init__(self, streets, settings):
        self.streets = streets
        self.places = {name: tuple(point) for name, point in settings["places"].items()}
        self.settings = settings
        self.tracks = folder("rail", "tracks")
        self.services = folder("rail", "services")
        self.companies = folder("rail", "companies")
        # What a street is called today in a town that does not use its tracks' name for it, by street and town.
        self.called = {
            (record["street"], town): entry["name"]
            for record in folder("rail", "streets").values()
            for entry in record.get("today", [])
            for town in entry["towns"]
        }
        self.claims = folder("evidence", "claims")
        self.sources = folder("evidence", "sources")
        self.towns = Towns(json.loads((HERE / "data" / "towns.json").read_text()))
        self.failed = []
        # The `stretches` and `use` entries that some block holds, as (track, field, place in the list).
        self.landed = set()
        self.lines = {}  # track -> its own line from end to end, or None where it cannot be traced
        # (street, junction, junction) -> the block's points, the legs that ride it and the services on it
        self.blocks = {}
        self.ends, self.carried_on = {}, {}

    def fail(self, message):
        if message not in self.failed:
            self.failed.append(message)

    # A track alone

    def line(self, name):
        """A track's own line from its `from` to its `to`, as points, or None."""
        if name not in self.lines:
            track = self.tracks[name]
            try:
                self.lines[name] = joined(
                    trace([track["from"], track["street"], track["to"]], self.streets, self.places)
                )
            except ValueError as error:
                self.fail(f"track {name}: {error}")
                self.lines[name] = None
            if self.lines[name] is not None and len(self.lines[name]) < 2:
                # Its two ends are one spot, which data/legs-accepted.json lets stand: a line of no length.
                self.lines[name] = self.lines[name] * 2
            # A street name in two towns: the stretch that both ends meet has to be the one in the track's town.
            found = self.towns.at(middle(self.lines[name])) if self.lines[name] and "town" in track else None
            if "town" in track and self.lines[name] and found != track["town"]:
                self.fail(f"track {name}: it is traced in {found or 'no town'}, and its `town` is {track['town']}")
        return self.lines[name]

    def spots(self, name, cross):
        """How far along a track's line a cross street or place is, in metres: every spot it may be."""
        track, line = self.tracks[name], self.line(name)
        if cross == track["from"]:
            return [0.0]
        if cross == track["to"]:
            return [sum(metres(a, b) for a, b in itertools.pairwise(line))]
        if cross in self.places:
            return [along_of(line, self.places[cross])[1]]
        if cross not in self.streets.links:
            raise ValueError(f"no street named {cross!r} in data/streets.json: run fetch.py")
        found = sorted(
            along_of(line, self.streets.where[junction])
            for junction, _ in self.streets.meetings(track["street"], cross)
        )
        if not found:
            raise ValueError(f"{cross} does not meet {track['street']}")
        return [far for off, far in found if off <= ON_LINE] or [found[0][1]]

    def span(self, name, between):
        """The stretch of a track's line between two names, as (from, to) in metres along it, low first.

        Where a name meets the street at several spots, the two that lie nearest each other, as data/check_legs.py
        takes them. None where the track or a name cannot be found, which is recorded.
        """
        if self.line(name) is None:
            return None
        try:
            choices = [self.spots(name, cross) for cross in between]
        except ValueError as error:
            self.fail(f"track {name}: between {between[0]} and {between[1]}: {error}")
            return None
        a, b = min(((a, b) for a in choices[0] for b in choices[1]), key=lambda two: abs(two[0] - two[1]))
        return (min(a, b), max(a, b))

    def beyond(self, name, between, point):
        """How far a point lies beyond a stretch of a track, in metres along the track: nothing if it is on it."""
        span = self.span(name, between)
        if span is None:
            return math.inf
        off, far = along_of(self.line(name), point)
        return max(span[0] - far, far - span[1], 0.0) + max(off - ON_LINE, 0.0)

    def covers(self, name, entry, point):
        """Whether a dated fact or a stretch of a track holds at a point: the whole track, or its `between`."""
        return "between" not in entry or self.beyond(name, entry["between"], point) <= INSIDE

    # The services on the streets

    def runs(self, service):
        """A service's runs, each as its names, its rides in order as (track, the two ends), the ends the line
        goes on from, and its routing's day."""
        found = []
        for routing in service.get("routings", []):
            for run in routing["runs"]:
                legs = run["legs"]
                streets = [self.tracks[leg["track"]]["street"] for leg in legs]
                once = [street for at, street in enumerate(streets) if at == 0 or street != streets[at - 1]]
                found.append(
                    (
                        [legs[0]["between"][0], *once, legs[-1]["between"][1]],
                        [(leg["track"], tuple(leg["between"])) for leg in legs],
                        {end["at"] for end in run.get("goes on", [])},
                        tuple(sorted(days(routing["when"]).items())) if "when" in routing else (),
                    )
                )
        rides = []
        for part in service.get("stub", {}).get("tracks", []):
            track = self.tracks[part["track"]]
            first, last = part.get("between", [track["from"], track["to"]])
            rides.append((part["track"], [first, track["street"], last]))
        for names, legs in chained(rides):
            # A track's end that the rails went on from is the run's where the run ends there too.
            goes_on = {
                end["at"]
                for track, _ in legs
                for end in self.tracks[track].get("goes on", [])
                if end["at"] in (names[0], names[-1])
            }
            found.append((names, legs, goes_on, ()))
        return found

    def ride(self, name, service):
        """Trace one service's runs, and give every block they ride its legs and the service."""
        for names, legs, goes_on, when in self.runs(service):
            try:
                traced = trace(names, self.streets, self.places)
            except ValueError as error:
                self.fail(f"service {name}: {error}")
                continue
            whole = joined(traced)
            for point, at in ((whole[0], names[0]), (whole[-1], names[-1])):
                # An end the line carried on from is kept apart: it is no end of the rails, and gets no dot.
                found = self.carried_on if at in goes_on else self.ends
                found.setdefault(point, {"at": at, "tracks": set(), "services": set()})["services"].add(name)
            at = 0
            for street, _, hops in traced:
                # The legs of this street: one, or several where the run goes from one track to the next on it.
                here = []
                while at < len(legs) and self.tracks[legs[at][0]]["street"] == street:
                    here.append(legs[at])
                    at += 1
                for a, b, points in hops:
                    if a == b:
                        continue
                    key = (street, min(a, b), max(a, b))
                    block = self.blocks.setdefault(key, {"points": points if a < b else points[::-1], "legs": {}})
                    leg = here[0]
                    if len(here) > 1:
                        leg = min(here, key=lambda leg: self.beyond(leg[0], leg[1], middle(points)))
                    block["legs"].setdefault(leg[0], set()).add((name, when))

    # What is known of a track on a block

    def evidence(self, basis):
        """A basis as the file's evidence: one entry for each source, or a single guess."""
        found = {}
        for claim in basis.get("claims", []):
            record = self.claims[claim]
            named = not basis.get("inferred") and not record.get("unnamed")
            held = found.setdefault(record["source"], [False, []])
            held[0] = held[0] or named
            held[1].append(claim)
        return [
            {
                "certainty": "read" if named else "inferred",
                "source": source,
                **({"as of": self.sources[source]["as of"]} if "as of" in self.sources[source] else {}),
                "claims": claims,
            }
            for source, (named, claims) in sorted(found.items())
        ] or [{"certainty": "guessed"}]

    def passed_to(self, company, last):
        """Whether a company's services passed to another, by one `successor` or a line of them."""
        seen = set()
        while company != last and company not in seen:
            seen.add(company)
            company = self.companies.get(company, {}).get("successor", {}).get("company")
        return company == last

    def lasting(self, name, companies):
        """Of the companies that ran a service, the one every other passed it on to."""
        for last in sorted(companies):
            if all(self.passed_to(other, last) for other in companies):
                return last
        self.fail(f"service {name}: its operators name {sorted(companies)}, which no `successor` joins into one line")
        return None

    def service_here(self, name, when):
        """A service on a track's rails, with its type and the last of the companies that ran it."""
        service = self.services[name]
        companies = {operator["company"] for operator in service.get("operators", [])}
        company = self.lasting(name, companies) if companies else None
        return {
            "id": name,
            "type": service["type"],
            **({"company": company} if company else {}),
            **({"when": dict(when)} if when else {}),
        }

    def track_here(self, name, point, services):
        """A track on a block, as the file gives it: its evidence and its dated facts there."""
        track = self.tracks[name]
        basis = track["basis"]
        for at, entry in enumerate(track.get("stretches", [])):
            if self.covers(name, entry, point):
                self.landed.add((name, "stretches", at))
                basis = entry["basis"]
                break
        here = {"id": name, "evidence": self.evidence(basis)}
        use = []
        for at, entry in enumerate(track.get("use", [])):
            if "part" in entry or not self.covers(name, entry, point):
                continue
            self.landed.add((name, "use", at))
            claims = [claim for moment in entry["when"].values() for claim in moment.get("basis", {}).get("claims", [])]
            use.append(
                {
                    **({"power": entry["power"]} if "power" in entry else {}),
                    "when": days(entry["when"]),
                    **({"claims": list(dict.fromkeys(claims))} if claims else {}),
                }
            )
        if use:
            here["use"] = use
        if any("part" in entry and "between" not in entry for entry in track.get("use", [])):
            here["unplaced"] = True
        here["services"] = [self.service_here(service, when) for service, when in sorted(services)]
        return here

    def track_ends(self):
        """Add every track's two ends, where a block of the track ends there."""
        nodes, self.blocks_of = {}, {name: set() for name in self.tracks}
        for block in self.blocks.values():
            for track, services in block["legs"].items():
                nodes.setdefault(track, set()).update((tuple(block["points"][0]), tuple(block["points"][-1])))
                self.blocks_of[track] |= services
        for name, track in sorted(self.tracks.items()):
            line = self.line(name)
            if line is None:
                continue
            for point, at in ((line[0], track["from"]), (line[-1], track["to"])):
                near = min(nodes.get(name, ()), key=lambda node: metres(node, point), default=None)
                if near is None or metres(near, point) > AT_END:
                    # data/check_legs.py refuses a part of a track that no service rides. What is left is a run
                    # that leaves the track short of its end, where the next street does not meet it there.
                    print(f"track {name}: no run is drawn to its end at {at}")
                    continue
                # The rails went on where the track says so, and where a service that rode the track to this end did.
                riders = {name for name, _ in self.blocks_of[name]}
                goes_on = at in {end["at"] for end in track.get("goes on", [])} or bool(
                    riders & self.carried_on.get(tuple(near), {"services": set()})["services"]
                )
                found = self.carried_on if goes_on else self.ends
                found.setdefault(tuple(near), {"at": at, "tracks": set(), "services": set()})["tracks"].add(name)

    # The file

    def unlanded(self):
        """Fail on a fact told `between` two streets that is on no block: the map would drop it and say nothing."""
        for name, track in self.tracks.items():
            for field in ("stretches", "use"):
                for at, entry in enumerate(track.get(field, [])):
                    if "between" in entry and "part" not in entry and (name, field, at) not in self.landed:
                        ends = " and ".join(entry["between"])
                        self.fail(f"track {name}: its `{field}` entry between {ends} lies on no block of the map")

    def features(self):
        towns = self.towns
        # What is known on each block, as text, so that blocks on which the same is known can be told.
        known = {}
        for key, block in self.blocks.items():
            at = middle(block["points"])
            properties = {
                "street": key[0],
                "tracks": [self.track_here(track, at, block["legs"][track]) for track in sorted(block["legs"])],
            }
            known[key] = json.dumps(properties, ensure_ascii=False, sort_keys=True)
        groups = {}
        for key in sorted(self.blocks):
            groups.setdefault(known[key], []).append(key)
        features = []
        for text, keys in sorted(groups.items(), key=lambda group: group[1]):
            properties = json.loads(text)
            properties = {key: properties[key] for key in ("street", "tracks")}
            at = {}
            for key in keys:
                at.setdefault(key[1], []).append(key)
                at.setdefault(key[2], []).append(key)
            used = set()
            # Start at the loose ends, so a chain is walked from one end to the other; what is left is a ring.
            for first in sorted(keys, key=lambda k: (min(len(at[k[1]]), len(at[k[2]])) != 1, k)):
                if first in used:
                    continue
                node = first[1] if len(at[first[1]]) == 1 else first[2]
                key, points = first, []
                while key:
                    used.add(key)
                    leg = self.blocks[key]["points"] if node == key[1] else self.blocks[key]["points"][::-1]
                    points += leg if not points else leg[1:]
                    node = key[2] if node == key[1] else key[1]
                    onward = [k for k in at[node] if k not in used]
                    key = onward[0] if len(at[node]) == 2 and onward else None
                for town, piece in towns.cut(points):
                    street, *rest = properties.items()
                    called = self.called.get((properties["street"], town))
                    here = [*([("called", called)] if called else []), *([("town", town)] if town else [])]
                    features.append(
                        {
                            "type": "Feature",
                            "properties": dict([street, *here, *rest]),
                            "geometry": {"type": "LineString", "coordinates": [list(p) for p in piece]},
                        }
                    )
        lines = len(features)
        # How many blocks touch each point: one means nothing drawn goes on from there.
        touching = {}
        for block in self.blocks.values():
            for point in (block["points"][0], block["points"][-1]):
                touching[tuple(point)] = touching.get(tuple(point), 0) + 1
        for point in sorted(set(self.ends) | set(self.carried_on)):
            # A point where one line really ended and another carried on is a real end.
            end = self.ends.get(point) or self.carried_on[point]
            properties = {"end": end["at"]}
            if called := self.called.get((end["at"], towns.at(point))):
                properties["called"] = called
            for which in ("tracks", "services"):
                if end[which]:
                    properties[which] = sorted(end[which])
            properties |= {"last": touching.get(point, 0) <= 1} if point in self.ends else {"goes on": True}
            features.append(
                {"type": "Feature", "properties": properties, "geometry": {"type": "Point", "coordinates": list(point)}}
            )
        self.unlanded()
        return features, lines

    def text(self):
        """The file's text."""
        for name, service in sorted(self.services.items()):
            self.ride(name, service)
        self.track_ends()
        features, lines = self.features()
        head = {
            "type": "FeatureCollection",
            "about": ABOUT,
            "piers": [{"name": name, "ring": pier["ring"]} for name, pier in self.settings["piers"].items()],
            "ferries": [
                {"name": name, "lines": ferry["lines"], "points": ferry["points"]}
                for name, ferry in self.settings["ferries"].items()
            ],
        }
        text = json.dumps(head, ensure_ascii=False)[:-1] + ', "features": [\n'
        text += ",\n".join(json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in features) + "\n]}\n"
        return text, lines, len(features) - lines


def build():
    """The file's text, how many lines and ends it holds, and what could not be traced or placed."""
    settings = json.loads((HERE / "settings.json").read_text())
    streets = json.loads((HERE / "data" / "streets.json").read_text())
    streets = with_straightened(streets, settings["straightened"])
    network = Network(Streets(with_own_ground(streets, settings["own ground"])), settings)
    return (*network.text(), network.failed)


if __name__ == "__main__":
    text, lines, ends, failed = build()
    for message in failed:
        print("NOT TRACED:", message)
    if failed:
        raise SystemExit(1)
    if "--check" in sys.argv:
        if OUT.read_text() != text:
            raise SystemExit("data/network.geojson is not what the records make: run maps/network/build.py")
        print(f"data/network.geojson is what the records make: {lines} lines, {ends} ends")
    else:
        OUT.write_text(text)
        print(f"data/network.geojson: {lines} lines, {ends} ends")
