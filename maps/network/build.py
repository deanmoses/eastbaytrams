"""Trace the old tram network along the streets and write it as geometry.

    python build.py

Reads network.json (the lines, as lists of street names), sources.json and
data/streets.json and data/towns.json (the base data that fetch.py extracts).
Writes the GeoJSON files in data/, and prints any run it could not trace.
Standard library only. The website's map component draws the files.
"""

import heapq
import itertools
import json
import math
import re
from pathlib import Path

HERE = Path(__file__).parent
# Two streets with no junction in common still count as meeting if they come this close, in metres.
NEAR = 170
# Two pieces of one street are joined across a gap up to this long, in metres.
GAP = 420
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

M_PER_DEG = 111_320
# A degree of longitude is this much shorter than one of latitude, for measuring in metres anywhere in the East Bay.
M_SQUASH = math.cos(math.radians(37.8))
# How a street in a run is known: read off a source, inferred from a source that shows a line there
# without naming the street, or guessed to join two known stretches.
BASES = ("read", "inferred", "guessed")
# What a date of opening or closing may say beside the date: how sure it is, and what kind of cars began.
WHENS = ("by", "after", "about")
POWERS = ("horse", "cable", "steam", "electric")
DATES = ("opened", "closed")
GEOMETRY_ABOUT = (
    "Built by maps/network/build.py from the routes file of the same name: do not edit. "
    "Each line is one street a route or line ran along, as longitude and latitude, with today's street name, "
    "the kind of line (tram, key for a Key Route train, sp for a Southern Pacific train) and the evidence "
    "that it ran there: read from a source, inferred from one, or guessed. `opened` and `closed` are the dates "
    "known for the whole route or line, part by part. A point marks where a line ended. "
    "The street geometry is from the US Census Bureau's TIGER/Line files."
)
COMBINED_ABOUT = (
    "Built by maps/network/build.py from network.json: do not edit. The whole old network, with each stretch of "
    "street drawn once. A line's `kinds` say what ran there (tram, key for a Key Route train, sp for a Southern "
    "Pacific train). Its `evidence` lists every claim that something ran there: the kind, whether the street was "
    "read from a source, inferred from one or guessed, the source, and the date of the network that source shows. "
    "Its `layers` say which layers of network.json claim it, "
    "and its `track_lines` are the lines of the track layer on it, "
    "each with its permanent `id`, its name and its kind; `track` repeats the names alone and will go. "
    "Its `routes` are the numbered routes that used it on the date given. "
    "A track line or a route there has `opened` and `closed` where a date is known for the whole of that street: "
    "each is a list, since horse, cable and electric cars began on different days, `from` on an opening names "
    "the kind of car it took over from, and `when` says if a date is `by`, `after` or `about`. "
    "Most dates are for a part of a street and are only in network.json. "
    "Its `town` is the city whose limits of today it lies in, from the Census Bureau's places, and a line is cut "
    "where it crosses them; a line outside every city of data/towns.json has none. "
    "`names`, at the top, gives what each street was called then, by today's name. "
    "A point is where a line of track or a route really ended: `end` is the cross street or place, "
    "`track` and `routes` say what ended there, and `last` is true where nothing drawn goes on from the point. "
    "The street geometry is from the US Census Bureau's TIGER/Line files."
)
# The layers of network.json, each a list of lines.
LAYERS = ["track", "routes"]
# A line is tried against the city limits every this many metres.
TOWN_STEP = 10
# A piece of a line shorter than this many metres, with more of the line on both sides of it, is counted with the
# piece before it. A street that runs along a city limit would otherwise be cut wherever the two drawings of it cross.
SLIVER = 100


def cited_as(source, sources):
    """What a claim says of its source: the id, and the date of the network it shows if it is a map or a list."""
    if not source:
        return {}
    shows = sources[source].get("shows")
    return {"source": source, **({"shows": shows} if shows else {})}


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
        for d, a, b in closest.values():
            # A gap counts as a little longer than it is, so that a run which could as well go by a street
            # that is drawn there takes the street.
            links[a].append((b, d * 1.1, [list(self.where[a]), list(self.where[b])]))
            links[b].append((a, d * 1.1, [list(self.where[b]), list(self.where[a])]))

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
    or a place from network.json.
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


