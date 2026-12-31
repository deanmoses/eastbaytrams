// The map drawing's test: every line in the built map file is drawn.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readMap, readRecords } from '../rail/read-records.ts';
import {
    baseDrawing,
    baseIn,
    chains,
    clearCorner,
    drawing,
    isStretch,
    projection,
    strands,
    waterPath,
} from './drawing.ts';
import { networkOf } from './network.ts';
import type { Base, End, Frame, Picture, Water } from './types.ts';

const data = new URL('../../../../maps/network/', import.meta.url);
/** A file of maps/network/. src/lib/map/types.ts says which file has which type. */
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, data), 'utf8'));

const network = networkOf(readMap(), readRecords().services);
const stretches = network.features.filter((feature) => isStretch(feature));
const ends = network.features.filter((feature): feature is End => !isStretch(feature));
const view = projection((read('labels.json') as Picture).frame, 1200);
/** Whether a service of a kind rode a stretch, among these ids. */
const rode = (stretch: (typeof stretches)[number], kind: string, ids: string[]): boolean =>
    stretch.properties.services.some((service) => service.kind === kind && ids.includes(service.id));

test('every kind of line on every stretch of street is a strand, and each strand is in one chain', () => {
    const all = strands(network);
    assert.equal(
        all.length,
        stretches.reduce((count, stretch) => count + stretch.properties.kinds.length, 0),
    );
    const chained = chains(all).flat();
    assert.equal(chained.length, all.length);
    assert.equal(new Set(chained.map(({ strand }) => strand)).size, all.length);
});

test('a chain runs unbroken from strand to strand', () => {
    for (const chain of chains(strands(network))) {
        let reached: string | undefined;
        for (const { strand, reversed } of chain) {
            const points = reversed
                ? strand.stretch.geometry.coordinates.toReversed()
                : strand.stretch.geometry.coordinates;
            if (reached !== undefined) assert.equal(points[0]?.join(','), reached, strand.stretch.properties.street);
            reached = points.at(-1)?.join(',');
        }
    }
});

