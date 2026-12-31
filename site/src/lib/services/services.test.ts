// The service pages' test: what they are made from still joins, and one service comes out as it should.
// Run with `npm test` in site/.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { strands } from '../map/drawing.ts';
import { networkOf } from '../map/network.ts';
import { plainOf } from '../links/links.ts';
import { curlyQuotes } from '../quotes.ts';
import { readClaims, readMap, readRecords, readNames, readAddresses } from '../rail/read-records.ts';
import { calledOf, companyOf } from '../rail/records.ts';
import { toldOf } from '../rail/told.ts';
import { inMiles, inWords, spelledOut, wasCalled } from '../words.ts';
import { busesInWords } from './buses.ts';
import { listOf, mainStreets, servicePages } from './services.ts';
import { wordsOf } from '../sources/prose.ts';
import { readSources } from '../sources/read-sources.ts';
import type { Overlaps } from './types.ts';

const repo = new URL('../../../../', import.meta.url);
/** A file of the repo. src/lib/services/types.ts says which file has which type. */
const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, repo), 'utf8'));

const file = readMap();
const records = readRecords();
const links = readAddresses();
const claims = readClaims();
const told = toldOf(records, file, claims);
const network = networkOf(file, records.services);
const overlaps = read('maps/buses/overlaps.json') as Overlaps;
const sources = readSources();

const pages = servicePages(told, network, readNames(), records, overlaps, sources, claims, links);
/** The page of the tram with a number. */
const page = (number: string) => {
    const found = pages.find((candidate) => candidate.number === number);
    assert.ok(found, `no page for number ${number}`);
    return found;
};

// Services with a page and no streets, so nothing of them is drawn. Take one out when maps/network/ draws it.
const NOT_DRAWN: string[] = [];

test('every service whose record has a page has one, and no other does', () => {
    assert.deepEqual(
        pages.map((candidate) => candidate.id).toSorted(),
        records.services
            .filter((service) => service.page !== undefined)
            .map((service) => service.id)
            .toSorted(),
    );
});

test('every service with a number has one page, at an address of its own', () => {
    assert.deepEqual(
        pages.flatMap((candidate) => candidate.number ?? []).toSorted(),
        records.services.flatMap((service) => calledOf(records, service).number ?? []).toSorted(),
    );
    assert.equal(new Set(pages.map((candidate) => candidate.slug)).size, pages.length);
    // Two pages at one address stop the build.
    const [first, second] = told.flatMap((service) => (service.page === undefined ? [] : [service.page]));
    assert.ok(first !== undefined && second !== undefined);
    const twice = told.map((service) => (service.page === second ? { ...service, page: first } : service));
    assert.throws(() => servicePages(twice, network, {}, records, overlaps, sources, claims, links), /the address/v);
});

test('every service with a page is drawn and has a map, but for the ones known not to be', () => {
    const empty = pages.filter((candidate) => candidate.frame === undefined).map((candidate) => candidate.id);
    assert.deepEqual(empty, NOT_DRAWN);
    for (const candidate of pages.filter((each) => each.frame !== undefined)) {
        assert.ok(candidate.metres > 0, candidate.id);
        assert.ok(candidate.streets.length > 0, candidate.id);
        assert.ok(candidate.buses.length <= 4, candidate.id);
        assert.ok(candidate.notes.length > 0, candidate.id);
    }
});

test('every street a run of a service with a page rides is a street it is drawn on', () => {
    for (const candidate of pages) {
        const drawn = new Set(candidate.streets.map((street) => street.name));
        const runs = told.find((service) => service.id === candidate.id)?.runs ?? [];
        assert.ok(runs.length > 0, candidate.id);
        for (const street of runs.flat()) assert.ok(drawn.has(spelledOut(street)), `${candidate.id}, ${street}`);
    }
});

test('every drawn service has its buses worked out', () => {
    for (const candidate of pages.filter((each) => each.frame !== undefined)) {
        assert.notEqual(candidate.covered, undefined, candidate.id);
    }
});