def geometry(network, layer, streets):
    """Trace every run of one layer of network.json, and write the result beside the Census data as GeoJSON.

    Returns the layer with a "traced" list added to each line, one list of stretches per run that could
    be traced, and the list of what went wrong.
    """
    routes = network[layer]
    sources = json.loads((HERE / "sources.json").read_text())["sources"]
    places = {name: tuple(point) for name, point in network["places"].items()}
    failed = unsupported(routes)
    features, cited = [], set()
    for route in routes["lines"]:
        name = route.get("no") or route["name"]
        about = {"id": route["id"], "route": name, "name": route["name"], "kind": route.get("kind", "tram")}
        for which in DATES:
            if which in route:
                about[which] = route[which]
                cited.update(part["source"] for part in route[which])
        route["traced"] = []
        for run in route["runs"]:
            try:
                legs = trace(run["streets"], streets, places)
            except ValueError as error:
                failed.append(f"{name}: {error}")
                continue
            route["traced"].append((run, legs))
            for street, points, _ in legs:
                if len(points) < 2:
                    continue
                evidence = [
                    {k: e[k] for k in ("basis", "source") if k in e} for e in run["evidence"] if street in e["streets"]
                ]
                cited.update(e["source"] for e in evidence if "source" in e)
                features.append(
                    {
                        "type": "Feature",
                        "properties": {**about, "street": street, "evidence": evidence},
                        "geometry": {"type": "LineString", "coordinates": [list(p) for p in points]},
                    }
                )
            # A point at each end of the run where the line really ended.
            line = joined(legs)
            for point, at in ((line[0], run["streets"][0]), (line[-1], run["streets"][-1])):
                if at not in route.get("goes on at", []):
                    features.append(
                        {
                            "type": "Feature",
                            "properties": {**about, "end": at},
                            "geometry": {"type": "Point", "coordinates": list(point)},
                        }
                    )
    head = {
        "type": "FeatureCollection",
        "about": GEOMETRY_ABOUT,
        "date": routes["date"],
        "sources": {key: sources[key] for key in sorted(cited) if key in sources},
    }
    text = json.dumps(head, ensure_ascii=False)[:-1] + ', "features": [\n'
    text += ",\n".join(json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in features) + "\n]}\n"
    (HERE / "data" / routes["geometry"]).write_text(text)
    return routes, failed


class Towns:
    """Today's city limits, from data/towns.json, and which city a point lies in."""

    def __init__(self, towns):
        self.towns = []
        for town in towns:
            xs = [x for ring in town["rings"] for x, _ in ring]
            ys = [y for ring in town["rings"] for _, y in ring]
            self.towns.append((town["name"], (min(xs), min(ys), max(xs), max(ys)), town["rings"]))

    def at(self, point):
        """The city a point lies in, or None. A point is inside when a ray from it crosses the rings an odd number
        of times, so a hole in a city, as Piedmont is in Oakland, is outside it."""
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
        """Cut a line where it crosses a city limit. Return a list of (town, points), in the line's order."""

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


