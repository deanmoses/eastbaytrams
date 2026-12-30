// Finds places in the built map file, maps/network/data/network.geojson, where the shape of a line looks
// wrong: the marks a street-tracing script leaves when it picks up a bit of the wrong street. It judges shape only.
// Whether track ran on a street at all is a question for the sources, which each stretch's `evidence` names.
// The site only reads that file: a suspect is fixed in maps/network/, never here.

import { isStretch } from './drawing.ts';
import type { Kind, Stretch, Network, Point } from './types.ts';

const M_PER_DEG = 111_320;
const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);
// A single turn sharper than this, in degrees, is a hook, a spike, or a corner. A line that turns a corner goes on as
// another street, so a corner inside one street is a bit of some other street, or a straight link over a gap.
// At 110 this missed a stub at 95 degrees and a hook at 85. At 70 it finds winding hill streets.
const SHARP = 80;
// Within this many metres along a stretch, turning that undoes itself by this many degrees is a step sideways.
const WINDOW = 60;
const WIGGLE = 65;
// Points closer together than this, in metres, say nothing of which way the line heads.
const NOISE = 2;
// A street's run of one kind of line shorter than this, in metres, draws as a stub.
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
function bends(stretch: Stretch): Suspect[] {
    const { street, kinds } = stretch.properties;
    const all = corners(stretch.geometry.coordinates);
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

/** The runs of one kind of line along one street that are too short, each as a suspect at its longest stretch. */
function stubs(stretches: Stretch[]): Suspect[] {
    const out: Suspect[] = [];
    const seen = new Set<string>();
    for (const first of stretches) {
        for (const kind of first.properties.kinds) {
            if (seen.has(`${kind} ${stretches.indexOf(first)}`)) continue;
            // The stretches of the same street and kind that join this one end to end, however many times removed.
            const run = [first];
            const waiting = [first];
            for (let reached = waiting.pop(); reached; reached = waiting.pop()) {
                const tips = [reached.geometry.coordinates[0], reached.geometry.coordinates.at(-1)];
                for (const next of stretches) {
                    if (run.includes(next) || next.properties.street !== first.properties.street) continue;
                    if (!next.properties.kinds.includes(kind)) continue;
                    const ends = [next.geometry.coordinates[0], next.geometry.coordinates.at(-1)];
                    const joined = tips.some((tip) => ends.some((end) => tip?.join(',') === end?.join(',')));
                    if (!joined) continue;
                    run.push(next);
                    waiting.push(next);
                }
            }
            for (const stretch of run) seen.add(`${kind} ${stretches.indexOf(stretch)}`);
            const lengths = run.map((stretch) => lengthOf(stretch.geometry.coordinates));
            const length = lengths.reduce((sum, one) => sum + one, 0);
            const longest = run[lengths.indexOf(Math.max(...lengths))] ?? first;
            const middle = longest.geometry.coordinates[Math.floor(longest.geometry.coordinates.length / 2)];
            if (length >= SHORT || !middle) continue;
            const { street } = first.properties;
            out.push({ fault: 'short', at: middle, street, kinds: [kind], measure: `${Math.round(length)} m long` });
        }
    }
    return out;
}

/**
 * Every place in the file where the shape of a line looks wrong:
 *
 * - `turn`: a single turn about as sharp as a street corner or sharper, inside one street.
 * - `step`: a step sideways and back within a short way.
 * - `short`: a street's whole run of one kind of line is so short it draws as a stub. A run is counted across
 *   the stretches it is split into, since the file splits a stretch at each town limit.
 * - `end`: a kind of line stops where the file marks no end.
 */
export function suspects(network: Network): Suspect[] {
    const stretches = network.features.filter((feature) => isStretch(feature));
    const marks = network.features.flatMap((feature) => (isStretch(feature) ? [] : [feature.geometry.coordinates]));
    const out: Suspect[] = [];
    // How many stretches of each kind stop at each point.
    const stops = new Map<string, { at: Point; kind: Kind; stretches: Stretch[] }>();
    for (const stretch of stretches) {
        const points = stretch.geometry.coordinates;
        const { kinds } = stretch.properties;
        out.push(...bends(stretch));
        for (const at of [points[0], points.at(-1)]) {
            if (!at) continue;
            for (const kind of kinds) {
                const key = `${kind} ${at.join(',')}`;
                const stop = stops.get(key) ?? { at, kind, stretches: [] };
                stop.stretches.push(stretch);
                stops.set(key, stop);
            }
        }
    }
    out.push(...stubs(stretches));
    for (const { at, kind, stretches: stopping } of stops.values()) {
        const [only, ...others] = stopping;
        if (!only || others.length > 0) continue;
        if (marks.some((mark) => apart(mark, at) <= MARKED)) continue;
        out.push({ fault: 'end', at, street: only.properties.street, kinds: [kind], measure: 'no end point' });
    }
    return out;
}
