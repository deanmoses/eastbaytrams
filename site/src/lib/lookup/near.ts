// Street lookup's measuring: which old lines ran near a place, and how far off. docs/history-pages.md plans the
// feature, under "Street lookup". It reads the combined geometry file and nothing else, and runs in the browser.
import { bestBasis, isLine } from '../map/drawing.ts';
import type { Basis, Kind, Layer, Network, Point } from '../map/types.ts';

const M_PER_DEG = 111_320;
// A degree of longitude is this much shorter than one of latitude, for measuring in metres anywhere in the East Bay.
const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);

/** How far a visitor is taken to walk to a line, in metres: about ten minutes. */
export const WALK = 800;

/** An old line and how near it came to a place. */
export interface Near {
    /** The line's permanent id, such as `key-6` or `ot-telegraph`. */
    id: string;
    /** A route of the routes layer, or a line of the track layer. A street both layers claim gives one of each. */
    layer: Layer;
    kind: Kind;
    /** A route's number, such as `6`. A line of track has none. */
    route?: string;
    /** What a reader sees, such as `College` or `Key Route: Berkeley line`. */
    name: string;
    /** How far the place is from the nearest of the line's rails, in metres. */
    metres: number;
    /** The place on the line nearest to it. */
    at: Point;
    /** The street the line ran along there, by today's name. */
    street: string;
    /** The city that stretch lies in, where it lies in one. */
    town?: string;
    /** The best evidence that the line ran along that stretch. */
    basis?: Basis;
}

/** The place on a line nearest to a point, and how far off it is in metres. */
function nearest(point: Point, points: Point[]): { metres: number; at: Point } {
    const px = point[0] * M_SQUASH;
    const py = point[1];
    let best = Infinity;
    let at = point;
    for (const [index, to] of points.entries()) {
        // A line of one point is measured to that point.
        const from = points[Math.max(0, index - 1)] ?? to;
        const ax = from[0] * M_SQUASH;
        const ay = from[1];
        const dx = to[0] * M_SQUASH - ax;
        const dy = to[1] - ay;
        const along = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1e-18)));
        const off = Math.hypot(px - ax - along * dx, py - ay - along * dy);
        if (off < best) {
            best = off;
            at = [from[0] + along * (to[0] - from[0]), from[1] + along * (to[1] - from[1])];
        }
    }
    return { metres: best * M_PER_DEG, at };
}

/**
 * Every line of the network with how near it came to a place, nearest first. A route and a line of track are each
 * given once, by the stretch of street that comes nearest. The caller chooses how far is near: `within` does it.
 */
export function linesNear(network: Network, point: Point): Near[] {
    const found = new Map<string, Near>();
    for (const feature of network.features) {
        if (!isLine(feature)) continue;
        const { street, town, track_lines: trackLines = [], routes = [] } = feature.properties;
        const spot = nearest(point, feature.geometry.coordinates);
        const here: Omit<Near, 'metres' | 'at' | 'street' | 'town' | 'basis'>[] = [
            // The routes layer holds tram routes only.
            ...routes.map(({ id, route, name }) => ({
                id,
                layer: 'routes' as const,
                kind: 'tram' as const,
                route,
                name,
            })),
            ...trackLines.map(({ id, name, kind }) => ({ id, layer: 'track' as const, kind, name })),
        ];
        for (const line of here) {
            const key = `${line.layer} ${line.id}`;
            const before = found.get(key);
            if (before && before.metres <= spot.metres) continue;
            const basis = bestBasis(feature, line.kind);
            found.set(key, {
                ...line,
                ...spot,
                street,
                ...(town === undefined ? {} : { town }),
                ...(basis === undefined ? {} : { basis }),
            });
        }
    }
    return [...found.values()].toSorted((a, b) => a.metres - b.metres || a.id.localeCompare(b.id));
}

/**
 * The lines within a walk of a place, nearest first. Where none is that near the nearest alone is given, so a visitor
 * is always told of one: its `metres` says it is farther.
 */
export function within(lines: Near[], walk: number = WALK): Near[] {
    const near = lines.filter((line) => line.metres <= walk);
    return near.length > 0 ? near : lines.slice(0, 1);
}

// A tram line of the track layer is the same rails as a route where both come this near the same distance off, in
// metres, on one street.
const SAME_RAILS = 30;

/**
 * The lines to tell a visitor of, from those found: a tram line of the track layer is left out where a numbered route
 * ran on the same rails, since the two are one line under two names. Train lines are no route's, and stay.
 */
export function told(lines: Near[]): Near[] {
    const routes = lines.filter((line) => line.layer === 'routes');
    return lines.filter(
        (line) =>
            line.layer === 'routes' ||
            line.kind !== 'tram' ||
            routes.every((route) => route.street !== line.street || Math.abs(route.metres - line.metres) > SAME_RAILS),
    );
}
