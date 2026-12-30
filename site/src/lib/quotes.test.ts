import assert from 'node:assert/strict';
import { test } from 'node:test';
import { curled, curlyQuotes } from './quotes.ts';

void test('an apostrophe inside or after a word closes', () => {
    assert.equal(curlyQuotes("the East Bay's trams"), 'the East Bay\u{2019}s trams');
    assert.equal(curlyQuotes("several companies' lines"), 'several companies\u{2019} lines');
});

void test('double marks open before a word and close after it', () => {
    assert.equal(curlyQuotes('Francis "Borax" Smith'), 'Francis \u{201C}Borax\u{201D} Smith');
    assert.equal(curlyQuotes('"Trestle Glen", full'), '\u{201C}Trestle Glen\u{201D}, full');
    assert.equal(curlyQuotes('(George, "Buses")'), '(George, \u{201C}Buses\u{201D})');
});

void test('single marks round words open and close, and one inside double marks opens', () => {
    assert.equal(curlyQuotes("the 'red trains' ran"), 'the \u{2018}red trains\u{2019} ran');
    assert.equal(curlyQuotes('"\'Red\' cars"'), '\u{201C}\u{2018}Red\u{2019} cars\u{201D}');
});

void test('marks already curly stay as they are', () => {
    assert.equal(curlyQuotes('Oakland\u{2019}s old station'), 'Oakland\u{2019}s old station');
});

void test('markup and addresses are left alone', () => {
    assert.equal(curlyQuotes('<svg class="map"></svg>'), '<svg class="map"></svg>');
    assert.equal(curlyQuotes("https://example.org/wiki/Smith's"), "https://example.org/wiki/Smith's");
    assert.equal(curlyQuotes("/towns/o'brien"), "/towns/o'brien");
});

void test('curled() reaches every text of what a page returns, and nothing else', () => {
    const lit = new Set(["a'b"]);
    const data = { "it's": ["Bay's", { deep: 'the "Key"', count: 3, none: undefined }], lit };
    assert.deepEqual(curled(data), {
        "it's": ['Bay\u{2019}s', { deep: 'the \u{201C}Key\u{201D}', count: 3, none: undefined }],
        lit,
    });
});
