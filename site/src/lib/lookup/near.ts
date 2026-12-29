// Street lookup's measuring: which historic services ran near a place, and how far off. docs/history-pages.md plans the
// feature, under "Street lookup". It reads the historic network and what each service is called, and runs in the browser.
import { bestBasis, isStretch } from '../map/drawing.ts';
import type { Basis, Kind, Network, Point } from '../map/types.ts';
import type { Called } from '../rail/records.ts';

const M_PER_DEG = 111_320;
// A degree of longitude is this much shorter than one of latitude, for measuring in metres anywhere in the East Bay.
const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);

/** How far a visitor is taken to walk to a service, in metres: about ten minutes. */
export const WALK = 800;

/** A historic service and how near it came to a place. */
export interface Near {
    /** The service's permanent id, such as `key-6` or `key-berkeley`. */
    id: string;
    kind: Kind;
    /**
     * Whether it rode that stretch by a routing with a day, as a numbered route of the 1932 list did. One known only
     * from its rails did not.
     */
    routed: boolean;
    /** Its number, such as `6`, where it had one. */
    number?: string;
    /** What a reader sees, such as `College` or `Berkeley line`. */
    name: string;
    /** How far the place is from the nearest of the service's rails, in metres. */
    metres: number;
    /** The place on the service nearest to it. */
    at: Point;
    /** The street the service ran along there, by today's name. */
    street: string;
    /** The town that stretch lies in, where it lies in one. */
    town?: string;
    /** The best evidence that the service ran along that stretch. */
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
 * Every service of the network with how near it came to a place, nearest first. Each is given once, by the stretch
 * of street that comes nearest. `called` is what to call each, by id. The caller chooses how far is near: `within`
 * does it.
 */
export function servicesNear(network: Network, point: Point, called: Record<string, Called>): Near[] {
    const found = new Map<string, Near>();
    for (const feature of network.features) {
        if (!isStretch(feature)) continue;
        const { street, town, services } = feature.properties;
        const spot = nearest(point, feature.geometry.coordinates);
        for (const { id, kind } of services) {
            const before = found.get(id);
            if (before && before.metres <= spot.metres) continue;
            const basis = bestBasis(feature, kind);
            const name = called[id];
            found.set(id, {
                id,
                kind,
                // A service is on a stretch once for each day it is known to have ridden there.
                routed: services.some((service) => service.id === id && service.when !== undefined),
                ...(name?.number === undefined ? {} : { number: name.number }),
                name: name?.name ?? id,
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
 * The services within a walk of a place, nearest first. Where none is that near the nearest alone is given, so a visitor
 * is always told of one: its `metres` says it is farther.
 */
export function within(services: Near[], walk: number = WALK): Near[] {
    const near = services.filter((service) => service.metres <= walk);
    return near.length > 0 ? near : services.slice(0, 1);
}

// A tram service known only from its rails is on the same rails as a routed one where both come this near the same
// distance off, in metres, on one street.
const SAME_RAILS = 30;

/**
 * The services to tell a visitor of, from those found: a tram service that is not routed is left out where a routed one
 * ran on the same rails, since that one's page tells of them. A train's rails are its own, so it stays.
 */
export function told(services: Near[]): Near[] {
    const routed = services.filter((service) => service.routed);
    return services.filter(
        (service) =>
            service.routed ||
            service.kind !== 'tram' ||
            routed.every(
                (other) => other.street !== service.street || Math.abs(other.metres - service.metres) > SAME_RAILS,
            ),
    );
}