test('route 24 comes out as the records, the map and the timetable have it', () => {
    const dwight = page('24');
    assert.equal(dwight.slug, '24-dwight-way');
    assert.equal(dwight.heading, 'Route 24, the Dwight Way line');
    assert.deepEqual(dwight.ends, ['University Avenue', 'College Avenue']);
    assert.deepEqual(
        dwight.streets.map((street) => street.name),
        ['6th Street', 'Dwight Way'],
    );
    assert.deepEqual(
        dwight.events.map((event) => [event.did, event.when, event.whole]),
        [
            ['Opened', 'February 25, 1909', true],
            ['Closed', 'February 1, 1938', true],
        ],
    );
    // About 4.6 km: a kilometre of 6th Street and the rest on Dwight Way.
    assert.ok(dwight.metres > 4400 && dwight.metres < 4800, String(dwight.metres));
    // It shared rails with no other service, and met those on the streets it crossed and ended at.
    assert.ok(dwight.met.every((other) => other.how === 'crossed'));
    for (const other of ['1', '4', '5', '6']) {
        assert.ok(
            dwight.met.some((each) => each.number === other),
            `number ${other}`,
        );
    }
    assert.ok(dwight.met.every((each) => each.number !== '18'));
    assert.deepEqual(
        dwight.buses.map((bus) => bus.route),
        ['36'],
    );
});

test('a service that shared a street says so', () => {
    const college = page('6').streets.find((street) => street.name === 'College Avenue');
    assert.equal(college?.shared.includes('31'), true);
    assert.ok(page('6').met.some((other) => other.number === '31' && other.how === 'shared'));
});

test('a street name is spelled out, and a place is left as it is', () => {
    assert.equal(spelledOut('E 14th St'), 'East 14th Street');
    assert.equal(spelledOut('Martin Luther King Jr Way'), 'Martin Luther King Jr Way');
    assert.equal(spelledOut('Broadway'), 'Broadway');
    assert.equal(spelledOut('downtown Oakland'), 'downtown Oakland');
});

test('a date and a length are put in words', () => {
    assert.equal(inWords('1938-02-01'), 'February 1, 1938');
    assert.equal(inWords('1911-07'), 'July 1911');
    assert.equal(inWords('1916'), '1916');
    assert.equal(inWords('1937-10-11', 'after'), 'after October 11, 1937');
    assert.equal(inWords('1912-06', 'about'), 'about June 1912');
    assert.equal(inMiles(4616), '2.9');
});

test('the map lights up every drawn service by the id its page gives', () => {
    for (const candidate of pages.filter((each) => each.frame !== undefined)) {
        const lit = strands(network, undefined, candidate.lit).filter((strand) => strand.lit);
        assert.ok(lit.length > 0, candidate.id);
        // A tram's page lights trams alone, and a train's the one company's trains.
        const kinds = new Set(lit.map((strand) => strand.kind));
        assert.equal(kinds.size, 1, candidate.id);
        assert.equal(kinds.has('tram'), candidate.type === 'tram', candidate.id);
    }
});

test('a date the source does not give outright says so', () => {
    const cemetery = page('27').events.find((event) => event.what === 'closed');
    assert.equal(cemetery?.when, 'after October 11, 1937');
});

test('a street tells its old name, in the towns of the service where those are known', () => {
    const grove = page('6').streets.find((street) => street.name === 'Martin Luther King Jr Way');
    assert.equal(
        grove?.formerly.some((old) => old.name === 'Grove Street'),
        true,
    );
});

test('every date names a source the page can cite', () => {
    for (const candidate of pages) {
        for (const event of candidate.events) assert.ok(event.marks.length > 0, candidate.id);
    }
});

