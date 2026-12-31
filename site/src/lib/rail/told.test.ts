// What a page takes of a service is worked out from the records, the claims and the built map file. This holds the
// working out on a network small enough to read, and then on the real records.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { NetworkMap } from '../../built/schemas/network-map.d.ts';
import { readClaims, readMap, readRecords } from './read-records.ts';
import type { Records, Service, Track } from './records.ts';
import { toldOf } from './told.ts';
import type { Claim } from './told.ts';

const basis = { claims: ['a-map/main-st'] };
const day = (date: string, claim: string) => ({ date, basis: { claims: [claim] } });

/** Main Street, with horse cars on its west half and electric cars later on all of it, and Hill Road off its end. */
const tracks: Track[] = [
    {
        id: 'ot-main-st',
        name: 'Main Street',
        street: 'Main St',
        from: '1st St',
        to: '9th St',
        basis,
        use: [
            { between: ['1st St', '5th St'], power: 'horse', when: { from: day('1870', 'a-paper/1870') } },
            {
                power: 'electric',
                when: { from: day('about 1893-05', 'a-paper/1893'), to: day('1948-11-27', 'a-paper/1948') },
            },
            { part: 'the siding at the car barn', when: { to: day('1930', 'a-paper/1930') } },
        ],
    },
    {
        id: 'ot-hill-rd',
        name: 'Hill Road',
        street: 'Hill Rd',
        from: 'Main St',
        to: 'the quarry',
        basis,
        use: [
            { power: 'electric', when: { from: day('1905', 'a-paper/1905'), to: day('1948-11-27', 'a-paper/1948') } },
        ],
        'goes on': [{ at: 'the quarry', basis: { reasoning: 'The rails went on into the quarry.' } }],
    },
];

const on = { on: { date: '1932-12-05' } };
const services: Service[] = [
    {
        // A route over the east half of Main Street, where no horse car ran, and up Hill Road.
        id: 'key-1',
        type: 'tram',
        when: { from: day('by 1906', 'a-paper/1905'), to: day('1940-01-01', 'a-paper/1940') },
        names: [
            { number: '1', name: 'Hill', when: on, basis },
            { name: 'K', when: { from: { date: 'about 1934-11' } }, basis },
        ],
        operators: [{ company: 'key-system', when: on, basis }],
        page: { slug: '1-hill', title: 'Hill', caveat: [{ text: 'The quarry end is not drawn.' }] },
        routings: [
            {
                when: on,
                runs: [
                    {
                        legs: [
                            { track: 'ot-main-st', between: ['5th St', '9th St'] },
                            { track: 'ot-hill-rd', between: ['Main St', 'the quarry'] },
                        ],
                        basis,
                        'goes on': [{ at: 'the quarry', basis: { reasoning: 'It ran on into the quarry.' } }],
                    },
                ],
            },
        ],
    },
    {
        // The rails of Main Street and Hill Road, known only as rails.
        id: 'ot-main',
        type: 'tram',
        operators: [{ company: 'key-system', when: on, basis }],
        stub: { tracks: [{ track: 'ot-main-st' }, { track: 'ot-hill-rd' }], basis },
    },
];

const records: Records = {
    services,
    tracks,
    companies: [{ id: 'key-system', name: 'Key System' }],
};

const claims: Claim[] = ['1870', '1893', '1905', '1930', '1940', '1948'].map((year) => ({
    id: `a-paper/${year}`,
    source: 'a-paper',
    url: `https://example.org/${year}`,
    quote: 'Cars ran.',
}));

/** A stretch of the map file, with these services on a track that holds these of its dated facts. */
function stretch(street: string, id: string, riding: string[], use: { power?: 'horse' | 'electric'; when: object }[]) {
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
            street,
            tracks: [
                {
                    id,
                    evidence: [{ certainty: 'guessed' as const }],
                    use,
                    services: riding.map((service) => ({ id: service, type: 'tram' as const })),
                },
            ],
        },
    };
}

const horse = { power: 'horse' as const, when: { from: '1870' } };
const electric = { power: 'electric' as const, when: { from: 'about 1893-05', to: '1948-11-27' } };
const map = {
    type: 'FeatureCollection',
    about: 'Made up for the test.',
    features: [
        stretch('Main St', 'ot-main-st', ['ot-main'], [horse, electric]),
        stretch('Main St', 'ot-main-st', ['ot-main', 'key-1'], [electric]),
        stretch(
            'Hill Rd',
            'ot-hill-rd',
            ['ot-main', 'key-1'],
            [{ power: 'electric', when: { from: '1905', to: '1948-11-27' } }],
        ),
    ],
} satisfies NetworkMap;

const [hill, rails] = toldOf(records, map, claims);

test('a service is called and paged as its record says', () => {
    assert.equal(hill?.no, '1');
    assert.equal(hill.name, 'Hill');
    assert.equal(hill.page?.slug, '1-hill');
    assert.deepEqual(hill.page.otherNames, [{ name: 'K', from: '1934-11' }]);
    assert.ok(rails !== undefined);
    assert.equal(rails.no, undefined);
    assert.equal(rails.name, 'Main Street and Hill Road');
    assert.equal(rails.page, undefined);
});

