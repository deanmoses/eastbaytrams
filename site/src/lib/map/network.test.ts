// The test of the network's maker: a kind on every stretch and end, and each track's evidence counted for the kinds
// that rode it. It tries it on a made-up file, then on the real one. Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { NetworkMap } from '../../built/schemas/network-map.d.ts';
import { readMap, readRecords } from '../rail/read-records.ts';
import type { Service } from '../rail/records.ts';
import { bestBasis, isStretch } from './drawing.ts';
import { isNetworkMap, networkOf } from './network.ts';

const tram = { id: 'key-1', type: 'tram', company: 'key-system' } as const;

const made: NetworkMap = {
    type: 'FeatureCollection',
    about: 'Made up for the test.',
    features: [
        {
            type: 'Feature',
            geometry: {
                type: 'LineString',
                coordinates: [
                    [-122.27, 37.87],
                    [-122.26, 37.87],
                ],
            },
            properties: {
                street: 'Shared St',
                town: 'Berkeley',
                // Two companies' rails in one street, each with evidence and services of its own.
                tracks: [
                    {
                        id: 'ot-shared-st',
                        evidence: [{ basis: 'read', source: 'a-list', shows: '1932-12-05', claims: ['a-list/shared'] }],
                        // One service by two routings, and by one of them twice over.
                        services: [
                            { ...tram, when: { on: '1932-12-05' } },
                            { ...tram, when: { on: '1932-12-05' } },
                            { ...tram, when: { on: '1941' } },
                        ],
                    },
                    {
                        id: 'key-shared-st',
                        evidence: [{ basis: 'inferred', source: 'a-map', shows: '1911-07', claims: ['a-map/shared'] }],
                        use: [{ power: 'electric', when: { from: '1903' }, claims: ['a-map/opened'] }],
                        services: [{ id: 'key-train', type: 'train', company: 'key-system' }],
                    },
                ],
            },
        },
        {
            type: 'Feature',
            geometry: {
                type: 'LineString',
                coordinates: [
                    [-122.26, 37.87],
                    [-122.25, 37.87],
                ],
            },
            properties: {
                street: 'Own St',
                tracks: [
                    {
                        id: 'ot-own-st',
                        evidence: [{ basis: 'guessed' }],
                        services: [
                            { ...tram, when: { from: '1905', to: '1948' } },
                            { id: 'ot-own', type: 'tram', company: 'oakland-traction' },
                        ],
                    },
                ],
            },
        },
        {
            type: 'Feature',
            geometry: {
                type: 'LineString',
                coordinates: [
                    [-122.2, 37.8],
                    [-122.2, 37.81],
                ],
            },
            properties: {
                street: 'Far St',
                tracks: [
                    {
                        id: 'sp-far-st',
                        evidence: [{ basis: 'read', source: 'a-map', claims: ['a-map/far'] }],
                        services: [{ id: 'sp-train', type: 'train', company: 'southern-pacific' }],
                    },
                ],
            },
        },
        {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [-122.27, 37.87] },
            properties: { end: 'A St', tracks: ['key-shared-st'], services: ['key-1'], last: true },
        },
        {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [-122.25, 37.87] },
            // eslint-disable-next-line @typescript-eslint/naming-convention -- the name the map file gives it
            properties: { end: 'B St', tracks: ['ot-own-st'], goes_on: true },
        },
        {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [-122.2, 37.8] },
            properties: { end: 'Far St', tracks: ['sp-far-st'], last: false },
        },
    ],
};

const view = networkOf(made, []);
const [shared, own, far] = view.features.filter((feature) => isStretch(feature));

test('a stretch has the kinds of the services on all its tracks, each once for each day it rode there', () => {
    assert.ok(shared && own && far);
    assert.deepEqual(shared.properties.kinds, ['tram', 'key']);
    assert.deepEqual(shared.properties.services, [
        { id: 'key-1', kind: 'tram', track: 'ot-shared-st', when: '1932-12-05' },
        { id: 'key-1', kind: 'tram', track: 'ot-shared-st', when: '1941' },
        { id: 'key-train', kind: 'key', track: 'key-shared-st' },
    ]);
    assert.equal(shared.properties.town, 'Berkeley');
    // A routing told as a span has no day, and a stub has none.
    assert.deepEqual(own.properties.services, [
        { id: 'key-1', kind: 'tram', track: 'ot-own-st' },
        { id: 'ot-own', kind: 'tram', track: 'ot-own-st' },
    ]);
    assert.deepEqual(own.properties.kinds, ['tram']);
    assert.equal('town' in own.properties, false);
    assert.deepEqual(far.properties.kinds, ['sp']);
});

test("on a shared street each track's evidence counts for the kinds of its own services, and no other", () => {
    assert.ok(shared && own);
    assert.deepEqual(shared.properties.evidence, [
        { kind: 'tram', basis: 'read', source: 'a-list', shows: '1932-12-05' },
        { kind: 'key', basis: 'inferred', source: 'a-map', shows: '1911-07' },
    ]);
    assert.equal(bestBasis(shared, 'tram'), 'read');
    assert.equal(bestBasis(shared, 'key'), 'inferred');
    // Two services of one kind on one track give its evidence once.
    assert.deepEqual(own.properties.evidence, [{ kind: 'tram', basis: 'guessed' }]);
});

