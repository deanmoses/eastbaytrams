// The map drawing's test, as docs/history-pages.md sets it: every line in the geometry file is drawn.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { baseDrawing, baseIn, chains, drawing, isLine, projection, strands, waterPath } from './drawing.ts';
import type { Base, End, Frame, Network, Picture, Selection, Water } from './types.ts';

const data = new URL('../../../../maps/network/', import.meta.url);
/** A file of maps/network/. src/lib/map/types.ts says which file has which type. */
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, data), 'utf8'));

const network = read('data/network.geojson') as Network;
const lines = network.features.filter((feature) => isLine(feature));
const ends = network.features.filter((feature): feature is End => !isLine(feature));
const view = projection((read('labels.json') as Picture).frame, 1200);

test('every kind of line on every stretch of street is a strand, and each strand is in one chain', () => {
    const all = strands(network);
    assert.equal(
        all.length,
        lines.reduce((count, line) => count + line.properties.kinds.length, 0),
    );
    const chained = chains(all).flat();
    assert.equal(chained.length, all.length);
    assert.equal(new Set(chained.map(({ strand }) => strand)).size, all.length);
});

test('a chain runs unbroken from strand to strand', () => {
    for (const chain of chains(strands(network))) {
        let reached: string | undefined;
        for (const { strand, reversed } of chain) {
            const points = reversed ? strand.line.geometry.coordinates.toReversed() : strand.line.geometry.coordinates;
            if (reached !== undefined) assert.equal(points[0]?.join(','), reached, strand.line.properties.street);
            reached = points.at(-1)?.join(',');
        }
    }
});

test('the lines of a shared stretch are drawn apart, and those of any other down the middle', () => {
    const all = strands(network);
    for (const line of lines) {
        const offsets = all.filter((strand) => strand.line === line).map((strand) => strand.offset);
        assert.equal(new Set(offsets).size, line.properties.kinds.length, line.properties.street);
        if (offsets.length === 1) assert.deepEqual(offsets, [0], line.properties.street);
    }
    const shared = lines.find((line) => line.properties.kinds.length === 3);
    assert.ok(shared, 'no stretch carries all three kinds');
    const offsets = all.filter((strand) => strand.line === shared).map((strand) => strand.offset);
    assert.equal(new Set(offsets).size, 3);
    assert.equal(
        offsets.reduce((sum, offset) => sum + offset, 0),
        0,
    );
});

test('the whole network draws every kind, with a dot at each end the file calls last', () => {
    const { lines: drawn, dots } = drawing(network, view);
    assert.deepEqual(
        drawn.map((line) => line.kind),
        ['sp', 'key', 'tram'],
    );
    for (const line of drawn) assert.match(line.d, /^(M[\-\d. ]+(L[\-\d. ]+)+)+$/v);
    assert.equal(dots.length, ends.filter((end) => end.properties.last === true).length);
});

test('the routes of 1932 are tram lines alone, and no more of them than have a route', () => {
    const both: Selection[] = [{ routes: 'all' }, { layers: ['routes'] }];
    for (const show of both) {
        const all = strands(network, show);
        assert.ok(all.length > 0);
        assert.ok(all.every((strand) => strand.kind === 'tram' && strand.offset === 0));
        assert.equal(all.length, lines.filter((line) => line.properties.routes).length);
        assert.ok(drawing(network, view, show).dots.length > 0);
    }
});

test('the track of about 1916 is each kind the track layer has a line of, on each of its stretches', () => {
    const all = strands(network, { layers: ['track'] });
    const track = lines.filter((line) => line.properties.layers.includes('track'));
    assert.ok(track.length > 0 && track.length < lines.length);
    assert.equal(
        all.length,
        track.reduce(
            (count, line) => count + new Set(line.properties.track_lines?.map((trackLine) => trackLine.kind)).size,
            0,
        ),
    );
    assert.ok(all.some((strand) => strand.offset !== 0));
});

test('a track line is found by its id, and on a shared street it is that line alone', () => {
    const id = 'key-berkeley';
    const on = lines.filter((line) => line.properties.track_lines?.some((trackLine) => trackLine.id === id) === true);
    assert.ok(on.length > 0, `no stretch is on ${id}`);
    assert.ok(on.some((line) => line.properties.kinds.length > 1));
    const found = strands(network, { track: [id] });
    assert.equal(found.length, on.length);
    assert.ok(found.every((strand) => strand.kind === 'key'));
});

test('a route is found by its id', () => {
    const id = 'key-6';
    const on = lines.filter((line) => line.properties.routes?.some((use) => use.id === id) === true);
    assert.ok(on.length > 0, `no stretch is on ${id}`);
    assert.equal(strands(network, { routes: [id] }).length, on.length);
});

