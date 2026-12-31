// The test of the arithmetic of the map a reader can move and zoom. Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { readMap, readRecords } from '../rail/read-records.ts';
import { allCalled } from '../rail/records.ts';
import { networkOf } from './network.ts';
import type { Frame, Landmark, Selection, Street } from './types.ts';
import { CLOSEST, fitting, frameOf, groundIn, lettered, lettering, moved, pinsOf, weightAt } from './zoom.ts';

const base = new URL('../../../../maps/base/data/', import.meta.url);
const streets = JSON.parse(readFileSync(new URL('streets.json', base), 'utf8')) as Street[];
const landmarks = JSON.parse(readFileSync(new URL('landmarks.json', base), 'utf8')) as Landmark[];
const records = readRecords();
const network = networkOf(readMap(), records.services);
const called = allCalled(records);

const WHOLE: Frame = [-122.4, 37.655, -122.062, 37.9605];
// Telegraph Avenue south of the university, in Berkeley.
const TELEGRAPH = { at: [-122.2585, 37.862] as [number, number], scale: 4 };

/** The lettering of a drawing 1000 by 700 px of what a reader is looking at. */
function letteringAt(looking: { at: [number, number]; scale: number }, lit?: Selection) {
    const frame = frameOf(looking, 1000, 700);
    const ground = groundIn(streets, landmarks, frame, looking.scale);
    return lettering(
        {
            network,
            streets: ground.streets,
            landmarks: ground.landmarks,
            given: [],
            called,
            lit,
            strong: lit !== undefined,
        },
        frame,
        1000,
        looking.scale,
    );
}

test('the look that fits a frame shows all of it, and no more than it must one way', () => {
    for (const [wide, tall] of [
        [1000, 700],
        [375, 750],
    ] as const) {
        const looking = fitting(WHOLE, wide, tall);
        const [west, south, east, north] = frameOf(looking, wide, tall);
        const slack = 1e-9;
        assert.ok(west <= WHOLE[0] + slack && east >= WHOLE[2] - slack, 'the frame is as wide as the bounds');
        assert.ok(south <= WHOLE[1] + slack && north >= WHOLE[3] - slack, 'the frame is as tall as the bounds');
        const snug = Math.abs(west - WHOLE[0]) < 1e-6 || Math.abs(south - WHOLE[1]) < 1e-6;
        assert.ok(snug, 'one way the frame is the bounds');
    }
});

test('a look moves by px, east and south, and is held to its bounds and its scales', () => {
    const start = fitting(WHOLE, 1000, 700);
    const east = moved(start, [100, 0], start.scale, WHOLE, start.scale);
    assert.ok(east.at[0] > start.at[0], 'a move east is a greater longitude');
    assert.equal(east.at[1], start.at[1]);
    const south = moved(start, [0, 100], start.scale, WHOLE, start.scale);
    assert.ok(south.at[1] < start.at[1], 'a move south is a lesser latitude');

    const far = moved(start, [1e6, -1e6], start.scale * 4, WHOLE, start.scale);
    assert.deepEqual(far.at, [WHOLE[2], WHOLE[3]], 'the middle of the map stays inside the bounds');
    assert.equal(far.scale, start.scale, 'no farther out than the whole');
    assert.equal(moved(start, [0, 0], 0.01, WHOLE, start.scale).scale, CLOSEST, 'no closer than the closest');
});

test('the lines are drawn heavier the closer the reader is, between half and twice their usual width', () => {
    assert.equal(weightAt(200), 0.5);
    assert.equal(weightAt(64), 0.5);
    assert.equal(weightAt(4), 2);
    assert.equal(weightAt(0.8), 2);
    const scales = [64, 32, 16, 8, 4];
    for (const [index, scale] of scales.entries()) {
        const closer = scales[index + 1];
        if (closer !== undefined) assert.ok(weightAt(closer) > weightAt(scale), `heavier at ${String(closer)} m`);
    }
});

