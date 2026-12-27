// The suspect finder's test, on lines made up for it: the real file's faults get fixed, so it cannot be the test.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { suspects } from './suspects.ts';
import type { End, Line, Network, Point } from './types.ts';

// About 10 m of longitude and of latitude in the East Bay.
const EAST = 0.000114;
const NORTH = 0.00009;
/** A place so many tens of metres east and north of a corner of Berkeley. */
const place = (east: number, north: number): Point => [-122.27 + east * EAST, 37.87 + north * NORTH];

const line = (street: string, ...coordinates: Point[]): Line => ({
    geometry: { type: 'LineString', coordinates },
    properties: { street, kinds: ['tram'], layers: ['track'], evidence: [] },
});
const end = (at: Point): End => ({
    geometry: { type: 'Point', coordinates: at },
    properties: { end: 'somewhere', kinds: ['tram'], last: true },
});
/** A network of these lines, with an end point at each place given. */
const network = (lines: Line[], ends: Point[]): Network => ({
    layers: {},
    features: [...lines, ...ends.map((at) => end(at))],
});
const found = (lines: Line[], ends: Point[]): string[] =>
    suspects(network(lines, ends)).map((suspect) => `${suspect.fault} ${suspect.street}`);

test('a straight street with a corner and both ends marked is no suspect', () => {
    const street = line('Corner St', place(0, 0), place(30, 0), place(30, 30));
    assert.deepEqual(found([street], [place(0, 0), place(30, 30)]), []);
});

test('a hook at the end of a line is a turn', () => {
    const street = line('Hook St', place(0, 0), place(30, 0), place(28, 1));
    assert.deepEqual(found([street], [place(0, 0), place(28, 1)]), ['turn Hook St']);
});

test('a step sideways and back is a step, counted once', () => {
    const street = line(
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
    const street = line('Stub St', place(0, 0), place(2, 0));
    assert.deepEqual(found([street], [place(0, 0), place(2, 0)]), ['short Stub St']);
    // Split at a city limit: a short piece that carries on as the same street.
    const pieces = [line('Limit St', place(0, 0), place(2, 0)), line('Limit St', place(2, 0), place(40, 0))];
    assert.deepEqual(found(pieces, [place(0, 0), place(40, 0)]), []);
});

test('a line that stops where the file marks no end is an end, and one that goes on is not', () => {
    const first = line('First St', place(0, 0), place(30, 0));
    const second = line('Second St', place(30, 0), place(60, 0));
    assert.deepEqual(found([first, second], [place(0, 0)]), ['end Second St']);
});