test('the lines of a shared stretch are drawn apart, and those of any other down the middle', () => {
    const all = strands(network);
    for (const stretch of stretches) {
        const offsets = all.filter((strand) => strand.stretch === stretch).map((strand) => strand.offset);
        assert.equal(new Set(offsets).size, stretch.properties.kinds.length, stretch.properties.street);
        if (offsets.length === 1) assert.deepEqual(offsets, [0], stretch.properties.street);
    }
    const shared = stretches.find((stretch) => stretch.properties.kinds.length === 3);
    assert.ok(shared, 'no stretch carries all three kinds');
    const offsets = all.filter((strand) => strand.stretch === shared).map((strand) => strand.offset);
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

test('the routes of 1932 are tram lines alone, and no more of them than a service rode by a dated routing', () => {
    const all = strands(network, { routed: true });
    assert.ok(all.length > 0);
    assert.ok(all.every((strand) => strand.kind === 'tram' && strand.offset === 0));
    const routed = stretches.filter((stretch) =>
        stretch.properties.services.some((service) => service.when !== undefined),
    );
    assert.ok(routed.length < stretches.length);
    assert.equal(all.length, routed.length);
    assert.ok(drawing(network, view, { routed: true }).dots.length > 0);
});

test('a date finds the kinds a source of it shows, and those a service rode on it', () => {
    const shown = (date: string) =>
        stretches.reduce(
            (count, stretch) =>
                count +
                stretch.properties.kinds.filter(
                    (kind) =>
                        stretch.properties.evidence.some(
                            (claim) => claim.kind === kind && claim.asOf?.startsWith(date) === true,
                        ) ||
                        stretch.properties.services.some(
                            (service) => service.kind === kind && service.when?.startsWith(date) === true,
                        ),
                ).length,
            0,
        );
    for (const date of ['1911', '1932']) {
        const all = strands(network, { date });
        assert.ok(all.length > 0 && all.length < strands(network).length, date);
        assert.equal(all.length, shown(date), date);
    }
    // The map of 1911 shows trams and both companies' trains, so some of its streets are shared.
    assert.ok(strands(network, { date: '1911' }).some((strand) => strand.offset !== 0));
    // Every route whose routing is of 1932 rode its streets that year. A line closed earlier, as Ashby Avenue's
    // in 1928, has a routing of its own day.
    const routed = new Set(
        strands(network, { routed: true })
            .filter((strand) =>
                strand.stretch.properties.services.some(
                    (service) => service.kind === 'tram' && service.when?.startsWith('1932') === true,
                ),
            )
            .map((strand) => strand.stretch),
    );
    assert.ok(routed.size > 0);
    const dated = new Set(strands(network, { date: '1932', kinds: ['tram'] }).map((strand) => strand.stretch));
    assert.ok([...routed].every((stretch) => dated.has(stretch)));
});

test('a train line is found by its id, and on a shared street it is that line alone', () => {
    const id = 'key-berkeley';
    const on = stretches.filter((stretch) => rode(stretch, 'key', [id]));
    assert.ok(on.length > 0, `no stretch is on ${id}`);
    assert.ok(on.some((stretch) => stretch.properties.kinds.length > 1));
    const found = strands(network, { ids: [id] });
    assert.equal(found.length, on.length);
    assert.ok(found.every((strand) => strand.kind === 'key'));
});

test('a route is found by its id', () => {
    const id = 'key-6';
    const on = stretches.filter((stretch) => rode(stretch, 'tram', [id]));
    assert.ok(on.length > 0, `no stretch is on ${id}`);
    assert.equal(strands(network, { ids: [id] }).length, on.length);
});

test('a town is found by its name, and its lines are those the file puts in it', () => {
    const inTown = stretches.filter((stretch) => stretch.properties.town === 'Berkeley');
    assert.ok(inTown.length > 0, 'no stretch is in Berkeley');
    const found = strands(network, { towns: ['Berkeley'] });
    assert.deepEqual(new Set(found.map((strand) => strand.stretch)), new Set(inTown));
});

test('lighting a route leaves every line drawn, some of them faint', () => {
    const lit = { ids: ['key-6'] };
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

test('every service is a shape of its own, for a link or to show alone', () => {
    const { ways } = drawing(network, view);
    const ids = new Set(stretches.flatMap((stretch) => stretch.properties.services.map((service) => service.id)));
    assert.deepEqual(new Set(ways.map((way) => way.id)), ids);
    assert.equal(ways.length, ids.size);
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
        landmarks: [{ name: 'Campus', kind: 'point', at: [-122.26, 37.87], within: 18, source: 'made-up' }],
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

test('open land that lies all round a frame is kept, and drawn with the holes in it', () => {
    const hills: Base['landmarks'][number] = {
        kind: 'green',
        source: 'made-up',
        ring: [
            [-122.4, 37.8],
            [-122.1, 37.8],
            [-122.1, 38],
            [-122.4, 38],
            [-122.4, 37.8],
        ],
        holes: [
            [
                [-122.27, 37.86],
                [-122.27, 37.87],
                [-122.26, 37.87],
                [-122.26, 37.86],
                [-122.27, 37.86],
            ],
        ],
    };
    const frame: Frame = [-122.3, 37.85, -122.24, 37.89];
    const cut = baseIn({ streets: [], landmarks: [hills] }, frame);
    assert.equal(cut.landmarks.length, 1);
    assert.equal(baseDrawing(cut, projection(frame, 800)).areas.split('Z').length - 1, 2);
    // Built ground is drawn apart from the green, so that a map can fill it in another color.
    const campus = baseDrawing({ streets: [], landmarks: [{ ...hills, as: 'built' }] }, projection(frame, 800));
    assert.equal(campus.areas, '');
    assert.equal(campus.built.split('Z').length - 1, 2);
    assert.equal(baseIn({ streets: [], landmarks: [hills] }, [-121.9, 37.6, -121.8, 37.7]).landmarks.length, 0);
});

test('a ferry is named whole on the part of the drawing a reader sees, or not at all', () => {
    const frame: Frame = [-122.4, 37.78, -122.3, 37.83];
    const bay = projection(frame, 800);
    const ferries = (network.ferries ?? []).filter(
        (ferry) => ferry.lines.length === 2 && ferry.name.includes('San Francisco'),
    );
    assert.equal(ferries.length, 1);
    const named = (seen: [number, number, number, number]) =>
        baseDrawing({ streets: [], landmarks: [] }, bay, [], seen, ferries).names;
    const [whole] = named([0, 0, bay.width, bay.height]);
    assert.deepEqual(whole?.lines, ['Ferry to', 'San Francisco']);
    // The Key Route's ferry went there too, and the two share one name.
    const both = baseDrawing({ streets: [], landmarks: [] }, bay, [], undefined, network.ferries).names;
    assert.deepEqual(
        both.map((name) => name.lines),
        [['Ferry to', 'San Francisco']],
    );
    // With the west cut off the name slides toward the pier, and with only the pier in sight it is left out.
    const [slid] = named([300, 0, bay.width, bay.height]);
    assert.ok(slid && slid.at[0] > whole.at[0]);
    assert.deepEqual(named([600, 0, bay.width, bay.height]), []);
});

test('a list of ids lights the lines that any of those services rode, and no other', () => {
    // A numbered route and a service known only from its rails, which no numbered route rode.
    const ids = ['key-6', 'ot-spruce'];
    const lit = strands(network, undefined, { ids }).filter((strand) => strand.lit);
    const wanted = stretches.flatMap((stretch) => stretch.properties.kinds.filter((kind) => rode(stretch, kind, ids)));
    assert.ok(lit.some((strand) => rode(strand.stretch, 'tram', ['key-6'])));
    assert.ok(lit.some((strand) => rode(strand.stretch, 'tram', ['ot-spruce'])));
    assert.equal(lit.length, wanted.length);
    for (const strand of lit) assert.ok(rode(strand.stretch, strand.kind, ids), strand.stretch.properties.street);
});

test('a card about a place keeps off the place, by the chooser a line’s card uses', () => {
    const frame: Frame = [-122.3, 37.8, -122.2, 37.9];
    const share: [number, number] = [0.3, 0.3];
    // A place in a corner's box takes that corner out, and the card goes to the first of the rest that is clear.
    assert.notEqual(clearCorner(network, [-122.29, 37.89], frame, share), 'top-left');
    assert.notEqual(clearCorner(network, [-122.29, 37.81], frame, share), 'bottom-left');
    assert.equal(clearCorner(network, [-122.21, 37.81], frame, share), 'top-left');
});
