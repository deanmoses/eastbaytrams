// The test of the sentences on a town's page. Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { StreetHere, TownPage, TrainHere, TramHere } from './types.ts';
import { alongOf, descriptionOf, eraOf, scaleOf, trainsOf } from './wording.ts';

const tram: TramHere = { slug: 'a', heading: 'A', route: undefined, line: 'A', numbered: false, metres: 1609.344 };
const train: TrainHere = { name: 'B', slug: 'b', kind: 'key', metres: 1609.344 };
const street = (name: string): StreetHere => ({ name, metres: 100, kinds: ['tram'], lines: [], formerly: [] });
const dated = (date: string, when: string) => ({ date, when, label: undefined, what: '', marks: [] });

/** A made-up town with one tram line on one street. */
const town: TownPage = {
    name: 'Albany',
    type: 'city',
    slug: 'albany',
    heading: 'The trams of Albany',
    first: dated('1892-05-07', 'May 7, 1892'),
    last: dated('1938', '1938'),
    story: [],
    trams: [tram],
    trains: [],
    streets: [street('Main Street')],
    metres: { tram: 1609.344, train: 0 },
    neighbors: [],
    lit: { ids: [] },
    frame: undefined,
    notes: [],
    works: [],
};

test('the opening counts the years, and calls a town with one line a tram town', () => {
    assert.equal(eraOf(town), 'For 46 years, from 1892 to 1938, Albany was a tram town.');
    assert.equal(eraOf({ ...town, last: undefined, trams: [tram, tram] }), 'Albany was a city of trams.');
});

test('a place that is no city is never called a city, however many lines it had', () => {
    const place: TownPage = { ...town, type: 'unincorporated', last: undefined, trams: [tram, tram] };
    assert.equal(eraOf(place), 'Albany was a tram town.');
});

test('a length too short for a tenth of a mile is told in feet', () => {
    const short = { ...town, metres: { tram: 65, train: 0 } };
    assert.equal(descriptionOf(short).startsWith('Yes. Trams ran along about 200 feet of Albany'), true);
});

test('a first tram known only by a day gives no count of years', () => {
    const first = dated('1908', 'by 1908');
    assert.equal(eraOf({ ...town, first }), 'By 1908 Albany was a tram town, and it stayed one until 1938.');
});

test('a first tram dated about a month counts its years, and one dated about a year counts about as many', () => {
    const month = dated('1912-06', 'about June 1912');
    assert.equal(eraOf({ ...town, first: month }), 'For 26 years, from 1912 to 1938, Albany was a tram town.');
    const year = dated('1912', 'about 1912');
    assert.equal(eraOf({ ...town, first: year }), 'For about 26 years, from 1912 to 1938, Albany was a tram town.');
});

test('a town with no tram line says so', () => {
    const none = { ...town, trams: [], metres: { tram: 0, train: 0 } };
    assert.equal(eraOf(none), 'No tram line is drawn inside Albany\u{2019}s limits of today.');
    assert.equal(descriptionOf(none).startsWith('No tram line'), true);
    assert.equal(descriptionOf(town).startsWith('Yes. Trams ran along 1.0 miles'), true);
});

test('one or two streets are named, and more are not', () => {
    assert.equal(alongOf(town), ' along Main Street');
    assert.equal(alongOf({ ...town, streets: ['A', 'B', 'C'].map((name) => street(name)) }), '');
});

test('the lines are counted in a sentence', () => {
    assert.equal(trainsOf(town), undefined);
    assert.equal(trainsOf({ ...town, trains: [train] }), 'One train line served the town as well.');
    assert.equal(
        scaleOf({ ...town, trams: [tram, tram], trains: [train] }),
        'Two tram lines and one train line carried passengers over one of the town\u{2019}s streets.',
    );
});