test("today's side streets are drawn only close in, and a street that only crosses the frame is kept", () => {
    const whole = fitting(WHOLE, 1000, 700);
    const far = groundIn(streets, landmarks, frameOf(whole, 1000, 700), whole.scale);
    assert.ok(far.streets.length > 0);
    assert.ok(far.streets.every((street) => street.class !== 'minor'));
    assert.ok(far.landmarks.every((place) => place.kind === 'green' || !place.name.startsWith('Downtown ')));

    const close = groundIn(streets, landmarks, frameOf(TELEGRAPH, 1000, 700), TELEGRAPH.scale);
    assert.ok(close.streets.some((street) => street.class === 'minor'));

    // A landmark is drawn from its own level in, and not before.
    const names = (scale: number): string[] =>
        groundIn(streets, landmarks, WHOLE, scale).landmarks.flatMap((place) =>
            place.kind === 'green' ? [] : [place.name],
        );
    assert.ok(names(20).includes('Treasure Island'));
    // An island keeps its outline farther out than its name.
    assert.ok(!names(60).includes('Treasure Island'));
    assert.ok(!names(60).includes('Tilden Park'));
    assert.ok(!names(20).includes('Lake Merritt'));
    assert.ok(names(12).includes('Lake Merritt'));
    for (const place of landmarks) {
        if (place.kind === 'green') continue;
        const level = place.kind === 'area' ? (place.named ?? place.within) : place.within;
        assert.ok(!names(level).includes(place.name), `${place.name} at its level`);
        assert.ok(names(level * 0.99).includes(place.name), `${place.name} inside its level`);
    }

    // Open land has no level: the hills are green on a map of any scale.
    const green = (scale: number): number =>
        groundIn(streets, landmarks, WHOLE, scale).landmarks.filter((place) => place.kind === 'green').length;
    assert.ok(green(200) > 0);
    assert.equal(green(200), green(2));

    const straight: Street = {
        class: 'minor',
        name: 'Long St',
        points: [
            [-122.3, 37.862],
            [-122.2, 37.862],
        ],
    };
    const frame = frameOf({ ...TELEGRAPH, scale: 1 }, 1000, 700);
    assert.deepEqual(groundIn([straight], [], frame, 1).streets, [straight]);
});

test('a highway is lettered Hwy, and every other name as the base data has it', () => {
    assert.equal(lettered('Highway 24'), 'Hwy 24');
    assert.equal(lettered('I-580'), 'I-580');
    assert.equal(lettered('Highland Ave'), 'Highland Ave');
});

test('the whole network has no street lettering, and a neighborhood has its streets and its lines named', () => {
    assert.deepEqual(letteringAt(fitting(WHOLE, 1000, 700)), []);

    const labels = letteringAt(TELEGRAPH);
    const texts = labels.map((label) => label.text);
    assert.ok(texts.includes('Telegraph Ave'), 'a street that carried rails is named');
    assert.ok(texts.includes('5 Telegraph'), 'a tram line is named by its number and name');
    assert.ok(
        labels.some((label) => label.text === '5 Telegraph' && label.ink === 'line'),
        'in the trams\u{2019} color',
    );
    const rails = new Set(
        network.features.flatMap((feature) => ('street' in feature.properties ? feature.properties.street : [])),
    );
    assert.ok(
        texts.some((text) => !rails.has(text) && streets.some((street) => street.name === text)),
        'a street of today that carried none is named',
    );
});

test('lettering is set on the drawing, and the same words keep apart', () => {
    const labels = letteringAt(TELEGRAPH);
    assert.ok(labels.length > 20);
    for (const label of labels) {
        assert.ok(label.px !== undefined, `${label.text} is set by a spot on the drawing`);
        const [x, y] = label.px;
        assert.ok(x > -20 && x < 1020 && y > -20 && y < 720, `${label.text} is on the drawing`);
    }
    for (const [index, label] of labels.entries()) {
        for (const other of labels.slice(index + 1)) {
            if (other.text !== label.text || label.px === undefined || other.px === undefined) continue;
            const apart = Math.hypot(label.px[0] - other.px[0], label.px[1] - other.px[1]);
            assert.ok(apart > 200, `${label.text} is set twice ${String(Math.round(apart))} px apart`);
        }
    }
});

test("a page's own lines are named from farther out than the rest, and their streets larger", () => {
    const [college] = Object.entries(called).find(([, name]) => name.number === '6') ?? [];
    assert.ok(college !== undefined, 'route 6 is in the records');
    const far = { ...TELEGRAPH, scale: 12 };
    const plain = letteringAt(far);
    const own = letteringAt(far, { ids: [college] });
    assert.ok(plain.some((label) => label.text === '5 Telegraph'));
    assert.ok(
        own.every((label) => label.text !== '5 Telegraph'),
        'another line is not named this far out',
    );
    assert.ok(
        own.some((label) => label.ink === 'line' && label.text.startsWith('6')),
        'the page\u{2019}s own line is',
    );
    const street = own.find((label) => label.text === 'College Ave');
    assert.ok(street && street.size > (plain.find((label) => label.text === 'College Ave')?.size ?? 0));
});

test('a mark with a name is the page’s own dot, one with a card a link, and one with neither a plain dot', () => {
    const card = { id: 'trace-a-stair', href: '/traces/a-stair', heading: 'A stair', text: 'It is still there.' };
    assert.deepEqual(
        pinsOf([{ at: [-122.27, 37.87], name: 'A tunnel' }, { at: [-122.28, 37.88], card }, { at: [-122.29, 37.89] }]),
        [
            { at: [-122.27, 37.87], main: true },
            { at: [-122.28, 37.88], link: { id: 'trace-a-stair', href: '/traces/a-stair', label: 'A stair' } },
            { at: [-122.29, 37.89] },
        ],
    );
});
