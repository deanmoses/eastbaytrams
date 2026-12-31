// The test of street lookup's measuring. It tries it on lines made up for it, then on the real map file.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isStretch } from '../map/drawing.ts';
import { networkOf } from '../map/network.ts';
import type { Kind, Stretch, Network, Point, ServiceHere } from '../map/types.ts';
import { readMap, readRecords } from '../rail/read-records.ts';
import { allCalled } from '../rail/records.ts';
import type { Called } from '../rail/records.ts';
import { servicesNear, told, WALK, within } from './near.ts';

// About 10 m of longitude and of latitude in the East Bay.
const EAST = 0.0001137;
const NORTH = 0.0000898;
/** A place so many tens of metres east and north of a corner of Berkeley. */
const place = (east: number, north: number): Point => [-122.27 + east * EAST, 37.87 + north * NORTH];

/** A numbered route, on the day of the 1932 list. */
const route = (id: string): ServiceHere => ({ id, kind: 'tram', track: `${id}-st`, when: '1932-12-05' });
/** A service known only from its rails. */
const stub = (id: string, kind: Kind): ServiceHere => ({ id, kind, track: `${id}-st` });

/** What the made-up services are called. */
const names: Record<string, Called> = {
    'key-1': { number: '1', name: 'Route 1' },
    'key-2': { number: '2', name: 'Route 2' },
    'key-3': { number: '3', name: 'Route 3' },
    'sp-far': { name: 'Far line' },
    'sp-shared': { name: 'Shared line' },
    'ot-shared': { name: 'Shared Street' },
    'ot-other': { name: 'Other Street' },
};

/** A street running east from the corner at so many tens of metres north, with these services. */
const street = (name: string, north: number, services: ServiceHere[], town?: string): Stretch => ({
    geometry: { type: 'LineString', coordinates: [place(0, north), place(50, north), place(100, north)] },
    properties: {
        street: name,
        ...(town === undefined ? {} : { town }),
        kinds: [...new Set(services.map((service) => service.kind))],
        services,
        evidence: [{ kind: 'tram', certainty: 'read', source: 'a-map', asOf: '1932-12-05' }],
    },
});

const made: Network = {
    features: [
        street('Near St', 10, [route('key-1')], 'Berkeley'),
        street('Far St', 60, [route('key-1'), route('key-2'), stub('sp-far', 'sp')]),
        street('Hill St', 200, [route('key-3')]),
        { geometry: { type: 'Point', coordinates: place(0, 10) }, properties: { end: 'the corner', kinds: ['tram'] } },
    ],
};

/** Within a metre and a half: the made-up lines are placed by a rounded length of a degree. */
const about = (metres: number, wanted: number): boolean => Math.abs(metres - wanted) < 1.5;

test('each service is given once, nearest first, by the stretch that comes nearest', () => {
    const services = servicesNear(made, place(30, 0), names);
    assert.deepEqual(
        services.map((service) => `${service.routed ? 'routed ' : ''}${service.id} on ${service.street}`),
        ['routed key-1 on Near St', 'routed key-2 on Far St', 'sp-far on Far St', 'routed key-3 on Hill St'],
    );
    const [first, second, third, last] = services;
    assert.ok(first && second && third && last);
    assert.ok(about(first.metres, 100), `${first.metres} m`);
    assert.ok(about(second.metres, 600), `${second.metres} m`);
    assert.ok(about(last.metres, 2000), `${last.metres} m`);
    assert.equal(first.town, 'Berkeley');
    assert.equal(first.number, '1');
    assert.equal(first.certainty, 'read');
    assert.equal(first.name, 'Route 1');
    // A train line has no number, and no evidence of its own kind in this made-up stretch.
    assert.equal(third.kind, 'sp');
    assert.equal(third.name, 'Far line');
    assert.equal(third.number, undefined);
    assert.equal(third.certainty, undefined);
});

test('the nearest place is on the line, straight across from the point', () => {
    const [first] = servicesNear(made, place(30, 0), names);
    assert.ok(first);
    const [east, north] = place(30, 10);
    assert.ok(Math.abs(first.at[0] - east) < 1e-9 && Math.abs(first.at[1] - north) < 1e-9);
});

