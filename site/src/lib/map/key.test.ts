// The key under a map names what the map shows, and no more. Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { entries, kindsInView } from './key.ts';
import type { Frame, Kind, Network, Point } from './types.ts';

const names = (bright: Kind[], faint: Kind[], own = {}): string[] =>
    entries({ bright, faint }, own).map((entry) => entry.name);
const ALL: Kind[] = ['sp', 'key', 'tram'];

test('the page’s own sort of line comes first and is the “other” one', () => {
    assert.deepEqual(names(['tram'], ALL, { subject: 'Route 6' }), ['Route 6', 'Other trams', 'Trains']);
    assert.deepEqual(names(['key'], ALL, { subject: 'This line' }), ['This line', 'Other trains', 'Trams']);
    assert.deepEqual(names(['sp'], ['key', 'tram']), ['Southern Pacific trains', 'Other trains', 'Trams']);
    assert.deepEqual(names(['key', 'tram'], ['sp', 'tram']), [
        'Trams',
        'Key Route trains',
        'Other trams',
        'Other trains',
    ]);
});

test('a page about a place says which lines are outside it', () => {
    assert.deepEqual(names(['tram'], ALL, { outside: 'Albany' }), [
        'Trams',
        'Trams outside Albany',
        'Trains outside Albany',
    ]);
});

test('a kind that is not drawn is not named, and faint trains are sampled as they are drawn', () => {
    assert.deepEqual(names(['tram'], ['tram'], { subject: 'This line' }), ['This line', 'Other trams']);
    assert.deepEqual(entries({ bright: ['tram'], faint: ['key'] }).at(-1), {
        name: 'Trains',
        kinds: ['key'],
        faint: true,
    });
});

test('only lines that cross the frame are in view', () => {
    const line = (kind: Kind, id: string, coordinates: Point[]): Network['features'][number] => ({
        geometry: { type: 'LineString', coordinates },
        properties: { street: id, kinds: [kind], services: [{ id, kind, track: id }], evidence: [] },
    });
    const frame: Frame = [0, 0, 10, 10];
    const network: Network = {
        features: [
            line('tram', 'mine', [
                [1, 1],
                [2, 2],
            ]),
            // Right across, with neither end inside.
            line('key', 'across', [
                [-5, 5],
                [15, 5],
            ]),
            // Past a corner: the box round it overlaps the frame, and the line does not.
            line('sp', 'corner', [
                [-6, 5],
                [5, 16],
            ]),
        ],
    };
    assert.deepEqual(kindsInView(network, frame, { ids: ['mine'] }), { bright: ['tram'], faint: ['key'] });
    assert.deepEqual(kindsInView(network, frame), { bright: ['key', 'tram'], faint: [] });
});

test('a map with dots says last what they are, with a dot for its sample', () => {
    const key = entries({ bright: ['tram'], faint: [] }, { dotted: 'What the trams left behind' });
    assert.deepEqual(
        key.map(({ name, dot }) => [name, dot === true]),
        [
            ['Trams', false],
            ['What the trams left behind', true],
        ],
    );
    assert.deepEqual(key.at(-1)?.kinds, []);
    assert.deepEqual(names(['tram'], []), ['Trams']);
});
