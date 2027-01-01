// Measures the stretches of street the map file holds, on the ground: how long one is, how far apart two are, the
// part of the world a page's map of some of them shows.
import type { Frame, Stretch, Point } from './types.ts';

// The map of a service shows this much more than the service itself, and never less than this many metres from its
// middle to an edge, so that one of two blocks still sits in a piece of the network.
const MARGIN = 1.35;
const LEAST = 900;
// The narrowest and widest shapes of that map, as width over height.
const SHAPES: [narrowest: number, widest: number] = [0.8, 1.5];
const METRES_PER_DEGREE = 111_320;
// How much shorter a degree of longitude is than one of latitude, at the middle of the East Bay. One value for the
// whole network keeps a straight street straight, and is out by under 1% from Richmond to Hayward.
const SQUASH = Math.cos((37.8 * Math.PI) / 180);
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

/** The part of the world a map shows round a point: `reach` is how far it goes to each side and above and below, in metres. */
export function frameAround([longitude, latitude]: Point, reach: { across: number; up: number }): Frame {
    const lon = reach.across / (METRES_PER_DEGREE * Math.cos((latitude * Math.PI) / 180));
    const lat = reach.up / METRES_PER_DEGREE;
    const round = (value: number): number => Math.round(value * 1e5) / 1e5;
    return [round(longitude - lon), round(latitude - lat), round(longitude + lon), round(latitude + lat)];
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