test('what ran is told only for a service that ever ran anything but electric cars', () => {
    assert.deepEqual(
        page('27').events.map((event) => event.did),
        ['Opened as a horse line', 'Became a cable line', 'Became an electric line', 'Closed'],
    );
    // The horse cars on University Avenue were gone before Route 6 began, so its page says nothing of them.
    assert.ok(page('6').events.every((event) => event.did === 'Opened' || event.did === 'Closed'));
    assert.ok(page('24').events.every((event) => event.did === 'Opened' || event.did === 'Closed'));
    // Route 4 came to Telegraph Avenue later than its electric cars did, so the change there is Route 5's alone.
    assert.ok(page('4').events.every((event) => !event.change));
    // A change follows an opening that says what ran before.
    for (const candidate of pages) {
        const first = candidate.events.findIndex((event) => event.change);
        const before = candidate.events.slice(0, Math.max(first, 0));
        if (first !== -1)
            assert.ok(
                before.some((event) => event.did.startsWith('Opened as a ')),
                candidate.id,
            );
    }
    // The change is read from the data's own mark, not from the two entries naming their part alike: Telegraph
    // Avenue had horse cars on part of it and electric cars on all of it.
    assert.ok(
        page('5').events.some((event) => event.did === 'Became an electric line' && event.part === 'Telegraph Avenue'),
    );
});

test('the head of a page tells the first opening and the last closing', () => {
    assert.deepEqual(page('24').span, [
        { label: 'Opened', when: 'February 25, 1909', date: '1909-02-25' },
        { label: 'Closed', when: 'February 1, 1938', date: '1938-02-01' },
    ]);
    assert.deepEqual(
        page('5').span.map((fact) => fact.label),
        ['First opened', 'Last part closed'],
    );
    // A horse line made electric opened once.
    assert.deepEqual(page('25').span[0], { label: 'Opened', when: '1887', date: '1887' });
});

test('a page tells no day of the rails that is another service\u{2019}s', () => {
    const eventsOf = (id: string): string[][] =>
        (pages.find((each) => each.id === id)?.events ?? []).map((event) => [event.did, event.date, event.part]);
    // Its streets had trams from 1891, for the routes before it.
    assert.deepEqual(eventsOf('key-arlington-euclid'), [
        ['Opened', '1943-01', 'the whole route'],
        ['Closed', '1948-06-20', 'the whole route'],
    ]);
    // The trains opened 40th Street in 1904, and when its trams began is not known.
    assert.deepEqual(eventsOf('key-40th'), [['Closed', '1931-05-27', 'the whole line']]);
    // Route 4 had left Euclid Avenue before the trams there ended.
    assert.ok(eventsOf('key-4').every(([did, date]) => did !== 'Closed' || date === '1948-11-27'));
});

test('a service drawn in part says so in words for a visitor', () => {
    // A train's page says of every train that only its running along streets is drawn, so a train that goes on
    // past an end need not say so again.
    for (const candidate of pages.filter((each) => each.type === 'tram')) {
        if (candidate.drawn === 'part') assert.ok((candidate.caveat ?? []).length > 0, candidate.id);
    }
    assert.equal(pages.find((each) => each.id === 'sp-seventh')?.drawn, 'part');
    assert.equal(page('24').caveat, undefined);
});

test('an old street name of a town the service did not reach is left out', () => {
    const names = page('16').streets.flatMap((street) => street.formerly.map((old) => old.name));
    assert.ok(names.includes('East 14th Street'));
    assert.ok(names.every((name) => !name.startsWith('Hayward Avenue')));
});

