// The notes' test: a page's claims are numbered once each, in the order cited. Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Claim } from '../../built/schemas/claim.d.ts';
import { noteBook } from './notes.ts';
import { sourcesOf, stopAfter } from './sources.ts';

const sources = sourcesOf([
    {
        id: 'a-paper',
        type: 'newspaper',
        primary: true,
        title: 'A Paper',
        creator: 'A Paper',
        url: 'https://example.org/',
        rights: { reason: 'published before 1931', evidence: 'Its date.' },
    },
]);
const claim = (name: string, more: Partial<Claim>): Claim => ({
    id: `a-paper/${name}`,
    source: 'a-paper',
    url: `https://example.org/${name}`,
    ...more,
});
const claims = new Map(
    [
        claim('opened', { quote: 'The cars began to run.', medium: 'scan', locator: 'page 3' }),
        claim('closed', { quote: 'The cars have stoped.', medium: 'OCR text' }),
        claim('map', { statement: 'It draws a line.' }),
        { ...claim('bare', {}), url: 'https://example.org/issue' },
        { ...claim('bare-again', {}), url: 'https://example.org/issue' },
    ].map((one) => [one.id, one]),
);
const book = () => noteBook(claims, sources, 'a record');

test('a claim is numbered where it is first cited, and keeps its number', () => {
    const notes = book();
    assert.deepEqual(notes.cite(['a-paper/opened', 'a-paper/map']), [
        { n: 1, first: true },
        { n: 2, first: true },
    ]);
    assert.deepEqual(notes.cite(['a-paper/closed', 'a-paper/opened']), [
        { n: 1, first: false },
        { n: 3, first: true },
    ]);
    assert.deepEqual(
        notes.notes.map((note) => [
            note.n,
            ...note.says.flatMap((said) => [said.words, said.quoted, said.machineRead]),
            note.locator,
        ]),
        [
            [1, 'The cars began to run.', true, false, 'page 3'],
            [2, 'It draws a line.', false, false, undefined],
            [3, 'The cars have stoped.', true, true, undefined],
        ],
    );
    assert.throws(() => notes.cite(['a-paper/none']), /a record rests on the claim a-paper\/none/v);
});

test('two claims with no words that were read in one place are one note', () => {
    const notes = book();
    assert.deepEqual(notes.cite(['a-paper/bare', 'a-paper/bare-again']), [{ n: 1, first: true }]);
    assert.deepEqual(notes.cite(['a-paper/bare-again']), [{ n: 1, first: false }]);
    assert.equal(notes.notes.length, 1);
});

test('what carries no number is listed by name, once, and a numbered note is left as it is', () => {
    const notes = book();
    notes.cite(['a-paper/opened']);
    notes.list(['a-paper/opened', 'a-paper/map'], 'Where it ran');
    notes.list(['a-paper/map', 'a-paper/closed'], 'Who ran it');
    assert.deepEqual(
        notes.notes.map((note) => note.about),
        [undefined, 'Where it ran, and who ran it', 'Who ran it'],
    );
    assert.deepEqual([...notes.cited].toSorted(), ['a-paper/closed', 'a-paper/map', 'a-paper/opened']);
});

test('what is listed from one place is one note that says each thing', () => {
    const again = { ...claim('opened-again', { quote: 'A second car followed.', medium: 'scan', locator: 'page 3' }) };
    const both = noteBook(
        new Map([...claims, [again.id, { ...again, url: 'https://example.org/opened' }]]),
        sources,
        'a record',
    );
    both.list(['a-paper/opened', 'a-paper/opened-again', 'a-paper/map']);
    assert.deepEqual(
        both.notes.map((note) => note.says.map((said) => said.words)),
        [['The cars began to run.', 'A second car followed.'], ['It draws a line.']],
    );
});

test('a claim that says otherwise is marked after the fact\u{2019}s own, and its note says so', () => {
    const notes = book();
    assert.deepEqual(notes.cite(['a-paper/opened'], ['a-paper/closed']), [
        { n: 1, first: true },
        { n: 2, first: true },
    ]);
    assert.deepEqual(
        notes.notes.map((note) => note.otherwise),
        [false, true],
    );
});

