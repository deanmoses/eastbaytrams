import assert from 'node:assert/strict';
import { test } from 'node:test';
import { described, listed, titled } from './head.ts';

test('a title names the site after it, however long it is, and is never cut', () => {
    assert.equal(titled('The trams of Berkeley'), 'The trams of Berkeley · East Bay Trams');
    const long = 'Why does Oakland’s old 16th Street station have platforms upstairs?';
    assert.equal(titled(long), `${long} · East Bay Trams`);
});

test('a description keeps whole sentences and leaves out one that does not fit', () => {
    const long = `${'A sentence of some length. '.repeat(5)}The end.`.split(/(?<=\.) /v);
    assert.equal(described(['One.', 'Two.']), 'One. Two.');
    assert.ok(described([...long, 'x'.repeat(200), 'Last.']).endsWith('The end. Last.'));
    assert.ok(described(['word '.repeat(60)]).length <= 160);
    assert.ok(described(['word '.repeat(60)]).endsWith('word\u{2026}'));
});

test('a list names what fits and counts the rest', () => {
    const streets = ['Broadway', 'College Avenue', 'Bancroft Way', 'Fulton Street'];
    assert.equal(listed(streets, 200, 'streets'), 'Broadway, College Avenue, Bancroft Way, and Fulton Street');
    assert.equal(listed(streets, 45, 'streets'), 'Broadway, College Avenue, and 2 more streets');
    assert.equal(listed(streets, 5, 'streets'), '4 streets');
});
