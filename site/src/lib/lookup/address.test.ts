// The test of street lookup's addresses. It tries them on blocks made up for it, then on the real address files.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { networkOf } from '../map/network.ts';
import { readMap, readRecords } from '../rail/read-records.ts';
import { allCalled } from '../rail/records.ts';
import type { Point } from '../map/types.ts';
import { corners, house, isAddresses, suggestions } from './address.ts';
import type { Addresses, Block } from './address.ts';
import { servicesNear } from './near.ts';

const M_PER_DEG = 111_320;
const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);
const metres = (a: Point, b: Point): number => Math.hypot((a[0] - b[0]) * M_SQUASH, a[1] - b[1]) * M_PER_DEG;

// A street of three blocks running east, a tenth of a degree apart for easy sums: odd numbers on the left, even on
// the right, and the middle block with no numbers.
const made: Block[] = [
    [0, 0, 0.1, 0, 101, 199, 100, 198],
    [0.1, 0, 0.2, 0],
    [0.2, 0, 0.3, 0, 301, 399, 0, 0],
];

test('a house is placed along the block whose numbers hold it, on its own side', () => {
    assert.deepEqual(house(made, 100), { at: [0, 0], exact: true });
    assert.deepEqual(house(made, 199), { at: [0.1, 0], exact: true });
    const middle = house(made, 150);
    assert.ok(middle?.exact === true && Math.abs(middle.at[0] - 0.051) < 0.001);
    // An even number on a block whose even side has no numbers is still on that block.
    const even = house(made, 350);
    assert.ok(even?.exact === true && even.at[0] > 0.2 && even.at[0] < 0.3);
});

test('a number no block holds goes to the end of the nearest block, and is marked', () => {
    assert.deepEqual(house(made, 260), { at: [0.2, 0], exact: false });
    assert.deepEqual(house(made, 210), { at: [0.1, 0], exact: false });
    assert.deepEqual(house(made, 9000), { at: [0.3, 0], exact: false });
    assert.deepEqual(house(made, 2), { at: [0, 0], exact: false });
    assert.equal(house([[0, 0, 1, 1]], 5), undefined);
});

test('a block numbered against its direction is read the right way round', () => {
    const back: Block[] = [[0, 0, 0.1, 0, 199, 101, 198, 100]];
    assert.deepEqual(house(back, 199), { at: [0, 0], exact: true });
    assert.deepEqual(house(back, 50), { at: [0.1, 0], exact: false });
});

test('two streets meet at each end their blocks share, or where their ends come very near', () => {
    const across: Block[] = [
        [0.1, -0.1, 0.1, 0],
        [0.1, 0, 0.1, 0.1],
    ];
    assert.deepEqual(corners(made, across), [[0.1, 0]]);
    const jog: Block[] = [[0.1001, 0.0001, 0.1001, 0.1]];
    const [near, ...rest] = corners(made, jog);
    assert.ok(near && rest.length === 0 && metres(near, [0.1, 0]) < 20);
    assert.deepEqual(corners(made, [[5, 5, 6, 6]]), []);
});

const folder = new URL('../../../../maps/addresses/data/', import.meta.url);
const file = (name: string): Addresses => {
    const read: unknown = JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
    assert.ok(isAddresses(read), name);
    return read;
};
const listed: unknown = JSON.parse(readFileSync(new URL('places.json', folder), 'utf8'));
assert.ok(Array.isArray(listed));
const places = listed.map((entry: unknown) => {
    assert.ok(typeof entry === 'object' && entry !== null && 'name' in entry && 'file' in entry);
    assert.ok(typeof entry.name === 'string' && typeof entry.file === 'string');
    return { name: entry.name, file: entry.file };
});

test('every place listed has a file of streets, each block two ends or two ends and four numbers', () => {
    assert.ok(places.length > 10);
    for (const { name, file: path } of places) {
        const { place, streets } = file(path);
        assert.equal(place, name);
        assert.ok(Object.keys(streets).length > 0, name);
        for (const [street, blocks] of Object.entries(streets)) {
            assert.ok(blocks.length > 0, `${name}: ${street}`);
            for (const block of blocks) {
                // The type says so, but the file is only as its builder wrote it.
                const size: number = block.length;
                assert.ok(size === 4 || size === 8, `${name}: ${street}`);
                assert.ok(
                    block.every((value) => Number.isFinite(value)),
                    `${name}: ${street}`,
                );
            }
        }
    }
});

const berkeley = file('berkeley.json').streets;
const blocks = (street: string): Block[] => {
    const found = berkeley[street];
    assert.ok(found, street);
    return found;
};

test("Berkeley's 2500 block of Hillegass Avenue starts at Dwight Way", () => {
    const [dwight, ...more] = corners(blocks('Hillegass Ave'), blocks('Dwight Way'));
    assert.ok(dwight && more.length === 0);
    const found = house(blocks('Hillegass Ave'), 2500);
    assert.ok(found?.exact === true);
    assert.ok(metres(found.at, dwight) < 20, `${String(metres(found.at, dwight))} m`);
    // The 2700 block is two blocks south: Berkeley's blocks there are about 200 m.
    const south = house(blocks('Hillegass Ave'), 2700);
    assert.ok(south && south.at[1] < found.at[1] && metres(south.at, found.at) > 300);
});

test('a corner the historic lines met at is on those lines', () => {
    const records = readRecords();
    const read = networkOf(readMap(), records.services);
    const called = allCalled(records);
    const [corner] = corners(blocks('College Ave'), blocks('Dwight Way'));
    assert.ok(corner);
    const six = servicesNear(read, corner, called).find((service) => service.id === 'key-6');
    assert.ok(six && six.metres < 15, `${String(six?.metres)} m`);
    // Hillegass Avenue had no rails, and College Avenue's are two blocks east of it.
    const [quiet] = corners(blocks('Hillegass Ave'), blocks('Derby St'));
    assert.ok(quiet);
    const [nearest] = servicesNear(read, quiet, called);
    assert.ok(nearest && nearest.metres > 100 && nearest.metres < 500, `${String(nearest?.metres)} m`);
});

test('a street is suggested by how it starts, then by a later word, eight at most', () => {
    const names = ['Alcatraz Ave', 'Park Blvd', 'San Pablo Ave', 'South Park Dr'];
    assert.deepEqual(suggestions(names, ' PARK'), ['Park Blvd', 'South Park Dr']);
    assert.deepEqual(suggestions(names, ''), []);
    assert.equal(
        suggestions(
            Array.from({ length: 20 }, (_, at) => `Oak ${String(at)}`),
            'oak',
        ).length,
        8,
    );
});