test('what no page reads stays in the file: a track’s dated use, and the claims', () => {
    assert.ok(shared);
    assert.deepEqual(Object.keys(shared.properties).toSorted(), ['evidence', 'kinds', 'services', 'street', 'town']);
    assert.equal(JSON.stringify(view).includes('claims'), false);
    assert.equal(JSON.stringify(view).includes('use'), false);
});

test('an end has the kinds of the services that end there and of those on the tracks that end there', () => {
    const ends = view.features.filter((feature) => !isStretch(feature));
    assert.deepEqual(
        ends.map((end) => end.properties),
        [
            { end: 'A St', kinds: ['tram', 'key'], last: true },
            // eslint-disable-next-line @typescript-eslint/naming-convention -- the name the map file gives it
            { end: 'B St', kinds: ['tram'], goes_on: true },
            { end: 'Far St', kinds: ['sp'], last: false },
        ],
    );
});

/** The made-up file with one more feature. */
const withFeature = (feature: NetworkMap['features'][number]): NetworkMap => ({
    ...made,
    features: [...made.features, feature],
});

test('a train of a company the site draws no line for stops the build', () => {
    const odd = withFeature({
        type: 'Feature',
        geometry: {
            type: 'LineString',
            coordinates: [
                [-122.3, 37.9],
                [-122.3, 37.91],
            ],
        },
        properties: {
            street: 'Odd St',
            tracks: [
                {
                    id: 'ess-odd-st',
                    evidence: [{ basis: 'guessed' }],
                    services: [{ id: 'ess-train', type: 'train', company: 'east-shore-and-suburban' }],
                },
            ],
        },
    });
    assert.throws(() => networkOf(odd, []), /ess-train.*east-shore-and-suburban/v);
});

test('a service that ends at a point and is on no track has its kind from its record, or stops the build', () => {
    const ended = withFeature({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [-122.3, 37.9] },
        properties: { end: 'Lone St', services: ['sp-lone'] },
    });
    const record: Service = {
        id: 'sp-lone',
        type: 'train',
        operators: [{ company: 'southern-pacific', basis: { reasoning: 'Made up.' } }],
        stub: { tracks: [{ track: 'sp-far-st' }], basis: { reasoning: 'Made up.' } },
    };
    const last = networkOf(ended, [record]).features.at(-1);
    assert.deepEqual(last?.properties.kinds, ['sp']);
    assert.throws(() => networkOf(ended, []), /sp-lone/v);
});

test('a file is known by its features', () => {
    assert.equal(isNetworkMap(made), true);
    assert.equal(isNetworkMap({ layers: {}, type: 'FeatureCollection' }), false);
    assert.equal(isNetworkMap(undefined), false);
});

const file = readMap();
const records = readRecords();
const network = networkOf(file, records.services);
const stretches = network.features.filter((feature) => isStretch(feature));

test('the real file comes out feature for feature, each stretch with a kind and evidence for every kind', () => {
    assert.equal(network.features.length, file.features.length);
    for (const stretch of stretches) {
        const { street, kinds, services } = stretch.properties;
        assert.ok(kinds.length > 0, street);
        assert.deepEqual(new Set(services.map((service) => service.kind)), new Set(kinds), street);
        for (const kind of kinds) assert.notEqual(bestBasis(stretch, kind), undefined, `${kind} on ${street}`);
    }
    for (const end of network.features) {
        if (!isStretch(end)) assert.ok(end.properties.kinds.length > 0, end.properties.end);
    }
});

test('Kala Bagai Way holds two companies’ rails, and each kind there has the evidence of its own track', () => {
    const way = stretches.find((stretch) => stretch.properties.street === 'Kala Bagai Way');
    assert.ok(way);
    assert.deepEqual(way.properties.kinds, ['tram', 'key']);
    // The Key Route's rails are read from two sources, and the tram's are worked out from one.
    assert.equal(bestBasis(way, 'key'), 'read');
    assert.equal(bestBasis(way, 'tram'), 'inferred');
});

test('every service of the map has the kind its record gives it, and a numbered route has its day', () => {
    const riding = stretches.flatMap((stretch) => stretch.properties.services);
    for (const record of records.services) {
        const here = riding.filter((service) => service.id === record.id);
        const wanted = record.type === 'tram' ? ['tram'] : [record.id.startsWith('key-') ? 'key' : 'sp'];
        assert.deepEqual([...new Set(here.map((service) => service.kind))], here.length > 0 ? wanted : [], record.id);
    }
    const six = riding.filter((service) => service.id === 'key-6');
    assert.ok(six.length > 0 && six.every((service) => service.when === '1932-12-05'));
    const stub = riding.filter((service) => service.id === 'ot-16th');
    assert.ok(stub.length > 0 && stub.every((service) => service.when === undefined));
});
