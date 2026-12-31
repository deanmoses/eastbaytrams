// The test of the sentences on a service's page. Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { alongOf, eraOf, layOf, otherNamesOf, unsureOf, yearsOf } from './wording.ts';

const opened = { label: 'Opened', when: '1909', date: '1909-05-01' };
const closed = { label: 'Closed', when: '1938', date: '1938-02-01' };

test('the years are both, or the one that is known', () => {
    assert.equal(yearsOf({ span: [opened, closed] }), '1909 \u{2013} 1938');
    assert.equal(yearsOf({ span: [opened] }), 'From 1909');
    assert.equal(yearsOf({ span: [closed] }), 'Until 1938');
    assert.equal(yearsOf({ span: [] }), undefined);
});

test('the opening says how long it ran, and a train line\u{2019}s has its trains as the subject', () => {
    const tram = { type: 'tram', heading: 'Route 4, the Shattuck Avenue line' } as const;
    const train = { type: 'train', heading: 'The Berkeley line' } as const;
    assert.equal(
        eraOf({ ...tram, span: [opened, closed] }),
        'For 29 years, from 1909 to 1938, Route 4, the Shattuck Avenue line, carried passengers',
    );
    assert.equal(eraOf({ ...train, span: [closed] }), 'Until 1938, the trains of the Berkeley line carried passengers');
    assert.equal(eraOf({ ...train, span: [] }), 'The trains of the Berkeley line carried passengers');
});

test('the longest three streets are named, and the rest counted', () => {
    const streets = ['A', 'B', 'C', 'D', 'E'].map((name, at) => ({ name, metres: 100 * (at + 1) }));
    assert.equal(alongOf({ type: 'tram', streets }), 'Its trams ran along E, D, C, and two other streets.');
    assert.equal(alongOf({ type: 'train', streets: streets.slice(0, 2) }), 'They ran along B and A.');
    assert.equal(alongOf({ type: 'tram', streets: streets.slice(0, 4) }), 'Its trams ran along D, C, B, and A.');
    assert.equal(alongOf({ type: 'tram', streets: [] }), '');
});

test('rails with no route say how long they were and where they ended, as far as is known', () => {
    const rails = { type: 'tram', drawn: 'all', metres: 3218.688 } as const;
    assert.equal(layOf({ ...rails, ends: ['A', 'B'] }), ' for 2.0 miles between A and B');
    assert.equal(layOf({ ...rails, drawn: 'part', ends: ['A'] }), ' for 2.0 miles, as far as it is drawn, to A');
    assert.equal(layOf({ ...rails, metres: 0, ends: [] }), '');
});

test('a letter is told as a later name, with the bus that still carries it', () => {
    const otherNames = [{ name: 'F' }];
    const bus = { route: 'F', operator: 'AC Transit', main: 'Adeline Street' };
    assert.equal(otherNamesOf({ otherNames, buses: [] }), 'It was later known as the F line.');
    assert.equal(
        otherNamesOf({ otherNames, buses: [bus] }),
        'It was later known as the F line, the letter today\u{2019}s AC Transit F bus still carries.',
    );
});

test('a street says what is not read outright, the rails before the service', () => {
    assert.equal(unsureOf({ rails: 'guessed', rode: 'inferred' }, 'route'), 'Rails a guess');
    assert.equal(unsureOf({ rails: undefined, rode: 'inferred' }, 'route'), 'Route inferred');
    assert.equal(unsureOf({ rails: undefined, rode: undefined }, 'line'), '');
});
