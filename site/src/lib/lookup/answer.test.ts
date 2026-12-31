// The test of street lookup's words. Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Kind } from '../map/types.ts';
import { far, linesNear, minutes } from './answer.ts';

const lines = (kind: Kind, count: number) => Array.from({ length: count }, () => ({ kind }));

test('a distance is in feet up to a tenth of a mile, then in miles', () => {
    assert.equal(far(10), 'on the street itself');
    assert.equal(far(60), '200 feet');
    assert.equal(far(800), '0.5 miles');
});

test('a walk is never no minutes', () => {
    assert.equal(minutes(5), 1);
    assert.equal(minutes(800), 10);
});

test('the lines near are counted by kind, and the first count opens the sentence as a word', () => {
    assert.equal(linesNear(lines('tram', 1)), 'One tram line');
    assert.equal(
        linesNear([...lines('sp', 1), ...lines('tram', 2)]),
        'Two tram lines and 1 Southern Pacific train line',
    );
    assert.equal(
        linesNear([...lines('tram', 13), ...lines('key', 2), ...lines('sp', 1)]),
        '13 tram lines, 2 Key Route train lines, and 1 Southern Pacific train line',
    );
});