test('a tram service with no number has a page of its own', () => {
    const terrace = pages.find((candidate) => candidate.id === 'ot-broadway-terrace');
    assert.deepEqual([terrace?.type, terrace?.number], ['tram', undefined]);
    assert.ok(terrace);
    assert.equal(terrace.heading, 'The Broadway Terrace line');
    assert.equal(terrace.slug, 'broadway-terrace');
    // A company that merged away has the year it is known in, and a service that outlived it both companies.
    assert.deepEqual(terrace.ranBy, [{ company: 'oakland-traction', name: 'Oakland Traction', when: 'in 1911' }]);
    assert.deepEqual(page('24').ranBy, [
        { company: 'oakland-traction', name: 'Oakland Traction', when: 'in 1911' },
        { company: 'key-system', name: 'the Key System', when: 'from 1912' },
    ]);
    assert.deepEqual(pages.find((candidate) => candidate.id === 'key-40th')?.ranBy, [
        { company: 'key-system', name: 'the Key System', when: undefined },
    ]);
    assert.ok((terrace.caveat ?? []).length > 0);
    assert.deepEqual(
        terrace.span.map((fact) => fact.when),
        ['by November 7, 1909', 'about November 1927'],
    );
    // No numbered service ran along it, so no street of it is shared.
    assert.ok(terrace.streets.some((street) => street.name === 'Broadway Terrace' && street.shared.length === 0));
    // A grouping of streets that was only a way to read a map is no service, and has none.
    assert.equal(
        pages.some((candidate) => candidate.id === 'ot-telegraph'),
        false,
    );
});

test('a tram with no number and a numbered one that ran on part of it name each other', () => {
    const washington = pages.find((candidate) => candidate.id === 'ot-washington');
    assert.equal(
        washington?.met.some((other) => other.number === '3' && other.how === 'shared'),
        true,
    );
    assert.ok(page('3').met.some((other) => other.slug === 'washington-street' && other.how === 'shared'));
});

test('an old street name says where it applied, unless the record does not give it', () => {
    const old = { name: 'Grove Street', until: 'until 1983' };
    assert.equal(wasCalled({ ...old, where: 'the whole street' }), 'Was Grove Street until 1983: the whole street.');
    assert.equal(wasCalled({ ...old, where: '' }), 'Was Grove Street until 1983.');
    assert.equal(wasCalled({ ...old, where: '', until: undefined }), 'Was Grove Street.');
});

test('every train service has a page of its own, named with its company', () => {
    const trains = records.services.filter((service) => service.type === 'train');
    assert.ok(trains.length > 0);
    assert.deepEqual(
        pages
            .filter((candidate) => candidate.type === 'train')
            .map((candidate) => candidate.id)
            .toSorted(),
        trains.map((service) => service.id).toSorted(),
    );
    for (const service of trains) {
        const train = pages.find((candidate) => candidate.id === service.id);
        const company = companyOf(records, service);
        assert.ok(train);
        assert.ok(company === 'Key Route' || company === 'Southern Pacific', `${service.id}: ${company}`);
        assert.equal(train.operator, company);
        assert.ok(train.heading.startsWith(`The ${company}\u{2019}s `), train.heading);
        assert.ok(train.slug.startsWith(company === 'Key Route' ? 'key-route-' : 'southern-pacific-'));
        assert.deepEqual(train.lit, { ids: [service.id] });
        // The data's own words on what is not certain, as a page sets them, and nothing where it has none.
        const written = service.page?.caveat;
        assert.equal(
            train.caveat === undefined ? undefined : wordsOf(train.caveat),
            typeof written === 'string' || written === undefined
                ? written
                : written.map((passage) => curlyQuotes(plainOf(passage.text))).join(' '),
        );
    }
});

test('a page cites what shows its service on its streets, though the rails rest on another source', () => {
    // No track of route 18 rests on the list of 1932, and the service itself is read from it.
    assert.ok(page('18').notes.some((note) => note.citation.url === sources.sources['tundria-1932']?.url));
});

test('a service counts in a town whose every rail it rode, however little', () => {
    // Route 6 ended at the gates of Kensington, a few yards in. Route 18 has as little in Piedmont, along its limit.
    assert.deepEqual(pages.find((candidate) => candidate.slug === '6-college')?.towns, [
        'Oakland',
        'Berkeley',
        'Kensington',
    ]);
    assert.deepEqual(pages.find((candidate) => candidate.slug === '18-park-boulevard-and-lakeshore')?.towns, [
        'Oakland',
    ]);
});

