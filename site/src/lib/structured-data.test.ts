import assert from 'node:assert/strict';
import { test } from 'node:test';
import { graphOf, structuredDataTag } from './structured-data.ts';

const picture = { url: 'https://eastbaytrams.org/share/traces/a.jpg', width: 1200, height: 630, alt: 'A card.' };

/** The `@type` of every node of a page's graph, in order. */
const types = (graph: object): string[] =>
    [...JSON.stringify(graph).matchAll(/\{"@type":"(?<type>[A-Za-z]+)","@id"/gv)].map(
        (found) => found.groups?.['type'] ?? '',
    );

test('a page of history is an article by the campaign, under its index, about its place', () => {
    const graph = graphOf({
        path: '/traces/a',
        kind: 'article',
        title: 'Why is A Street wide?',
        description: 'Trains ran down its middle.',
        trail: [{ name: 'Traces of the trams', path: '/traces' }],
        picture,
        about: { kind: 'place', name: 'A Street', town: 'Berkeley', point: [-122.27, 37.87] },
        photo: {
            url: 'https://photos.eastbaytrams.org/a-960.webp',
            width: 960,
            height: 640,
            title: 'A Street',
            alt: 'A wide street.',
            source: 'https://example.org/a',
            license: { url: 'https://creativecommons.org/licenses/by/2.0/', credit: 'AC Transit' },
        },
        modified: '2026-12-28',
        published: '2026-12-26',
    });
    assert.deepEqual(types(graph), [
        'WebSite',
        'Organization',
        'WebPage',
        'BreadcrumbList',
        'Article',
        'ImageObject',
        'ImageObject',
    ]);
    const text = JSON.stringify(graph);
    assert.ok(text.includes('"item":"https://eastbaytrams.org/traces"'));
    assert.ok(text.includes('"creditText":"AC Transit"'));
    assert.ok(text.includes('"datePublished":"2026-12-26","dateModified":"2026-12-28"'));
    // The credit names the photograph's holder, who may not have made it.
    assert.ok(!text.includes('"creator"'));
    // It names no person, and uses no type for pages where readers send in answers.
    assert.ok(!/Person|QAPage|FAQPage/v.test(text));
});

test('the front page says the site\u{2019}s names and has no trail; an index lists its pages; the lookup is a free tool', () => {
    const base = { title: 'T', description: 'D', trail: [], picture };
    const home = JSON.stringify(graphOf({ ...base, path: '/', kind: 'home' }));
    assert.ok(home.includes('San Francisco East Bay Trams') && !home.includes('BreadcrumbList'));
    const index = graphOf({
        ...base,
        path: '/towns',
        kind: 'collection',
        items: [{ name: 'Berkeley', path: '/towns/berkeley' }],
    });
    assert.ok(types(index).includes('CollectionPage'));
    assert.ok(JSON.stringify(index).includes('"url":"https://eastbaytrams.org/towns/berkeley"'));
    const tool = JSON.stringify(graphOf({ ...base, path: '/near', kind: 'tool' }));
    assert.ok(tool.includes('WebApplication') && tool.includes('"price":0') && !tool.includes('Rating'));
});

test('nothing in the data can end the script element', () => {
    assert.ok(!structuredDataTag({ name: '</script><b>' }).includes('</script><b>'));
});
