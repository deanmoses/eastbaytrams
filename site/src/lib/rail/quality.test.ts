// The weak spots of the historic network's data are worked out from the records, the claims and the built map file. This
// holds the working out on a network made up to have one of each kind, and then on the real records.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { NetworkMap } from '../../built/schemas/network-map.d.ts';
import { readSources } from '../sources/read-sources.ts';
import { qualityOf } from './quality.ts';
import type { Group } from './quality.ts';
import { readClaims, readMap, readRecords } from './read-records.ts';
import type { Records } from './records.ts';
import type { Claim } from './told.ts';

const read = { claims: ['a-map/main-st'] };
const fitted = { claims: ['a-map/hill-rd'] };
const guess = (reasoning: string) => ({ reasoning });

/**
 * Main Street, read on a map for its west half and guessed for its east, with a first day a second paper disputes
 * and no last day; and Hill Road off its end, fitted to a line the map does not name, with one day told in words.
 */
const records: Records = {
    tracks: [
        {
            id: 'ot-main-st',
            name: 'Main Street',
            street: 'Main St',
            from: '1st St',
            to: '9th St',
            basis: read,
            stretches: [{ between: ['5th St', '9th St'], basis: guess('It joins two known stretches.') }],
            owners: [{ company: 'oakland-traction', basis: guess('No source names the owner.') }],
            use: [
                {
                    between: ['1st St', '5th St'],
                    power: 'electric',
                    when: {
                        from: {
                            date: 'about 1893-05',
                            basis: {
                                claims: ['a-paper/1893'],
                                against: ['a-paper/1892'],
                                reasoning: 'The later paper is of the day itself.',
                            },
                        },
                    },
                },
            ],
            'goes on': [{ at: '1st St', where: 'To the pier.', basis: guess('The old data says so.') }],
        },
        {
            id: 'ot-hill-rd',
            name: 'Hill Road',
            street: 'Hill Rd',
            from: 'Main St',
            to: 'the quarry',
            basis: fitted,
            use: [{ part: 'the siding at the car barn', when: { to: { date: '1930', basis: read } } }],
            'goes on': [{ at: 'the quarry', basis: guess('The old data says so.') }],
        },
    ],
    services: [
        {
            id: 'key-1',
            type: 'tram',
            names: [{ number: '1', name: 'Hill', basis: guess('No source gives the number.') }],
            operators: [{ company: 'oakland-traction', basis: read }],
            page: { slug: '1-hill', title: 'Hill' },
            routings: [
                {
                    runs: [
                        {
                            legs: [
                                { track: 'ot-main-st', between: ['1st St', '5th St'] },
                                { track: 'ot-main-st', between: ['5th St', '9th St'], basis: fitted },
                                {
                                    track: 'ot-hill-rd',
                                    between: ['Main St', 'the quarry'],
                                    basis: guess('No source shows the route here.'),
                                },
                            ],
                            basis: read,
                        },
                    ],
                    incomplete: { basis: guess('The branch to the park is not held.') },
                },
            ],
        },
        {
            // The rails of Hill Road, known only as rails.
            id: 'ot-hill',
            type: 'tram',
            stub: { tracks: [{ track: 'ot-hill-rd' }], basis: fitted },
        },
    ],
    companies: [{ id: 'oakland-traction', name: 'Oakland Traction' }],
};

const claim = (id: string, more: Partial<Claim>): Claim => ({
    id,
    source: id.slice(0, id.indexOf('/')),
    url: `https://example.org/${id}`,
    ...more,
});
const claims: Claim[] = [
    claim('a-map/main-st', { statement: 'The map letters Main Street along the line.', medium: 'scan' }),
    claim('a-map/hill-rd', { statement: 'The map draws a line up the hill.', unnamed: true }),
    claim('a-paper/1893', { quote: 'Cars ran in May.', medium: 'search snippet' }),
    claim('a-paper/1892', { quote: 'Cars have run since last year.', medium: 'web page' }),
];

/** A stretch of the map file about 880 m long, with what one track's rails rest on there and their days. */
function stretch(id: string, evidence: object[], use?: { when: object }[]) {
    return {
        type: 'Feature' as const,
        geometry: {
            type: 'LineString' as const,
            coordinates: [
                [-122.27, 37.8],
                [-122.26, 37.8],
            ],
        },
        properties: {
            street: 'A street',
            tracks: [
                { id, evidence, ...(use === undefined ? {} : { use }), services: [{ id: 'key-1', type: 'tram' }] },
            ],
        },
    };
}

const map = {
    type: 'FeatureCollection',
    about: 'Made up for the test.',
    features: [
        stretch(
            'ot-main-st',
            [{ certainty: 'read', source: 'a-map', claims: ['a-map/main-st'] }],
            [{ when: { from: 'about 1893-05' } }],
        ),
        stretch('ot-main-st', [{ certainty: 'guessed' }]),
        stretch('ot-hill-rd', [{ certainty: 'inferred', source: 'a-map', claims: ['a-map/hill-rd'] }]),
    ],
} as NetworkMap;

