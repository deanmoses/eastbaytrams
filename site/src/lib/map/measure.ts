// Measures the stretches of street the map file holds, on the ground: how long one is, how far apart two are, the
// part of the world a page's map of some of them shows, and where that map's street names go.
import { spelledOut } from '../words.ts';
import type { Frame, Label, Stretch, Point } from './types.ts';

// The map of a service shows this much more than the service itself, and never less than this many metres from its
// middle to an edge, so that one of two blocks still sits in a piece of the network.
const MARGIN = 1.35;
const LEAST = 900;
// The narrowest and widest shapes of that map, as width over height.
const SHAPES: [narrowest: number, widest: number] = [0.8, 1.5];
// The sizes of street names on that map, in px of the drawing: the page's own streets, and the others.
const LETTERING = 20;
const LETTERING_OTHERS = 15;
// Another street is named when a stretch of it this long, in metres, lies on the map. At most this many are named,
// longest first.
const NAMED_FROM = 300;
const NAMES_AT_MOST = 14;
// The map is drawn this many px wide, which sets how much ground a name covers: the map component's own default.
const DRAWN_WIDE = 1200;
// A letter is about this share of its size wide, and names keep this share of the larger one's size clear of each
// other. One of the page's own streets may come closer to another name than a street that is only named.
const LETTER_WIDE = 0.62;
const OWN_CLEAR = 1;
const OTHERS_CLEAR = 2.2;
// A name is set no nearer the map's edge than this share of its width and height.
const EDGE = 0.06;
const METRES_PER_DEGREE = 111_320;
// How much shorter a degree of longitude is than one of latitude, at the middle of the East Bay. One value for the
// whole network keeps a straight street straight, and is out by under 1% from Richmond to Hayward.
const SQUASH = Math.cos((37.8 * Math.PI) / 180);
/**
 * A street's name for the map's lettering: spelled out but for its last word, which stays `Ave`, `St` or `Blvd`, and
 * with `MLK` for Martin Luther King.
 */
function lettered(street: string): string {
    const short = street.split(' ').at(-1);
    const words = spelledOut(street).split(' ');
    const name = words.length > 1 && short !== undefined ? [...words.slice(0, -1), short].join(' ') : words.join(' ');
    return name.replace('Martin Luther King', 'MLK');
}
/** A place in metres east and north of the equator and the prime meridian, true enough across the East Bay. */
export function flat([longitude, latitude]: Point): [x: number, y: number] {
    return [longitude * SQUASH * METRES_PER_DEGREE, latitude * METRES_PER_DEGREE];
}

export type Flat = ReturnType<typeof flat>;
type Segment = [from: Flat, to: Flat];

export const span = (a: Flat, b: Flat): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** How far a place is from a straight piece of line. */
function fromSegment(point: Flat, [from, to]: Segment): number {
    const along = [to[0] - from[0], to[1] - from[1]] as const;
    const squared = along[0] ** 2 + along[1] ** 2;
    if (squared === 0) return span(point, from);
    const share = ((point[0] - from[0]) * along[0] + (point[1] - from[1]) * along[1]) / squared;
    const held = Math.min(1, Math.max(0, share));
    return span(point, [from[0] + along[0] * held, from[1] + along[1] * held]);
}

/** Which side of a straight piece of line a place is on: positive, negative, or 0 on it. */
function side([from, to]: Segment, point: Flat): number {
    return Math.sign((to[0] - from[0]) * (point[1] - from[1]) - (to[1] - from[1]) * (point[0] - from[0]));
}

/** How far apart two straight pieces of line are: nothing where they cross. */
export function between(a: Segment, b: Segment): number {
    const crosses = side(a, b[0]) !== side(a, b[1]) && side(b, a[0]) !== side(b, a[1]);
    if (crosses) return 0;
    return Math.min(fromSegment(a[0], b), fromSegment(a[1], b), fromSegment(b[0], a), fromSegment(b[1], a));
}

/** A stretch of street as straight pieces. */
export function segments(stretch: Stretch): Segment[] {
    const points = stretch.geometry.coordinates.map((point) => flat(point));
    return points.flatMap((point, index): Segment[] => {
        const next = points[index + 1];
        return next === undefined ? [] : [[point, next]];
    });
}

export const lengthOf = (stretch: Stretch): number =>
    segments(stretch).reduce((sum, [from, to]) => sum + span(from, to), 0);