def combined(network, traced):
    """Join the layers street by street, and write the result as data/network.geojson.

    Each stretch of street between two junctions gathers every claim made about it: which kinds of line
    ran there, on what evidence, and which numbered routes used it. Neighboring stretches with the same
    claims are then joined into one line.
    """
    sources = json.loads((HERE / "sources.json").read_text())["sources"]
    towns = Towns(json.loads((HERE / "data" / "towns.json").read_text()))
    stretches, ends, carried_on = {}, {}, {}
    dated = {}  # (line id, street) -> its dates of opening and closing that hold for the whole street
    for layer in LAYERS:
        for line in traced[layer][0]["lines"]:
            kind = line.get("kind", "tram")
            for which in DATES:
                for part in line.get(which, []):
                    for street in part.get("streets", []):
                        entry = {key: value for key, value in part.items() if key not in ("streets", "note", "url")}
                        dated.setdefault((line["id"], street), {}).setdefault(which, []).append(entry)
            for run, legs in line["traced"]:
                # The ends of the run where the line really ended, as in the layer's own file.
                whole = joined(legs)
                for point, at in ((whole[0], run["streets"][0]), (whole[-1], run["streets"][-1])):
                    # An end the line carried on from is kept apart: it is no end of the rails, and gets no dot.
                    found_ends = carried_on if at in line.get("goes on at", []) else ends
                    end = found_ends.setdefault(point, {"at": at, "kinds": set(), "track": set(), "routes": set()})
                    end["kinds"].add(kind)
                    if layer == "routes":
                        end["routes"].add((line["id"], line["no"], line["name"]))
                    else:
                        end["track"].add((line["id"], line["name"], kind))
                for street, _, hops in legs:
                    evidence = {(kind, e["basis"], e.get("source")) for e in run["evidence"] if street in e["streets"]}
                    for a, b, points in hops:
                        if a == b:
                            continue
                        key = (street, min(a, b), max(a, b))
                        found = stretches.setdefault(
                            key,
                            {
                                "points": points if a < b else points[::-1],
                                "kinds": set(),
                                "evidence": set(),
                                "routes": set(),
                                "track": set(),
                                "layers": set(),
                            },
                        )
                        found["kinds"].add(kind)
                        found["layers"].add(layer)
                        found["evidence"] |= evidence
                        if layer == "routes":
                            found["routes"].add((line["id"], line["no"], line["name"]))
                        else:
                            found["track"].add((line["id"], line["name"], kind))
    # Group the stretches that carry the same claims, then walk each group into lines.
    groups = {}
    for key in sorted(stretches):
        found = stretches[key]
        claims = (
            key[0],
            tuple(sorted(found["kinds"])),
            tuple(sorted(found["evidence"], key=str)),
            tuple(sorted(found["routes"])),
            tuple(sorted(found["track"])),
            tuple(layer for layer in LAYERS if layer in found["layers"]),
        )
        groups.setdefault(claims, []).append(key)
    features, cited = [], set()

    def dates(line, street):
        found = dated.get((line, street), {})
        cited.update(part["source"] for parts in found.values() for part in parts)
        return found

    for (street, kinds, evidence, routes, track, layers), keys in groups.items():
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
                leg = stretches[key]["points"] if node == key[1] else stretches[key]["points"][::-1]
                points += leg if not points else leg[1:]
                node = key[2] if node == key[1] else key[1]
                onward = [k for k in at[node] if k not in used]
                key = onward[0] if len(at[node]) == 2 and onward else None
            cited.update(source for _, _, source in evidence if source)
            properties = {
                "street": street,
                "kinds": list(kinds),
                "layers": list(layers),
                "evidence": [{"kind": k, "basis": b, **cited_as(s, sources)} for k, b, s in evidence],
            }
            if track:
                properties["track"] = [name for _, name, _ in track]
                properties["track_lines"] = [
                    {"id": i, "name": name, "kind": k, **dates(i, street)} for i, name, k in track
                ]
            if routes:
                properties["routes"] = [
                    {"id": i, "route": no, "name": name, "date": network["routes"]["date"], **dates(i, street)}
                    for i, no, name in routes
                ]
            for town, piece in towns.cut(points):
                features.append(
                    {
                        "type": "Feature",
                        "properties": {**properties, **({"town": town} if town else {})},
                        "geometry": {"type": "LineString", "coordinates": [list(p) for p in piece]},
                    }
                )
    lines = len(features)
    # How many stretches touch each point: one means nothing drawn goes on from there.
    touching = {}
    for found in stretches.values():
        for point in (found["points"][0], found["points"][-1]):
            touching[point] = touching.get(point, 0) + 1
    for point in sorted(set(ends) | set(carried_on)):
        # A point where one line really ended and another carried on is a real end.
        end = ends.get(point) or carried_on[point]
        if point in ends:
            properties = {"end": end["at"], "kinds": sorted(end["kinds"]), "last": touching.get(point, 0) <= 1}
        else:
            properties = {"end": end["at"], "kinds": sorted(end["kinds"]), "goes_on": True}
        if end["track"]:
            properties["track"] = [name for _, name, _ in sorted(end["track"])]
            properties["track_lines"] = [{"id": i, "name": name, "kind": k} for i, name, k in sorted(end["track"])]
        if end["routes"]:
            properties["routes"] = [
                {"id": i, "route": no, "name": name, "date": network["routes"]["date"]}
                for i, no, name in sorted(end["routes"])
            ]
        features.append(
            {"type": "Feature", "properties": properties, "geometry": {"type": "Point", "coordinates": list(point)}}
        )
    drawn = {feature["properties"]["street"] for feature in features[:lines]}
    stray = sorted(set(network["names"]["streets"]) - drawn)
    if stray:
        raise SystemExit(f"names: no line is drawn on {', '.join(stray)}")
    head = {
        "type": "FeatureCollection",
        "about": COMBINED_ABOUT,
        "layers": {layer: {"date": network[layer]["date"], "about": network[layer]["about"]} for layer in LAYERS},
        "sources": {key: sources[key] for key in sorted(cited)},
        "names": {street: names for street, names in network["names"]["streets"].items() if street in drawn},
    }
    text = json.dumps(head, ensure_ascii=False)[:-1] + ', "features": [\n'
    text += ",\n".join(json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in features) + "\n]}\n"
    (HERE / "data" / "network.geojson").write_text(text)
    return lines, len(features) - lines


