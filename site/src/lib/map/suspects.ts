// Finds places in the combined geometry file, maps/network/data/network.geojson, where the shape of a line looks
// wrong: the marks a street-tracing script leaves when it picks up a bit of the wrong street. It judges shape only.
// Whether track ran on a street at all is a question for the sources, which each stretch's `evidence` names.
// The site only reads that file: a suspect is fixed in maps/network/, never here.

import { isLine } from './drawing.ts';
import type { Kind, Line, Network, Point } from './types.ts';

const M_PER_DEG = 111_320;
const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);
// A single turn sharper than this, in degrees, is a hook or a spike. A street corner is 90.
const SHARP = 110;
// Within this many metres along a stretch, turning that undoes itself by this many degrees is a step sideways.
const WINDOW = 60;
const WIGGLE = 65;
// Points closer together than this, in metres, say nothing of which way the line heads.
const NOISE = 2;
// A stretch shorter than this, in metres, draws as a stub.
const SHORT = 40;
// An end point of the file within this many metres of where a line stops counts as marking it.
const MARKED = 40;
// Suspects of one kind within this many metres of each other on one stretch are one suspect.
const MERGE = 80;

/** What looks wrong at a place. */
export type Fault = 'turn' | 'step' | 'short' | 'end';

/** A place where the shape of a line looks wrong. */
export interface Suspect {
    fault: Fault;
    at: Point;
    /** Today's name of the street. */
    street: string;
    /** The kinds of line there. For `end`, the one kind that stops. */
    kinds: Kind[];
    /** The measure that made it a suspect, for a reader. */
    measure: string;
}

/** A place in metres, east and north of nowhere in particular. */
const metres = ([longitude, latitude]: Point): [number, number] => [
    longitude * M_SQUASH * M_PER_DEG,
    latitude * M_PER_DEG,
];

const apart = (a: Point, b: Point): number => {
    const [ax, ay] = metres(a);
    const [bx, by] = metres(b);
    return Math.hypot(bx - ax, by - ay);
};

/** The corners of a line: where it is, how far along, and how many degrees it turns there, left positive. */
function corners(points: Point[]): { at: Point; along: number; turn: number }[] {
    // Points too close to the one before are dropped, since their heading is noise.
    const kept: Point[] = [];
    for (const point of points) {
        const before = kept.at(-1);
        if (!before || apart(before, point) >= NOISE) kept.push(point);
    }
    const out = [];
    let along = 0;
    for (let index = 1; index < kept.length - 1; index += 1) {
        const [before, at, after] = [kept[index - 1], kept[index], kept[index + 1]];
        if (!before || !at || !after) continue;
        along += apart(before, at);
        const [ax, ay] = metres(before);
        const [bx, by] = metres(at);
        const [cx, cy] = metres(after);
        const turn =
            (Math.atan2((bx - ax) * (cy - by) - (by - ay) * (cx - bx), (bx - ax) * (cx - bx) + (by - ay) * (cy - by)) *
                180) /
            Math.PI;
        out.push({ at, along, turn });
    }
    return out;
}

/** The hooks, spikes and sideways steps of one stretch of street. */
function bends(line: Line): Suspect[] {
    const { street, kinds } = line.properties;
    const all = corners(line.geometry.coordinates);
    const found: (Suspect & { along: number })[] = [];
    for (const [index, corner] of all.entries()) {
        if (Math.abs(corner.turn) > SHARP) {
            const measure = `turns ${Math.round(Math.abs(corner.turn))} degrees`;
            found.push({ fault: 'turn', at: corner.at, along: corner.along, street, kinds, measure });
            continue;
        }
        // The turning from this corner on, for as far as the window reaches.
        let total = 0;
        let net = 0;
        for (const next of all.slice(index)) {
            if (next.along - corner.along > WINDOW) break;
            total += Math.abs(next.turn);
            net += next.turn;
        }
        const undone = total - Math.abs(net);
        if (undone >= WIGGLE) {
            const measure = `${Math.round(undone)} degrees of turning undone within ${WINDOW} m`;
            found.push({ fault: 'step', at: corner.at, along: corner.along, street, kinds, measure });
        }
    }
    // One suspect for each place: the first of any that lie close together.
    const out: Suspect[] = [];
    let last = -Infinity;
    for (const { along, ...suspect } of found) {
        if (along - last > MERGE) out.push(suspect);
        last = along;
    }
    return out;
}

/** How long a line is, in metres. */
function lengthOf(points: Point[]): number {
    let total = 0;
    for (const [index, point] of points.entries()) {
        const before = points[index - 1];
        if (before) total += apart(before, point);
    }
    return total;
}

/**
 * Every place in the file where the shape of a line looks wrong:
 *
 * - `turn`: a single turn sharper than a street corner, which is a hook or a spike.
 * - `step`: a step sideways and back within a short way.
 * - `short`: a stretch so short it draws as a stub.
 * - `end`: a kind of line stops where the file marks no end.
 */
export function suspects(network: Network): Suspect[] {
    const lines = network.features.filter((feature) => isLine(feature));
    const marks = network.features.flatMap((feature) => (isLine(feature) ? [] : [feature.geometry.coordinates]));
    const out: Suspect[] = [];
    // How many stretches of each kind stop at each point.
    const stops = new Map<string, { at: Point; kind: Kind; lines: Line[] }>();
    for (const line of lines) {
        const points = line.geometry.coordinates;
        const { street, kinds } = line.properties;
        out.push(...bends(line));
        const length = lengthOf(points);
        const middle = points[Math.floor(points.length / 2)];
        if (length < SHORT && middle) {
            out.push({ fault: 'short', at: middle, street, kinds, measure: `${Math.round(length)} m long` });
        }
        for (const at of [points[0], points.at(-1)]) {
            if (!at) continue;
            for (const kind of kinds) {
                const key = `${kind} ${at.join(',')}`;
                const stop = stops.get(key) ?? { at, kind, lines: [] };
                stop.lines.push(line);
                stops.set(key, stop);
            }
        }
    }
    for (const { at, kind, lines: stopping } of stops.values()) {
        const [only, ...others] = stopping;
        if (!only || others.length > 0) continue;
        if (marks.some((mark) => apart(mark, at) <= MARKED)) continue;
        out.push({ fault: 'end', at, street: only.properties.street, kinds: [kind], measure: 'no end point' });
    }
    return out;
}