test('a train service comes out as the files have it', () => {
    const berkeley = pages.find((candidate) => candidate.id === 'key-berkeley');
    assert.equal(berkeley?.heading, 'The Key Route\u{2019}s Berkeley line');
    assert.equal(berkeley.slug, 'key-route-berkeley');
    // The Key Route is the Key System under an earlier name, and the Southern Pacific kept its name.
    assert.deepEqual(berkeley.ranBy, [{ company: 'key-system', name: 'the Key System', when: undefined }]);
    assert.deepEqual(berkeley.towns, ['Oakland', 'Emeryville', 'Berkeley']);
    assert.deepEqual(
        berkeley.streets.map((street) => street.name),
        [
            'Key Route Pier',
            'Yerba Buena Avenue',
            'Adeline Street',
            'Shattuck Avenue',
            'Kala Bagai Way',
            // From 1941, on the track the Southern Pacific had left.
            'Rose Street',
            'Henry Street',
            'Sutter Street',
            'Solano Avenue',
        ],
    );
    assert.deepEqual(
        berkeley.events.map((event) => event.part),
        [
            'Key Route Pier, Yerba Buena Avenue, Adeline Street, Shattuck Avenue, and Kala Bagai Way',
            'Key Route Pier',
            // The Southern Pacific's own days on these rails, from 1876 to 1941, are not this line's.
            'Shattuck Avenue, from Dwight Way to Rose Street, Rose Street, Henry Street, and Sutter Street, from Henry Street to Hopkins Street',
            // The street it left that day, for the Southern Pacific's track beside it.
            'Kala Bagai Way',
            'Sutter Street, from Hopkins Street to Solano Avenue and Solano Avenue, from Sutter Street to The Alameda',
            'the rest of the line',
        ],
    );
    // The way to the pier was open before this line, which began on one street of its own.
    const claremont = pages.find((candidate) => candidate.id === 'key-claremont');
    assert.equal(claremont?.events.find((event) => event.date === '1906-08-01')?.part, '55th Street');
    assert.deepEqual(berkeley.otherNames, [{ name: 'F' }]);
    assert.ok(berkeley.story.length > 0);
    assert.notEqual(berkeley.covered, undefined);

    const shattuck = pages.find((candidate) => candidate.id === 'sp-shattuck');
    assert.equal(shattuck?.heading, 'The Southern Pacific\u{2019}s Shattuck Avenue line');
    assert.deepEqual(
        shattuck.ranBy.map((ran) => [ran.name, ran.when]),
        [['the Southern Pacific', undefined]],
    );
    assert.deepEqual(
        shattuck.events.map((event) => event.did),
        ['Opened as a steam line', 'Became an electric line', 'Closed', 'Closed'],
    );
    // The trains left the pier for the Bay Bridge before the line closed.
    assert.deepEqual(
        shattuck.events.slice(-2).map((event) => event.part),
        ['Oakland Pier', 'the rest of the line'],
    );
    assert.equal(pages.find((candidate) => candidate.id === 'sp-ninth')?.events[0]?.whole, true);
    // An end the service only carries on from is no end of it.
    assert.deepEqual(pages.find((candidate) => candidate.id === 'sp-seventh')?.ends, ['the Oakland ferry slips']);
});

test('a tram and a train on one street name each other', () => {
    const train = pages.find((candidate) => candidate.id === 'sp-shattuck');
    assert.equal(
        train?.met.some((other) => other.number === '4' && other.how === 'shared' && other.type === 'tram'),
        true,
    );
    const met = page('4').met.find((other) => other.slug === 'southern-pacific-shattuck-avenue');
    assert.deepEqual([met?.how, met?.type], ['shared', 'train']);
    // The trains come after every tram.
    const order = page('4')
        .met.filter((other) => other.how === 'shared')
        .map((other) => other.type);
    assert.deepEqual(
        order,
        order.toSorted((a, b) => Number(a === 'train') - Number(b === 'train')),
    );
});

