// The test of street lookup's measuring. It tries it on lines made up for it, then on the real geometry file.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isLine, isNetwork } from '../map/drawing.ts';
import type { Line, Network, Point } from '../map/types.ts';
import { linesNear, told, WALK, within } from './near.ts';

// About 10 m of longitude and of latitude in the East Bay.
const EAST = 0.0001137;
const NORTH = 0.0000898;
/** A place so many tens of metres east and north of a corner of Berkeley. */
const place = (east: number, north: number): Point => [-122.27 + east * EAST, 37.87 + north * NORTH];

const route = (id: string, number: string) => ({ id, route: number, name: `Route ${number}`, date: '1932-12-05' });

/** A street running east from the corner at so many tens of metres north, with these routes and track lines. */
const street = (name: string, north: number, properties: Partial<Line['properties']>): Line => ({
    geometry: { type: 'LineString', coordinates: [place(0, north), place(50, north), place(100, north)] },
    properties: {
        street: name,
        kinds: ['tram'],
        layers: ['routes'],
        evidence: [{ kind: 'tram', basis: 'read', source: 'a-map', shows: '1932-12-05' }],
        ...properties,
    },
});

const made: Network = {
    layers: {},
    features: [
        street('Near St', 10, { routes: [route('key-1', '1')], town: 'Berkeley' }),
        street('Far St', 60, {
            routes: [route('key-1', '1'), route('key-2', '2')],
            // eslint-disable-next-line @typescript-eslint/naming-convention -- the name the geometry file gives it
            track_lines: [{ id: 'sp-far', name: 'Southern Pacific: Far line', kind: 'sp' }],
        }),
        street('Hill St', 200, { routes: [route('key-3', '3')] }),
        { geometry: { type: 'Point', coordinates: place(0, 10) }, properties: { end: 'the corner', kinds: ['tram'] } },
    ],
};

/** Within a metre and a half: the made-up lines are placed by a rounded length of a degree. */
const about = (metres: number, wanted: number): boolean => Math.abs(metres - wanted) < 1.5;

test('each line is given once, nearest first, by the stretch that comes nearest', () => {
    const lines = linesNear(made, place(30, 0));
    assert.deepEqual(
        lines.map((line) => `${line.layer} ${line.id} on ${line.street}`),
        ['routes key-1 on Near St', 'routes key-2 on Far St', 'track sp-far on Far St', 'routes key-3 on Hill St'],
    );
    const [first, second, third, last] = lines;
    assert.ok(first && second && third && last);
    assert.ok(about(first.metres, 100), `${first.metres} m`);
    assert.ok(about(second.metres, 600), `${second.metres} m`);
    assert.ok(about(last.metres, 2000), `${last.metres} m`);
    assert.equal(first.town, 'Berkeley');
    assert.equal(first.route, '1');
    assert.equal(first.basis, 'read');
    // A train line of the track layer has no number, and no evidence of its own kind in this made-up stretch.
    assert.equal(third.kind, 'sp');
    assert.equal(third.route, undefined);
    assert.equal(third.basis, undefined);
});

test('the nearest place is on the line, straight across from the point', () => {
    const [first] = linesNear(made, place(30, 0));
    assert.ok(first);
    const [east, north] = place(30, 10);
    assert.ok(Math.abs(first.at[0] - east) < 1e-9 && Math.abs(first.at[1] - north) < 1e-9);
});

test('a point beyond the end of a line is measured to its end', () => {
    const [first] = linesNear(made, place(-30, -30));
    assert.ok(first);
    assert.deepEqual(first.at, place(0, 10));
    assert.ok(about(first.metres, 500), `${first.metres} m`);
});

test('a walk takes the lines within it, and the nearest alone where none is', () => {
    const ids = (lines: ReturnType<typeof within>) => lines.map((line) => line.id);
    assert.deepEqual(ids(within(linesNear(made, place(30, 0)))), ['key-1', 'key-2', 'sp-far']);
    assert.deepEqual(ids(within(linesNear(made, place(30, 0)), 200)), ['key-1']);
    const far = within(linesNear(made, place(30, -100)));
    assert.deepEqual(ids(far), ['key-1']);
    assert.ok((far[0]?.metres ?? 0) > WALK);
    assert.deepEqual(within([]), []);
});

test('a tram line of the track layer is not told beside a route on the same rails, and a train line is', () => {
    const shared: Network = {
        layers: {},
        features: [
            street('Shared St', 10, {
                routes: [route('key-1', '1')],
                // eslint-disable-next-line @typescript-eslint/naming-convention -- the name the geometry file gives it
                track_lines: [
                    { id: 'ot-shared', name: 'Shared Street', kind: 'tram' },
                    { id: 'sp-shared', name: 'Southern Pacific: Shared line', kind: 'sp' },
                ],
            }),
            // eslint-disable-next-line @typescript-eslint/naming-convention -- the name the geometry file gives it
            street('Other St', 30, { track_lines: [{ id: 'ot-other', name: 'Other Street', kind: 'tram' }] }),
        ],
    };
    assert.deepEqual(
        told(linesNear(shared, place(30, 0))).map((line) => line.id),
        ['key-1', 'sp-shared', 'ot-other'],
    );
});

const read: unknown = JSON.parse(
    readFileSync(new URL('../../../../maps/network/data/network.geojson', import.meta.url), 'utf8'),
);
assert.ok(isNetwork(read));
const network = read;

test('the real file gives every route and track line once, with a place on it', () => {
    const wanted = new Set<string>();
    for (const feature of network.features) {
        if (!isLine(feature)) continue;
        for (const use of feature.properties.routes ?? []) wanted.add(`routes ${use.id}`);
        for (const line of feature.properties.track_lines ?? []) wanted.add(`track ${line.id}`);
    }
    const lines = linesNear(network, [-122.268, 37.87]);
    assert.deepEqual(new Set(lines.map((line) => `${line.layer} ${line.id}`)), wanted);
    assert.equal(lines.length, wanted.size);
    for (const [index, line] of lines.entries()) {
        assert.ok(Number.isFinite(line.metres) && line.metres >= 0, line.id);
        assert.ok(index === 0 || line.metres >= (lines[index - 1]?.metres ?? 0), 'nearest first');
    }
});

test('a place on a route is no distance from it, and the hills are a long walk from any line', () => {
    const stretch = network.features.find(
        (feature) => isLine(feature) && feature.properties.routes?.some((use) => use.id === 'key-6') === true,
    );
    assert.ok(stretch && isLine(stretch));
    const on = stretch.geometry.coordinates[0];
    assert.ok(on);
    const six = linesNear(network, on).find((line) => line.id === 'key-6');
    assert.ok(six && six.metres < 0.01);
    assert.equal(six.street, stretch.properties.street);
    // Tilden Park, east of the Berkeley hills.
    const park = within(linesNear(network, [-122.24, 37.9]));
    assert.equal(park.length, 1);
    assert.ok((park[0]?.metres ?? 0) > WALK);
});
