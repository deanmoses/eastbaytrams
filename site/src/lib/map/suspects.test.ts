// The suspect finder's test. It tries the finder on lines made up for it, then holds the real map file to the
// list of faults that maps/network/ has let stand: a new suspect fails, and so does a listed one that is gone.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readMap, readRecords } from '../rail/read-records.ts';
import { networkOf } from './network.ts';
import { suspects } from './suspects.ts';
import type { Fault, Suspect } from './suspects.ts';
import type { End, Stretch, Network, Point } from './types.ts';

// About 10 m of longitude and of latitude in the East Bay.
const EAST = 0.000114;
const NORTH = 0.00009;
/** A place so many tens of metres east and north of a corner of Berkeley. */
const place = (east: number, north: number): Point => [-122.27 + east * EAST, 37.87 + north * NORTH];

const stretch = (street: string, ...coordinates: Point[]): Stretch => ({
    geometry: { type: 'LineString', coordinates },
    properties: {
        street,
        kinds: ['tram'],
        services: [{ id: 'ot-made-up', kind: 'tram', track: 'ot-made-up-st' }],
        evidence: [],
    },
});
const end = (at: Point): End => ({
    geometry: { type: 'Point', coordinates: at },
    properties: { end: 'somewhere', kinds: ['tram'], last: true },
});
/** A network of these lines, with an end point at each place given. */
const network = (stretches: Stretch[], ends: Point[]): Network => ({
    features: [...stretches, ...ends.map((at) => end(at))],
});
const found = (stretches: Stretch[], ends: Point[]): string[] =>
    suspects(network(stretches, ends)).map((suspect) => `${suspect.fault} ${suspect.street}`);

test('a street with a bend and both ends marked is no suspect', () => {
    const street = stretch('Bend St', place(0, 0), place(30, 0), place(50, 30));
    assert.deepEqual(found([street], [place(0, 0), place(50, 30)]), []);
});

test('a corner inside one street is a turn, and one from street to street is not', () => {
    const corner = stretch('Corner St', place(0, 0), place(30, 0), place(30, 30));
    assert.deepEqual(found([corner], [place(0, 0), place(30, 30)]), ['turn Corner St']);
    const pair = [stretch('First St', place(0, 0), place(30, 0)), stretch('Second St', place(30, 0), place(30, 30))];
    assert.deepEqual(found(pair, [place(0, 0), place(30, 30)]), []);
});

test('a line that goes out along a side stub and back is a turn', () => {
    const street = stretch('Stub St', place(0, 0), place(20, 0), place(26, 5), place(30, 0), place(50, 0));
    assert.deepEqual(found([street], [place(0, 0), place(50, 0)]), ['turn Stub St']);
});

test('a hook at the end of a line is a turn', () => {
    const street = stretch('Hook St', place(0, 0), place(30, 0), place(28, 1));
    assert.deepEqual(found([street], [place(0, 0), place(28, 1)]), ['turn Hook St']);
});

test('a step sideways and back is a step, counted once', () => {
    const street = stretch(
        'Step St',
        place(0, 0),
        place(20, 0),
        place(20.5, 2),
        place(22, 2),
        place(22.5, 0),
        place(40, 0),
    );
    assert.deepEqual(found([street], [place(0, 0), place(40, 0)]), ['step Step St']);
});

test('a street whose whole run is 20 m is a stub, and a short stretch of a longer run is not', () => {
    const street = stretch('Stub St', place(0, 0), place(2, 0));
    assert.deepEqual(found([street], [place(0, 0), place(2, 0)]), ['short Stub St']);
    // Split at a town limit: a short piece that carries on as the same street.
    const pieces = [stretch('Limit St', place(0, 0), place(2, 0)), stretch('Limit St', place(2, 0), place(40, 0))];
    assert.deepEqual(found(pieces, [place(0, 0), place(40, 0)]), []);
});

test('a line that stops where the file marks no end is an end, and one that goes on is not', () => {
    const first = stretch('First St', place(0, 0), place(30, 0));
    const second = stretch('Second St', place(30, 0), place(60, 0));
    assert.deepEqual(found([first, second], [place(0, 0)]), ['end Second St']);
});

/** An entry of maps/network/suspects-accepted.json: a fault that is known and let stand. */
interface Accepted {
    fault: Fault;
    at: Point;
    street: string;
    reason: string;
}

const data = new URL('../../../../maps/network/', import.meta.url);
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, data), 'utf8'));
// A rebuild moves a point a little, so an entry matches a suspect of its fault within this many metres.
const NEAR = 30;
const near = (a: Point, b: Point): boolean => Math.hypot((a[0] - b[0]) * 87_960, (a[1] - b[1]) * 111_320) <= NEAR;
const matches = (suspect: Suspect, entry: Accepted): boolean =>
    suspect.fault === entry.fault && near(suspect.at, entry.at);

test('every suspect in the map file is on the accepted list, and every entry there is still a suspect', () => {
    const all = suspects(networkOf(readMap(), readRecords().services));
    const accepted = read('suspects-accepted.json') as Accepted[];
    const fresh = all.filter((suspect) => accepted.every((entry) => !matches(suspect, entry)));
    assert.deepEqual(
        fresh.map((suspect) => `${suspect.fault} on ${suspect.street} at ${suspect.at.join(', ')}: ${suspect.measure}`),
        [],
        'A new shape fault in maps/network/data/network.geojson. Mend it there, or list it in suspects-accepted.json.',
    );
    const gone = accepted.filter((entry) => all.every((suspect) => !matches(suspect, entry)));
    assert.deepEqual(
        gone.map((entry) => `${entry.fault} on ${entry.street} at ${entry.at.join(', ')}`),
        [],
        'An entry of maps/network/suspects-accepted.json matches no suspect any more. Take it out.',
    );
    for (const entry of accepted) assert.notEqual(entry.reason.trim(), '', `${entry.street} has no reason`);
});