test('the index lists every service of the records once, with a page or without', () => {
    const list = listOf(told, network, records, pages);
    assert.deepEqual(
        list.map((listed) => listed.id).toSorted(),
        records.services.map((service) => service.id).toSorted(),
    );
    for (const listed of list) {
        const own = pages.find((candidate) => candidate.id === listed.id);
        assert.equal(listed.slug, own?.slug, listed.id);
        assert.ok(listed.metres > 0, listed.id);
        assert.ok(
            records.companies.some((company) => company.id === listed.company),
            listed.id,
        );
    }
    // A service with no page is named by the tracks it is known from, and is not linked.
    const sixteenth = list.find((listed) => listed.id === 'ot-16th');
    assert.deepEqual([sixteenth?.name, sixteenth?.slug, sixteenth?.type], ['16th Street', undefined, 'tram']);
    assert.equal(list.find((listed) => listed.id === 'key-24')?.name, '24 · Dwight Way');
});

test('the main streets are the longest, in the order the cars ran them, and no short one', () => {
    const street = (name: string, metres: number) => ({ name, metres });
    assert.deepEqual(
        mainStreets([street('A', 300), street('B', 20), street('C', 200), street('D', 900), street('E', 400)]),
        ['A', 'D', 'E'],
    );
    assert.deepEqual(mainStreets([street('A', 50), street('B', 950)]), ['B']);
    for (const candidate of pages) assert.ok(mainStreets(candidate.streets).length > 0, candidate.id);
});

test('the buses on a service\u{2019}s streets are told in a sentence, each on the street it shares the most of', () => {
    const bus = (route: string, operator: string, main: string) => ({ route, operator, main });
    const streets = [{ name: 'San Pablo Avenue' }, { name: '40th Street' }];
    assert.equal(busesInWords([], streets), undefined);
    assert.equal(
        busesInWords(
            [
                bus('57', 'AC Transit', '40th Street'),
                bus('72M', 'AC Transit', 'San Pablo Avenue'),
                bus('72', 'AC Transit', 'San Pablo Avenue'),
            ],
            streets,
        ),
        'Today AC Transit\u{2019}s 72 and 72M run along San Pablo Avenue, and the 57 along 40th Street.',
    );
    assert.equal(
        busesInWords([bus('Hollis', 'Emery Go-Round', '40th Street')], streets),
        'Today Emery Go-Round\u{2019}s Hollis runs along 40th Street.',
    );
});

test('a page numbers its notes in the order it cites them, and what its opening sentence says is listed last', () => {
    for (const candidate of pages) {
        const marks = [
            ...candidate.events.flatMap((event) => event.marks),
            ...candidate.story.flat().flatMap((passage) => passage.marks),
            ...candidate.streets.flatMap((street) => street.marks),
            ...(candidate.caveat ?? []).flatMap((passage) => passage.marks),
        ];
        const first = marks.filter((mark) => mark.first).map((mark) => mark.n);
        assert.deepEqual(
            first,
            candidate.notes.filter((note) => note.marked).map((note) => note.n),
            candidate.id,
        );
        assert.deepEqual(
            first,
            first.map((_, at) => at + 1),
            candidate.id,
        );
    }
});

test('a street no source names for the route is marked a guess, and words a machine read say so', () => {
    const broadway = page('1').streets.find((street) => street.name === 'Broadway');
    assert.deepEqual([broadway?.rails, broadway?.rode], [undefined, 'guessed']);
    const avenue = page('1').streets.find((street) => street.name === 'San Pablo Avenue');
    assert.deepEqual([avenue?.rails, avenue?.rode], [undefined, undefined]);
    const machineRead = new Set(
        claims.filter((claim) => claim.medium === 'OCR text').flatMap((claim) => claim.quote ?? []),
    );
    for (const candidate of pages) {
        for (const said of candidate.notes.flatMap((note) => note.says)) {
            if (said.quoted && machineRead.has(said.words)) assert.ok(said.machineRead, candidate.id);
        }
    }
});