test('a point beyond the end of a line is measured to its end', () => {
    const [first] = servicesNear(made, place(-30, -30), names);
    assert.ok(first);
    assert.deepEqual(first.at, place(0, 10));
    assert.ok(about(first.metres, 500), `${first.metres} m`);
});

test('a walk takes the services within it, and the nearest alone where none is', () => {
    const ids = (services: ReturnType<typeof within>) => services.map((service) => service.id);
    assert.deepEqual(ids(within(servicesNear(made, place(30, 0), names))), ['key-1', 'key-2', 'sp-far']);
    assert.deepEqual(ids(within(servicesNear(made, place(30, 0), names), 200)), ['key-1']);
    const far = within(servicesNear(made, place(30, -100), names));
    assert.deepEqual(ids(far), ['key-1']);
    assert.ok((far[0]?.metres ?? 0) > WALK);
    assert.deepEqual(within([]), []);
});

test('a tram service that is not routed is not told beside a route on the same rails, and a train line is', () => {
    const shared: Network = {
        features: [
            street('Shared St', 10, [route('key-1'), stub('ot-shared', 'tram'), stub('sp-shared', 'sp')]),
            street('Other St', 30, [stub('ot-other', 'tram')]),
        ],
    };
    assert.deepEqual(
        told(servicesNear(shared, place(30, 0), names)).map((service) => service.id),
        ['key-1', 'sp-shared', 'ot-other'],
    );
});

test('a service on a stretch by two routings is given once, and is routed if either has a day', () => {
    const twice: Network = { features: [street('Twice St', 10, [stub('key-1', 'tram'), route('key-1')])] };
    const services = servicesNear(twice, place(30, 0), names);
    assert.deepEqual(
        services.map((service) => [service.id, service.routed]),
        [['key-1', true]],
    );
});

test('a service nothing names is given by its id', () => {
    const [first] = servicesNear(made, place(30, 0), {});
    assert.equal(first?.name, 'key-1');
    assert.equal(first.number, undefined);
});

const records = readRecords();
const network = networkOf(readMap(), records.services);
const called = allCalled(records);

test('the real file gives every service once, with a place on it and a name', () => {
    const wanted = new Set<string>();
    for (const feature of network.features) {
        if (!isStretch(feature)) continue;
        for (const service of feature.properties.services) wanted.add(service.id);
    }
    const services = servicesNear(network, [-122.268, 37.87], called);
    assert.deepEqual(new Set(services.map((service) => service.id)), wanted);
    assert.equal(services.length, wanted.size);
    for (const [index, service] of services.entries()) {
        assert.ok(Number.isFinite(service.metres) && service.metres >= 0, service.id);
        assert.ok(index === 0 || service.metres >= (services[index - 1]?.metres ?? 0), 'nearest first');
        assert.ok(service.name !== '' && service.name !== service.id, `${service.id} has no name`);
    }
    // A numbered route has its number and name from its record, a train its name, and a stub its tracks' names.
    const of = (id: string) => services.find((service) => service.id === id);
    assert.deepEqual([of('key-6')?.number, of('key-6')?.name, of('key-6')?.routed], ['6', 'College', true]);
    assert.deepEqual([of('key-berkeley')?.number, of('key-berkeley')?.name], [undefined, 'Berkeley line']);
    assert.deepEqual([of('ot-16th')?.name, of('ot-16th')?.routed], ['16th Street', false]);
});

test('a place on a route is no distance from it, and the hills are a long walk from any line', () => {
    const stretch = network.features.find(
        (feature) => isStretch(feature) && feature.properties.services.some((service) => service.id === 'key-6'),
    );
    assert.ok(stretch && isStretch(stretch));
    const on = stretch.geometry.coordinates[0];
    assert.ok(on);
    const six = servicesNear(network, on, called).find((service) => service.id === 'key-6');
    assert.ok(six && six.metres < 0.01);
    assert.equal(six.street, stretch.properties.street);
    // Tilden Park, east of the Berkeley hills.
    const park = within(servicesNear(network, [-122.24, 37.9], called));
    assert.equal(park.length, 1);
    assert.ok((park[0]?.metres ?? 0) > WALK);
});