test('a run tells its streets and its real ends, and a service that goes on is drawn in part', () => {
    assert.deepEqual(hill?.runs, [['Main St', 'Hill Rd']]);
    assert.deepEqual(hill.ends, ['5th St']);
    assert.equal(hill.drawn, 'part');
    // A stub's ends are those only one of its tracks has: Main Street is where its two tracks meet.
    assert.deepEqual(rails?.runs, [['Main St', 'Hill Rd']]);
    assert.deepEqual(rails.ends, ['1st St', '9th St']);
    assert.equal(rails.drawn, 'all');
});

test('a service has the openings and closings of its rails, where it rode them', () => {
    // No horse car ran where the route rode Main Street, so that opening is not the route's. What ran before the
    // electric cars is asked of the whole track, which they opened as one. The rails closed after the route's own
    // last day, which is no closing of the hill. The rails opened before the route's own first day, for other cars,
    // so those openings are not the route's. The siding is told only in words, so it is on the page of a service that
    // rode the whole track and not on the route's, which rode part.
    assert.deepEqual(hill?.opened, [
        {
            part: 'the whole route',
            date: '1906',
            when: 'by',
            claims: ['a-paper/1905'],
            against: [],
        },
    ]);
    assert.deepEqual(hill.closed, [
        {
            part: 'the whole route',
            date: '1940-01-01',
            claims: ['a-paper/1940'],
            against: [],
        },
    ]);
});

test('cars of another power on rails already there are a change, and a date on every track is of the whole', () => {
    assert.deepEqual(
        rails?.opened.map((opening) => [opening.part, opening.date, opening.as, opening.from]),
        [
            ['Main Street, from 1st Street to 5th Street', '1870', 'horse', undefined],
            ['Main Street', '1893-05', 'electric', 'horse'],
            ['Hill Road', '1905', 'electric', undefined],
        ],
    );
    assert.deepEqual(
        rails.closed.map((closing) => [closing.part, closing.date]),
        [
            ['the whole line', '1948-11-27'],
            ['the siding at the car barn', '1930'],
        ],
    );
});

test('a service that a later routing takes off a street left it that day, and the rails’ later days are not its own', () => {
    // A route that rode Main Street and Hill Road, and from 1938 Main Street alone, to the day the rails closed.
    const both = [
        { track: 'ot-main-st', between: ['5th St', '9th St'] },
        { track: 'ot-hill-rd', between: ['Main St', 'the quarry'] },
    ];
    const cut: Service = {
        id: 'key-2',
        type: 'tram',
        when: { from: day('1906', 'a-paper/1905'), to: day('1948-11-27', 'a-paper/1948') },
        names: [{ number: '2', name: 'Main', when: on, basis }],
        operators: [{ company: 'key-system', when: on, basis }],
        routings: [
            { when: on, runs: [{ legs: both, basis }] },
            { when: { from: day('1938-06-01', 'a-paper/1940') }, runs: [{ legs: both.slice(0, 1), basis }] },
        ],
    };
    const riding = ['ot-main', 'key-2'];
    const [main] = toldOf(
        { ...records, services: [cut] },
        {
            ...map,
            features: [
                stretch('Main St', 'ot-main-st', riding, [electric]),
                stretch('Hill Rd', 'ot-hill-rd', riding, [
                    { power: 'electric', when: { from: '1905', to: '1940-01-01' } },
                ]),
            ],
        },
        claims,
    );
    assert.deepEqual(main?.left, [{ part: 'Hill Road', date: '1938-06-01', claims: ['a-paper/1940'], against: [] }]);
    // Hill Road's rails closed in 1940, after the route had left them: its one closing is of what was left.
    assert.deepEqual(
        main.closed.map((closing) => [closing.part, closing.date]),
        [
            ['the rest of the route', '1948-11-27'],
            ['the siding at the car barn', '1930'],
        ],
    );
});

test('the real records tell every service, and every date of a service with a page names its source', () => {
    const real = readRecords();
    const told = toldOf(real, readMap(), readClaims());
    assert.deepEqual(
        told.map((service) => service.id),
        real.services.map((service) => service.id),
    );
    for (const service of told.filter((each) => each.page !== undefined)) {
        assert.ok(service.runs.length > 0, service.id);
        for (const dated of [...service.opened, ...service.closed]) {
            assert.ok(dated.claims.length > 0, `${service.id}, ${dated.date}`);
        }
    }
    // Route 2's cable cars ran on part of San Pablo Avenue only, so that opening is not of the whole hill.
    const cable = told.find((service) => service.id === 'key-2')?.opened.find((opening) => opening.as === 'cable');
    assert.notEqual(cable, undefined);
    assert.notEqual(cable?.part, 'the whole route');
});
