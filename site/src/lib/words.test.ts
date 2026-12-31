// Checks the words the history pages make from the records: run by `npm test`.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { counted, inWords, joiner, lengthWords, milesOf, numbered, spelled, yearWords, yearsRan } from './words.ts';

test('a count is in words where it is small or begins a sentence', () => {
    assert.equal(spelled(41), 'forty-one');
    assert.equal(spelled(100), '100');
    assert.equal(counted(12, 'tram line'), 'twelve tram lines');
    assert.equal(counted(24, 'tram line'), '24 tram lines');
    assert.equal(counted(24, 'tram line', 'tram lines', true), 'twenty-four tram lines');
    assert.equal(counted(1, 'train line'), 'one train line');
});

test('the years a line ran say which of them was not found', () => {
    assert.equal(yearsRan({ opened: '1909', closed: '1938' }), '1909–1938');
    assert.equal(yearsRan({ opened: '1909', closed: undefined }), 'from 1909');
    assert.equal(yearsRan({ opened: undefined, closed: '1938' }), 'until 1938');
    assert.equal(yearsRan({ opened: undefined, closed: undefined }), '');
});

test('a date cut to its year keeps the words that go with it', () => {
    assert.equal(yearWords({ date: '1948-11-27', when: inWords('1948-11-27') }), '1948');
    assert.equal(yearWords({ date: '1905', when: inWords('1905', 'by') }), 'by 1905');
});

test('a list of links is joined as a sentence joins it', () => {
    const joined = (items: string[]): string => items.map((item, at) => item + joiner(items.length, at)).join('');
    assert.equal(joined(['Oakland']), 'Oakland');
    assert.equal(joined(['Oakland', 'Berkeley']), 'Oakland and Berkeley');
    assert.equal(joined(['Oakland', 'Berkeley', 'Albany']), 'Oakland, Berkeley, and Albany');
});

test('only a numbered tram has its number over its name', () => {
    const heading = 'Route 1, the Hayward to Richmond line';
    assert.deepEqual(numbered({ type: 'tram', number: '1', title: 'Hayward to Richmond' }, heading), {
        route: '1',
        line: 'The Hayward to Richmond line',
    });
    // A train's letter is no route number, and a line with no page keeps the name it is given.
    assert.deepEqual(numbered({ type: 'train', number: 'F', title: 'Berkeley' }, 'The Berkeley line'), {
        route: undefined,
        line: 'The Berkeley line',
    });
    assert.deepEqual(numbered(undefined, '16th Street'), { route: undefined, line: '16th Street' });
});

test('a length too short for a tenth of a mile says so', () => {
    assert.equal(milesOf(1609.344), '1.0');
    assert.equal(milesOf(50), 'under 0.1');
    assert.equal(lengthWords(1609.344), '1.0 miles');
    assert.equal(lengthWords(65), 'about 200 feet');
    assert.equal(lengthWords(5), 'about 50 feet');
});
