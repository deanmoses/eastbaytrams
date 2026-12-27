// The arithmetic of the network map: turning a geometry file from maps/network/data/ into what NetworkMap.svelte
// draws. It has no part in tracing streets, which maps/network/build.py does. Nothing here touches the page, so it
// runs the same at build time and in the browser.

import type { End, Frame, Geometry, Kind, Line, Lit, Pixel, Point, Water } from './types.ts';

const M_PER_DEG = 111_320;
// A degree of longitude is this much shorter than one of latitude, for measuring in metres anywhere in the East Bay.
const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);
// The end of a line gets a dot only if no other line comes this close, in metres.
const CLEAR = 45;
// Water with one of these in its name is left out: the reservoirs and lakes in the hills. "Lk Merritt" stays.
const INLAND = ['Reservoir', 'Chabot', 'Don Castro', 'Crk'];
// The kinds of line, in the order they are laid down: trains under trams, the Southern Pacific under the Key Route.
export const KINDS: Kind[] = ['sp', 'key', 'tram'];

/** The part of the world a map shows, and where each place in it falls on the drawing. */
export interface View {
    width: number;
    height: number;
    xy: (point: Point) => Pixel;
}

/** A whole run of a route or line: its streets joined end to end. */
export interface Run {
    route: string;
    name: string;
    kind: Kind;
    points: Point[];
}

/** An end of a run that gets a dot. */
export interface Dot {
    route: string;
    kind: Kind;
    at: Point;
}

/** The view of a frame on a drawing `width` px wide. */
export function projection([west, south, east, north]: Frame, width: number): View {
    const squash = Math.cos((((south + north) / 2) * Math.PI) / 180);
    const scale = width / ((east - west) * squash); // px per degree of latitude
    return {
        width,
        height: Math.round((north - south) * scale),
        xy: ([lon, lat]) => [(lon - west) * squash * scale, (north - lat) * scale],
    };
}

const fixed = (value: number): string => String(Math.round(value * 10) / 10);

/** Whether a feature of a geometry file is a street of a run, and not an end of one. */
export const isLine = (feature: Line | End): feature is Line => feature.geometry.type === 'LineString';

/** Whether two points are the same place. A point that is missing is no place. */
function same(a: Point | undefined, b: Point | undefined): boolean {
    if (!a || !b) return false;
    return a[0] === b[0] && a[1] === b[1];
}

/** Each stretch of a line: a point and the one after it. */
export function* stretches(points: Point[]): Generator<[from: Point, to: Point]> {
    let from: Point | undefined;
    for (const to of points) {
        if (from) yield [from, to];
        from = to;
    }
}

/** SVG path data for a line. */
export function pathData(points: Point[], xy: View['xy']): string {
    const out = [];
    let last = '';
    for (const point of points) {
        const [x, y] = xy(point);
        const text = `${fixed(x)} ${fixed(y)}`;
        // Points that land on the same tenth of a pixel add nothing.
        if (text !== last) out.push(text);
        last = text;
    }
    return `M${out.join('L')}`;
}

/**
 * The lines of a geometry file, joined back into whole runs.
 *
 * The file holds one line for each street of a run, in the order the run rides them, and then a point for each of
 * the run's real ends. A line that starts where the one before it ended, on the same route, is the same run.
 */
export function runs(geometry: Geometry): Run[] {
    const out: Run[] = [];
    let open: Run | undefined;
    for (const feature of geometry.features) {
        if (!isLine(feature)) {
            open = undefined;
            continue;
        }
        const { route, name, kind } = feature.properties;
        const points = feature.geometry.coordinates;
        if (open?.route === route && open.kind === kind && same(open.points.at(-1), points[0])) {
            open.points.push(...points.slice(1));
        } else {
            open = { route, name, kind, points: [...points] };
            out.push(open);
        }
    }
    return out;
}

/** How far a point is from a line, in metres. */
function offLine(point: Point, points: Point[]): number {
    const px = point[0] * M_SQUASH;
    const py = point[1];
    let best = Infinity;
    for (const [from, to] of stretches(points)) {
        const ax = from[0] * M_SQUASH;
        const ay = from[1];
        const dx = to[0] * M_SQUASH - ax;
        const dy = to[1] - ay;
        const along = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1e-18)));
        best = Math.min(best, Math.hypot(px - ax - along * dx, py - ay - along * dy));
    }
    return best * M_PER_DEG;
}

/**
 * The ends of lines that get a dot: each point of the geometry file, unless another line passes through the spot.
 * A point's own run is the one of its route that starts or ends exactly there.
 */
export function ends(geometry: Geometry, lines: Run[]): Dot[] {
    const out: Dot[] = [];
    for (const feature of geometry.features) {
        if (isLine(feature)) continue;
        const at = feature.geometry.coordinates;
        const { route, kind } = feature.properties;
        const own = lines.find(
            (line) => line.route === route && (same(line.points[0], at) || same(line.points.at(-1), at)),
        );
        if (lines.every((line) => line === own || offLine(at, line.points) > CLEAR)) out.push({ route, kind, at });
    }
    return out;
}

/** Whether a line is lit. With nothing asked for, every line is. */
export function isLit(line: { route: string; kind: Kind }, { routes, kinds }: Lit = {}): boolean {
    return (!routes || routes.includes(line.route)) && (!kinds || kinds.includes(line.kind));
}

/** The water inside the frame, as one piece of SVG path data. */
export function waterPath(water: Water[], view: View): string {
    let d = '';
    for (const body of water) {
        if (INLAND.some((word) => body.name.includes(word))) continue;
        const box = body.rings.flat().map((point) => view.xy(point));
        const xs = box.map(([x]) => x);
        if (Math.max(...xs) < 0 || Math.min(...xs) > view.width) continue;
        const ys = box.map(([, y]) => y);
        if (Math.max(...ys) < 0 || Math.min(...ys) > view.height) continue;
        for (const ring of body.rings) d += `${pathData(ring, view.xy)}Z`;
    }
    return d;
}

/**
 * The slope of a street where it passes nearest a point, in degrees clockwise, kept between -90 and 90 so that
 * text set along it reads upright. The street is found among the lines of the geometry file, by today's name.
 */
export function slopeBeside(street: string, point: Point, geometry: Geometry, view: View): number {
    let nearest = Infinity;
    let angle = 0;
    for (const feature of geometry.features) {
        if (!isLine(feature) || feature.properties.street !== street) continue;
        for (const [from, to] of stretches(feature.geometry.coordinates)) {
            const d = offLine(point, [from, to]);
            if (d < nearest) {
                const [ax, ay] = view.xy(from);
                const [bx, by] = view.xy(to);
                nearest = d;
                angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
            }
        }
    }
    if (angle > 90) angle -= 180;
    if (angle <= -90) angle += 180;
    return angle;
}
