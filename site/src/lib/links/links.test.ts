// The test of the links in a page's copy: what is a link, where it leads, and what is refused. Run with `npm test`
// in site/.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { NEIGHBORHOODS_LIVE } from '../neighborhoods/live.ts';
import { readAddresses } from '../rail/read-records.ts';
import { PAGES, addressesOf, faultsOf, partsOf, plainOf } from './links.ts';

const addresses = addressesOf({
    service: [{ id: 'hill-1', page: { slug: '1-hill' } }, { id: 'known-from-rails' }],
    company: [{ id: 'hill-line', page: { slug: 'hill-line' } }],
    town: [{ id: 'dale', page: { slug: 'dale' } }],
    trace: [{ id: 'old-barn', page: { slug: 'why-is-the-barn-there' } }],
    neighborhood: [{ id: 'millbrae', page: { slug: 'millbrae' } }],
});

test('a record with a page has an address under its kind, and one with none has no address', () => {
    assert.deepEqual(
        [...addresses],
        [
            ['service:hill-1', '/services/1-hill'],
            ['company:hill-line', '/companies/hill-line'],
            ['town:dale', '/towns/dale'],
            ['trace:old-barn', '/traces/why-is-the-barn-there'],
            // A neighborhood's page has an address only once the neighborhoods' pages are published.
            ...(NEIGHBORHOODS_LIVE ? [['neighborhood:millbrae', '/neighborhoods/millbrae']] : []),
            ['page:streetcar-suburbs', '/streetcar-suburbs'],
        ],
    );
});

test('a text is cut at its links, and its words alone are what is left', () => {
    const text = 'The [1](service:hill-1) ran to [Dale](town:dale).';
    assert.deepEqual(partsOf(text), [
        { words: 'The ' },
        { words: '1', to: 'service:hill-1' },
        { words: ' ran to ' },
        { words: 'Dale', to: 'town:dale' },
        { words: '.' },
    ]);
    assert.equal(plainOf(text), 'The 1 ran to Dale.');
    assert.equal(plainOf('No link here (none at all).'), 'No link here (none at all).');
});

test('a link to nothing, and a mark that is no link, are faults', () => {
    const fault = (text: string) => faultsOf(text, addresses).join('; ');
    assert.equal(fault('The [1](service:hill-1), in [a list](https://example.org/list).'), '');
    assert.match(fault('The [rails](service:known-from-rails).'), /no record with a page/v);
    assert.match(fault('The [Vale](town:vale).'), /no record with a page/v);
    assert.match(fault('The [barn](building:old-barn).'), /neither a record/v);
    assert.match(fault('The [barn](/traces/why-is-the-barn-there).'), /neither a record/v);
    assert.match(fault('The barn [sic] stood.'), /makes no link/v);
    assert.match(fault('The *barn* stood.'), /makes no link/v);
    assert.match(fault('The [barn] (trace:old-barn) stood.'), /makes no link/v);
    assert.match(fault('The [*barn*](trace:old-barn) stood.'), /makes no link/v);
    assert.match(fault('The [`barn`](https://example.org/barn) stood.'), /makes no link/v);
    assert.match(fault('The [ ](trace:old-barn) stood.'), /no words/v);
    assert.match(fault('The [barn](https://) stood.'), /no whole address/v);
    assert.match(fault('The [barn](https://example.org/Barn_(1904)) stood.'), /makes no link/v);
    assert.equal(fault('The [barn](https://example.org/Barn_%281904%29) stood.'), '');
});

test('the records on disk give every kind of page an address', () => {
    const kinds = new Set([...readAddresses().keys()].map((record) => record.split(':', 1)[0]));
    assert.deepEqual(
        kinds,
        new Set(['service', 'company', 'town', 'trace', ...(NEIGHBORHOODS_LIVE ? ['neighborhood'] : []), 'page']),
    );
});

test('a page a link may name is a page of the site, and no other page is linked so', () => {
    for (const path of Object.values(PAGES))
        assert.ok(existsSync(new URL(`../../routes${path}/+page.svelte`, import.meta.url)), path);
    assert.deepEqual(faultsOf('A [streetcar suburb](page:streetcar-suburbs).', addresses), []);
    assert.match(faultsOf('The [story](page:about).', addresses).join(' '), /no page a link may name/v);
});