test('a claim that one fact rests on and that says otherwise than another has a note of each kind', () => {
    const notes = book();
    notes.cite(['a-paper/opened'], ['a-paper/closed']);
    // The fact that rests on it gets a number of its own, and the note beside the first fact still says otherwise.
    assert.deepEqual(notes.cite(['a-paper/closed']), [{ n: 3, first: true }]);
    assert.deepEqual(
        notes.notes.map((note) => note.otherwise),
        [false, true, false],
    );
    // In the other order too: cited first as what a fact rests on, then as saying otherwise.
    assert.deepEqual(notes.cite([], ['a-paper/opened']), [{ n: 4, first: true }]);
    assert.equal(notes.notes[0]?.otherwise, false);
    assert.equal(notes.notes[3]?.otherwise, true);
    // Each keeps its number from then on.
    assert.deepEqual(notes.cite(['a-paper/closed'], ['a-paper/opened']), [
        { n: 3, first: false },
        { n: 4, first: false },
    ]);
});

test('a work cited again is cited by its author alone', () => {
    const works = sourcesOf([
        {
            id: 'a-history',
            type: 'book',
            primary: false,
            title: 'A History',
            creator: 'A. Writer',
            url: 'https://example.org/history',
            rights: { reason: 'published before 1931', evidence: 'Its date.' },
        },
        {
            id: 'another',
            type: 'book',
            primary: false,
            title: 'Another History',
            creator: 'A. Writer',
            url: 'https://example.org/another',
            rights: { reason: 'published before 1931', evidence: 'Its date.' },
        },
    ]);
    const said = (id: string): Claim => ({
        id,
        source: id.slice(0, id.indexOf('/')),
        url: 'https://example.org/read',
        quote: id,
    });
    const all = new Map(
        ['a-history/one', 'a-history/two', 'another/one', 'a-history/three'].map((id) => [id, said(id)]),
    );
    const notes = noteBook(all, works, 'a record');
    notes.cite(['a-history/one', 'a-history/two']);
    assert.deepEqual(
        notes.notes.map((note) => note.short),
        [undefined, 'A. Writer'],
    );
    // With two of the author's works on the page, the name alone no longer says which.
    notes.cite(['another/one', 'a-history/three']);
    assert.deepEqual(
        notes.notes.map((note) => note.short),
        [undefined, 'A. Writer', undefined, undefined],
    );
});

test('a claim that says otherwise than a fact with no number is listed after it, and says so', () => {
    const notes = book();
    notes.list(['a-paper/opened'], undefined, ['a-paper/closed']);
    assert.deepEqual(
        notes.notes.map((note) => [note.marked, note.otherwise]),
        [
            [false, false],
            [false, true],
        ],
    );
});

test('a note has the heading its claim was printed under, and what its link asks of a reader', () => {
    const read = claim('headed', {
        quote: 'Regular trips began.',
        headline: 'Cars to North Berkeley',
        access: 'subscription',
    });
    const notes = noteBook(new Map([[read.id, read], ...claims]), sources, 'a record');
    notes.cite([read.id, 'a-paper/opened']);
    assert.deepEqual(
        notes.notes.map((note) => [note.citation.headline, note.access]),
        [
            ['Cars to North Berkeley', 'subscription'],
            [undefined, undefined],
        ],
    );
});

test('two items read on one page under different headings are two notes', () => {
    const first = claim('first', { quote: 'One.', headline: 'First Car Today', locator: 'page 1' });
    const second = claim('second', { quote: 'Two.', headline: 'Waiting for Power', locator: 'page 1' });
    const same = claim('same', { quote: 'Three.', headline: 'First Car Today', locator: 'page 1' });
    const page = [first, second, same].map((one): [string, Claim] => [
        one.id,
        { ...one, url: 'https://example.org/page' },
    ]);
    const notes = noteBook(new Map(page), sources, 'a record');
    notes.list([first.id, second.id, same.id]);
    assert.deepEqual(
        notes.notes.map((note) => [note.citation.headline, ...note.says.map((said) => said.words)]),
        [
            ['First Car Today', 'One.', 'Three.'],
            ['Waiting for Power', 'Two.'],
        ],
    );
});

test('a title or a headline ends in a comma where more follows, and keeps a mark of its own', () => {
    assert.equal(stopAfter('Cars to North Berkeley', true), ',');
    assert.equal(stopAfter('Cars to North Berkeley', false), '.');
    assert.equal(stopAfter('Will the Cars Run?', true), '');
    assert.equal(stopAfter('Key Route Inc.', true), '');
});
