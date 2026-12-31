// The test of a page's copy: each passage has the numbers of its notes, in the order the copy is read. Run with
// `npm test` in site/.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Claim } from '../../built/schemas/claim.d.ts';
import { noteBook } from './notes.ts';
import { datedOf, proseOf, wordsOf, worksOf } from './prose.ts';
import { sourcesOf } from './sources.ts';

const source = (id: string) => ({
    id,
    type: 'newspaper' as const,
    primary: true,
    title: id,
    creator: id,
    url: `https://example.org/${id}`,
    rights: { reason: 'published before 1931' as const, evidence: 'Its date.' },
});
const sources = sourcesOf([source('a-paper'), source('a-map')]);
const claim = (name: string): [string, Claim] => [
    `a-paper/${name}`,
    { id: `a-paper/${name}`, source: 'a-paper', url: `https://example.org/a-paper/${name}`, quote: name },
];
const book = () => noteBook(new Map([claim('opened'), claim('closed'), claim('later')]), sources, 'a record');

test('a passage has the numbers of its notes, and words of our own have none', () => {
    const notes = book();
    const prose = proseOf(
        notes,
        [
            [
                { text: 'It opened.', basis: { claims: ['a-paper/opened'] } },
                { text: 'The day it shut was not found.' },
                {
                    text: 'It closed.',
                    basis: { claims: ['a-paper/closed'], against: ['a-paper/later'], reasoning: 'One against one.' },
                },
            ],
        ],
        new Map(),
    );
    assert.deepEqual(
        prose.map((paragraph) => paragraph.map((passage) => passage.marks.map((mark) => mark.n))),
        [[[1], [], [2, 3]]],
    );
    assert.equal(wordsOf(prose[0] ?? []), 'It opened. The day it shut was not found. It closed.');
    assert.equal(notes.notes[2]?.otherwise, true);
});

test('a dated fact has its date in words and its notes', () => {
    const notes = book();
    const cut = datedOf(notes, {
        date: 'by 1904-07',
        what: 'It opened.',
        basis: { claims: ['a-paper/opened'] },
    });
    assert.deepEqual([cut.when, cut.marks], ['by July 1904', [{ n: 1, first: true }]]);
});

test('the works under the notes are each named once, and never one a note cites', () => {
    const notes = book();
    notes.cite(['a-paper/opened']);
    assert.deepEqual(
        worksOf(notes, sources, ['a-paper', 'a-map', 'a-map']).map((work) => work.url),
        ['https://example.org/a-map'],
    );
});

test('a passage has its links, and its words alone for where no link can go', () => {
    const links = new Map([['company:hill-line', '/companies/hill-line']]);
    const written = [
        [{ text: 'The [Hill Line](company:hill-line)\'s cars, in a ["map"](https://example.org/map) of 1911.' }],
    ];
    const [[passage] = []] = proseOf(book(), written, links);
    assert.ok(passage);
    assert.equal(passage.text, 'The Hill Line\u{2019}s cars, in a \u{201C}map\u{201D} of 1911.');
    assert.deepEqual(passage.runs, [
        { text: 'The ' },
        { text: 'Hill Line', href: '/companies/hill-line' },
        { text: '\u{2019}s cars, in a ' },
        { text: '\u{201C}map\u{201D}', href: 'https://example.org/map' },
        { text: ' of 1911.' },
    ]);
    assert.throws(
        () => proseOf(book(), [[{ text: 'The [Dale Line](company:dale-line).' }]], links),
        /a record: .*no record/v,
    );
});