test('a city is found by its name, and its lines are those the file puts in it', () => {
    const inTown = lines.filter((line) => line.properties.town === 'Berkeley');
    assert.ok(inTown.length > 0, 'no stretch is in Berkeley');
    const found = strands(network, { towns: ['Berkeley'] });
    assert.deepEqual(new Set(found.map((strand) => strand.line)), new Set(inTown));
});

test('lighting a route leaves every line drawn, some of them faint', () => {
    const lit = { routes: ['key-6'] };
    const all = strands(network, undefined, lit);
    assert.equal(all.length, strands(network).length);
    assert.ok(all.some((strand) => strand.lit));
    assert.ok(all.some((strand) => !strand.lit));
});

test('the water inside a frame is drawn', () => {
    assert.match(waterPath(read('data/water.json') as Water[], view), /^M.*Z$/v);
});

test('every label of a labels file is set by px or by at, never both, and follows a street only from at', () => {
    for (const file of ['labels.json', 'labels-1916.json']) {
        const picture = read(file);
        assert.ok(typeof picture === 'object' && picture !== null && 'labels' in picture, file);
        assert.ok(Array.isArray(picture.labels), file);
        for (const label of picture.labels as Record<string, unknown>[]) {
            const name = `${file}: ${String(label['text'])}`;
            assert.notEqual('px' in label, 'at' in label, name);
            if ('beside' in label || 'lift' in label) assert.ok('at' in label, name);
        }
    }
});

test('every route and every line of track is a shape of its own, for a link or to show alone', () => {
    const { ways } = drawing(network, view);
    const ids = new Set(
        lines.flatMap((line) => [
            ...(line.properties.routes ?? []).map((use) => use.id),
            ...(line.properties.track_lines ?? []).map((trackLine) => trackLine.id),
        ]),
    );
    assert.deepEqual(new Set(ways.map((way) => way.id)), ids);
    for (const way of ways) assert.match(way.d, /^(M[\-\d. ]+(L[\-\d. ]+)+)+$/v, way.id);
    // The Telegraph line has no branch, so its stretches join into one unbroken line.
    assert.equal(ways.find((way) => way.id === 'key-5')?.d.split('M').length, 2);
});

test("today's streets and landmarks are cut to a frame and drawn by class", () => {
    const base: Base = {
        streets: [
            {
                class: 'major',
                points: [
                    [-122.268, 37.86],
                    [-122.268, 37.88],
                ],
            },
            {
                class: 'minor',
                points: [
                    [-121.9, 37.6],
                    [-121.9, 37.61],
                ],
            },
        ],
        landmarks: [{ name: 'Campus', kind: 'point', at: [-122.26, 37.87], source: 'made-up' }],
    };
    const frame: Frame = [-122.3, 37.85, -122.24, 37.89];
    const cut = baseIn(base, frame);
    assert.deepEqual(
        cut.streets.map((street) => street.class),
        ['major'],
    );
    const drawn = baseDrawing(cut, projection(frame, 800));
    assert.match(drawn.streets.find((street) => street.class === 'major')?.d ?? '', /^M[\d. ]+L[\d. ]+$/v);
    assert.equal(drawn.streets.find((street) => street.class === 'minor')?.d, '');
    assert.deepEqual(
        drawn.names.map((place) => place.name),
        ['Campus'],
    );
});

test('a list of ids lights the lines of either layer that any of them ran on, and no other', () => {
    // A numbered route and a line of track no numbered route ran on: one from each layer.
    const ids = ['key-6', 'ot-spruce'];
    const lit = strands(network, undefined, { ids }).filter((strand) => strand.lit);
    const own = (line: (typeof lines)[number], kind: string): boolean =>
        (kind === 'tram' && (line.properties.routes ?? []).some((use) => ids.includes(use.id))) ||
        (line.properties.track_lines ?? []).some((trackLine) => trackLine.kind === kind && ids.includes(trackLine.id));
    const wanted = lines.flatMap((line) => line.properties.kinds.filter((kind) => own(line, kind)).map(() => line));
    assert.ok(lit.some((strand) => (strand.line.properties.routes ?? []).some((use) => use.id === 'key-6')));
    assert.ok(lit.some((strand) => (strand.line.properties.track_lines ?? []).some((each) => each.id === 'ot-spruce')));
    assert.equal(lit.length, wanted.length);
    for (const strand of lit) assert.ok(own(strand.line, strand.kind), strand.line.properties.street);
});