def unsupported(routes):
    """What is wrong with the evidence in a routes file, as a list of messages.

    Every street a run rides needs evidence: a source from sources.json that it was read or inferred from, or the plain
    admission that it was guessed.
    """
    sources = json.loads((HERE / "sources.json").read_text())["sources"]
    wrong = []
    for route in routes["lines"]:
        name = route.get("no") or route["name"]
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)+", route.get("id", "")):
            wrong.append(f"{name}: needs an id of lowercase words joined by hyphens")
        if not route.get("company"):
            wrong.append(f"{name}: needs a `company`")
        if re.search(
            r"docs/|\.md|\.json|`|\b(ot|key|sp|ess)-[a-z0-9]|\b\d{1,2} [A-Z][a-z]+ \d{4}", route.get("caveat", "")
        ):
            wrong.append(f"{name}: `caveat` is for a visitor: no file, id or code, and dates month first")
        ridden = {street for run in route["runs"] for street in run["streets"][1:-1]}
        for part in [part for which in DATES for part in route.get(which, [])]:
            if part["source"] not in sources:
                wrong.append(f"{name}: no source {part['source']!r} in sources.json")
            if not re.fullmatch(r"\d{4}(-\d\d(-\d\d)?)?", part.get("date", "")):
                wrong.append(f"{name}: {part['part']}: a date is a year, a year and month, or a day")
            if part.get("when", WHENS[0]) not in WHENS or part.get("as", POWERS[0]) not in POWERS:
                wrong.append(f"{name}: {part['part']}: `when` is one of {WHENS} and `as` one of {POWERS}")
            if "from" in part and not any(
                earlier.get("as") == part["from"] != part.get("as") and earlier["date"][:4] <= part["date"][:4]
                for earlier in route.get("opened", [])
            ):
                wrong.append(f"{name}: {part['part']}: `from` needs an earlier opening of this line as {part['from']}")
            if set(part.get("streets", [])) - ridden:
                wrong.append(f"{name}: {part['part']}: its streets are not all streets the line rides")
        for run in route["runs"]:
            covered = set()
            for entry in run["evidence"]:
                if entry["basis"] not in BASES:
                    wrong.append(f"{name}: basis {entry['basis']!r} is not one of {', '.join(BASES)}")
                if (entry["basis"] == "guessed") == ("source" in entry):
                    wrong.append(f"{name}: a guess has no source, and anything else needs one")
                if entry.get("source", next(iter(sources))) not in sources:
                    wrong.append(f"{name}: no source {entry['source']!r} in sources.json")
                stray = set(entry["streets"]) - set(run["streets"][1:-1])
                if stray:
                    wrong.append(f"{name}: evidence for {', '.join(sorted(stray))}, which the run does not ride")
                covered.update(entry["streets"])
            bare = [street for street in run["streets"][1:-1] if street not in covered]
            if bare:
                wrong.append(f"{name}: no evidence for {', '.join(bare)}")
    return wrong


if __name__ == "__main__":
    streets = Streets(json.loads((HERE / "data" / "streets.json").read_text()))
    network = json.loads((HERE / "network.json").read_text())
    ids = [line.get("id") for layer in LAYERS for line in network[layer]["lines"]]
    twice = sorted({i for i in ids if i and ids.count(i) > 1})
    if twice:
        raise SystemExit("two lines share an id: " + ", ".join(twice))
    traced = {layer: geometry(network, layer, streets) for layer in LAYERS}
    print("data/network.geojson: {} lines, {} ends".format(*combined(network, traced)))
    failed = [message for layer in LAYERS for message in traced[layer][1]]
    for message in failed:
        print("NOT TRACED:", message)
    if failed:
        raise SystemExit(1)