/** The place halfway along a stretch of street. */
function middleOf(stretch: Stretch): Point | undefined {
    const points = stretch.geometry.coordinates;
    let left = lengthOf(stretch) / 2;
    for (const [index, point] of points.entries()) {
        const next = points[index + 1];
        if (next === undefined) break;
        const piece = span(flat(point), flat(next));
        if (piece >= left && piece > 0) {
            const share = left / piece;
            return [point[0] + (next[0] - point[0]) * share, point[1] + (next[1] - point[1]) * share];
        }
        left -= piece;
    }
    return points[0];
}
/** The part of the world a map of these stretches shows: the stretches, a margin, and a shape that suits a page. */
export function frameOf(stretches: Stretch[]): Frame | undefined {
    const points = stretches.flatMap((stretch) => stretch.geometry.coordinates);
    if (points.length === 0) return undefined;
    const west = Math.min(...points.map((point) => point[0]));
    const east = Math.max(...points.map((point) => point[0]));
    const south = Math.min(...points.map((point) => point[1]));
    const north = Math.max(...points.map((point) => point[1]));
    const middle: Point = [(west + east) / 2, (south + north) / 2];

    let across = Math.max(((east - west) / 2) * SQUASH * METRES_PER_DEGREE * MARGIN, LEAST);
    let up = Math.max(((north - south) / 2) * METRES_PER_DEGREE * MARGIN, LEAST);
    const shape = Math.min(SHAPES[1], Math.max(SHAPES[0], across / up));
    if (across / up < shape) across = up * shape;
    else up = across / shape;

    const lon = across / (SQUASH * METRES_PER_DEGREE);
    const lat = up / METRES_PER_DEGREE;
    const round = (value: number): number => Math.round(value * 1e5) / 1e5;
    return [round(middle[0] - lon), round(middle[1] - lat), round(middle[0] + lon), round(middle[1] + lat)];
}

/** The longest stretch of each street among these, with the place halfway along it, where that is on the map. */
function namingSpots(
    stretches: Stretch[],
    [west, south, east, north]: Frame,
): { stretch: Stretch; at: Point; metres: number }[] {
    const lon = (east - west) * EDGE;
    const lat = (north - south) * EDGE;
    const longest = new Map<string, { stretch: Stretch; at: Point; metres: number }>();
    for (const stretch of stretches) {
        const at = middleOf(stretch);
        if (at === undefined) continue;
        if (at[0] < west + lon || at[0] > east - lon || at[1] < south + lat || at[1] > north - lat) continue;
        const metres = lengthOf(stretch);
        const held = longest.get(stretch.properties.street);
        if (held === undefined || metres > held.metres) longest.set(stretch.properties.street, { stretch, at, metres });
    }
    return [...longest.values()];
}

/**
 * The map's street names: each of the page's own streets, set large along the longest stretch of it among `own`, then
 * the longer of the other streets that carried rails, set smaller where they do not crowd a name already there.
 */
export function labelsOf(own: Stretch[], all: Stretch[], frame: Frame): Label[] {
    // A street that is not the page's own gives way to a town's name: the map component leaves it out where they meet.
    const lettering = (stretch: Stretch, at: Point, size: number): Label => ({
        text: lettered(stretch.properties.street),
        size,
        style: 'Bold',
        at,
        beside: stretch.properties.street,
        halo: true,
        ...(size === LETTERING ? {} : { yields: true }),
    });
    // The ground a name covers, as a straight piece along its street, in metres.
    const metresPerPx = ((frame[2] - frame[0]) * SQUASH * METRES_PER_DEGREE) / DRAWN_WIDE;
    const covers = (stretch: Stretch, at: Point, size: number): Segment => {
        const points = stretch.geometry.coordinates;
        const [fromX, fromY] = flat(points[0] ?? at);
        const [toX, toY] = flat(points.at(-1) ?? at);
        const length = Math.hypot(toX - fromX, toY - fromY) || 1;
        const half = (lettered(stretch.properties.street).length * size * LETTER_WIDE * metresPerPx) / 2;
        const [x, y] = flat(at);
        const along = [((toX - fromX) / length) * half, ((toY - fromY) / length) * half] as const;
        return [
            [x - along[0], y - along[1]],
            [x + along[0], y + along[1]],
        ];
    };
    const ridden = new Set(own.map((stretch) => stretch.properties.street));
    const set: { covered: Segment; label: Label }[] = [];
    /** Sets a name unless it would come too near one already set. */
    const place = (stretch: Stretch, at: Point, size: number, clear: number): boolean => {
        const covered = covers(stretch, at, size);
        if (set.some((placed) => between(placed.covered, covered) < size * clear * metresPerPx)) return false;
        set.push({ covered, label: lettering(stretch, at, size) });
        return true;
    };
    // The page's longer streets first, so that a short one gives way where two would run into each other.
    for (const { stretch, at } of namingSpots(own, frame).toSorted((a, b) => b.metres - a.metres)) {
        place(stretch, at, LETTERING, OWN_CLEAR);
    }
    const others = namingSpots(
        all.filter((stretch) => !ridden.has(stretch.properties.street)),
        frame,
    )
        .filter((spot) => spot.metres >= NAMED_FROM)
        .toSorted((a, b) => b.metres - a.metres);
    let named = 0;
    for (const { stretch, at } of others) {
        if (named === NAMES_AT_MOST) break;
        if (place(stretch, at, LETTERING_OTHERS, OTHERS_CLEAR)) named += 1;
    }
    return set.map((placed) => placed.label);
}