/** How many weak spots each kind has, by the kind's short name. */
const counts = (groups: Group[]): Record<string, number> =>
    Object.fromEntries(groups.flatMap((group) => group.sections.map((section) => [section.id, section.items.length])));

const made = qualityOf(records, map, claims, { 'a-map': 'A Map', 'a-paper': 'A Paper' });
const section = (id: string) => {
    const found = made.flatMap((group) => group.sections).find((one) => one.id === id);
    assert.ok(found !== undefined, `no section ${id}`);
    return found;
};

test('a network made up with one of each kind has each', () => {
    assert.deepEqual(counts(made), {
        'rails-guessed': 1,
        'rails-fitted': 1,
        'paths-guessed': 1,
        'paths-fitted': 1,
        incomplete: 1,
        stubs: 1,
        'goes-on': 1,
        'goes-on-unknown': 1,
        // Main Street's east half, and Hill Road.
        'no-first-day': 2,
        // Both tracks: Hill Road's one last day is told in words.
        'no-last-day': 2,
        'in-words': 1,
        disputed: 1,
        unread: 1,
        'no-medium': 1,
        // The route's number and Main Street's owner.
        unsourced: 2,
    });
});

test('a weak spot is named in words a reader knows, and links the route\u{2019}s page', () => {
    const [rails] = section('rails-guessed').items;
    assert.equal(rails?.subject.text, 'Main Street, from 1st Street to 9th Street (Oakland Traction rails)');
    assert.equal(rails.where, 'from 5th Street to 9th Street');
    assert.deepEqual(rails.says, ['It joins two known stretches.']);
    assert.deepEqual(rails.riders, { label: 'Ridden by', named: [{ text: 'Route 1, Hill', slug: '1-hill' }] });
    // A track with no name is called by its street, and a service with no name by its rails.
    assert.equal(section('stubs').items[0]?.subject.text, 'Hill Road tram line');
    assert.equal(section('stubs').items[0]?.where, 'the rails on Hill Road, from Main Street to the quarry');
    assert.equal(section('paths-guessed').items[0]?.where, 'on Hill Road, from Main Street to the quarry');
    assert.equal(section('goes-on').items[0]?.where, 'at 1st Street');
    assert.deepEqual(section('goes-on').items[0]?.says, ['To the pier.']);
});

test('rails with a day on part of them say how much has none', () => {
    const [main, hill] = section('no-first-day').items;
    assert.equal(main?.where, '0.5 of its 1.1 miles');
    assert.equal(hill?.where, 'the whole of it');
    const [, last] = section('no-last-day').items;
    assert.deepEqual(last?.says, ['A last day is told in words for part of it, and is not placed on the map.']);
    assert.deepEqual(section('in-words').items[0]?.says, ['Last day of cars: 1930.']);
});

test('a disputed fact gives the day we hold, why, and what the other source says', () => {
    const [disputed] = section('disputed').items;
    assert.equal(disputed?.where, 'the first day of electric cars, from 1st Street to 5th Street, about May 1893');
    assert.deepEqual(disputed.says, [
        'The later paper is of the day itself.',
        'Says otherwise: A Paper: \u{201C}Cars have run since last year.\u{201D}.',
    ]);
});

test('a source nobody opened names the facts that rest on it, and one a fact does not rest on is left out', () => {
    const [unread] = section('unread').items;
    assert.equal(unread?.subject.text, 'A Paper');
    assert.equal(unread.where, 'seen only as a few words in a search result');
    assert.equal(unread.riders?.named.length, 1);
    assert.deepEqual(
        section('no-medium').items.map((item) => [item.subject.text, item.where]),
        [['A Map', '1 claim']],
    );
});

test('the real records give every kind, and every link is to a page that is there', () => {
    const all = readRecords();
    const titles = Object.fromEntries(Object.values(readSources().sources).map((source) => [source.id, source.title]));
    const real = qualityOf(all, readMap(), readClaims(), titles);
    const sections = real.flatMap((group) => group.sections);
    assert.deepEqual(Object.keys(counts(real)), Object.keys(counts(made)));
    assert.equal(counts(real)['stubs'], all.services.filter((service) => service.stub !== undefined).length);
    const slugs = new Set(all.services.flatMap((service) => service.page?.slug ?? []));
    for (const item of sections.flatMap((one) => one.items)) {
        assert.ok(item.subject.text !== '');
        for (const named of [item.subject, ...(item.riders?.named ?? [])]) {
            assert.ok(named.slug === undefined || slugs.has(named.slug), `${named.text} links no page`);
        }
    }
});
