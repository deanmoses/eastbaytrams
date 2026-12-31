// Joins what a service's page is made from into the facts each page shows: what the records tell of each service, the
// map and the buses. It reads no file itself: built.ts hands it their contents, and services.test.ts does the same
// from disk. .claude/rules/site-history-pages.md says more.
import { isStretch, nameOf } from '../map/drawing.ts';
import { between, frameOf, lengthOf, flat, segments, span } from '../map/measure.ts';
import type { Flat } from '../map/measure.ts';
import type { Kind, Stretch, Network } from '../map/types.ts';
import { calledOf, companyOf, kindOf, operatorOf, ranOf } from '../rail/records.ts';
import type { FormerNames, Records } from '../rail/records.ts';
import type { Claim, Dated, Told } from '../rail/told.ts';
import { noteBook } from '../sources/notes.ts';
import type { NoteBook } from '../sources/notes.ts';
import type { Addresses } from '../links/links.ts';
import { paragraphOf, proseOf } from '../sources/prose.ts';
import { formerNames, inWords, spelledOut } from '../words.ts';
import type {
    BusNow,
    Event,
    Listed,
    Overlaps,
    RanBy,
    ServiceMet,
    ServicePage,
    SharedStretch,
    Sources,
    StreetRidden,
} from './types.ts';

// Two services met where their streets come this close, in metres. A street the Census draws as two roadways can set
// one up to 20 m off the middle, and the next street over is 60 m away or more.
const MEETS = 25;
// A bus is named on the page when it runs all day along this share of the service or more. A long one through
// downtown Oakland shares Broadway with twenty bus routes, each for a few blocks.
const FOLLOWS = 0.1;
// At most this many buses are named, longest first.
const BUSES_AT_MOST = 4;
// A street is one of a service's main ones when it held this share of the service or more, and at most this many are.
const MAIN = 0.1;
const MAIN_AT_MOST = 3;
// The companies that kept their name for as long as their services ran. Any other is a company of the 1911 map that
// merged into another in 1912.
const LASTING = new Set(['Key System', 'Southern Pacific']);

/**
 * Who ran a service, in words, the earliest first. A company that merged into another has the year it is known to
 * have run the service, and the company it passed to has the year of the merger. A company that only changed its
 * name, as the Key Route became the Key System, is given by the name that lasted, and alone it has no year.
 */
function ranBy(records: Records, service: Records['services'][number]): Ran[] {
    const ran = ranOf(records, service);
    return ran.map((one, at): Ran => {
        const own = records.companies.find((company) => company.id === one.company)?.name;
        const lasting = [one.name, own].find((name) => name !== undefined && LASTING.has(name));
        const name = lasting === undefined ? one.name : `the ${lasting}`;
        const { company, claims } = one;
        if (at > 0) return { company, name, when: one.since === undefined ? undefined : `from ${one.since}`, claims };
        const dated = (lasting === undefined || ran.length > 1) && one.seen !== undefined;
        return { company, name, when: dated ? `in ${one.seen ?? ''}` : undefined, claims };
    });
}

// What a date's part is called when the date holds for all of the service: `toldOf()` writes these.
const WHOLE = new Set(['the whole route', 'the whole line']);
/** The services that rode a stretch of street, by id, each once. */
const servicesOn = (stretch: Stretch): string[] => [
    ...new Set(stretch.properties.services.map((service) => service.id)),
];

/** A company that ran a service, before a page numbers its notes: with the claims that show it, by id. */
type Ran = Omit<RanBy, 'marks'> & { claims: string[] };

/** What a page needs of a service that only its record says. */
interface Facts {
    kind: Kind;
    /** Who ran it, as a page names the company: `Key Route` for a train of 1911. */
    company: string;
    /** Every company that ran it, in words. */
    ran: Ran[];
    /** Its number, where it had one. */
    no: string | undefined;
}

/** In the order numbers are read: 2 before 10, and a service with letters for a number last. */
const byNumber = (a: string, b: string): number => a.localeCompare(b, 'en', { numeric: true });

/**
 * The page's heading. A tram with no number of its own, such as the Chestnut Street cars, is named alone. A train
 * is named with its company, since a tram may have the same street's name: "The Southern Pacific’s Shattuck
 * Avenue line".
 */
function headingOf(facts: Facts, title: string): string {
    if (facts.kind !== 'tram') return `The ${facts.company}\u{2019}s ${title} line`;
    return /^\d+$/v.test(facts.no ?? '') ? `Route ${facts.no ?? ''}, the ${title} line` : `The ${title} line`;
}
/** The streets a service ran along, in the order it ran, each with the numbers of the others on the same rails. */
function streetsOf(
    listed: Told,
    rode: Stretch[],
    numberOf: Map<string, string>,
    names: FormerNames,
    towns: string[],
    book: NoteBook,
): StreetRidden[] {
    const first = listed.opened.map((opening) => opening.date.slice(0, 4)).toSorted()[0];
    const drawn = new Set(rode.map((stretch) => stretch.properties.street));
    const ridden = listed.runs.flat();
    // A street the runs name twice is told once, and one they do not name is told last.
    const inOrder = [...new Set([...ridden.filter((street) => drawn.has(street)), ...drawn])];
    // A street that towns call by different names today is told once under each, in the order the towns come.
    const place = (stretch: Stretch): number => {
        const at = towns.indexOf(stretch.properties.town ?? '');
        return at === -1 ? towns.length : at;
    };
    const named = inOrder.flatMap((street) => {
        const along = rode
            .filter((stretch) => stretch.properties.street === street)
            .toSorted((a, b) => place(a) - place(b));
        return [...new Set(along.map((stretch) => nameOf(stretch)))].map((name) => ({
            street,
            name,
            stretches: along.filter((stretch) => nameOf(stretch) === name),
            only: along.every((stretch) => nameOf(stretch) === name),
        }));
    });
    return named.map(({ street, name, stretches, only }) => {
        const here = new Set(stretches.flatMap((stretch) => stretch.properties.town ?? []));
        const others = stretches
            .flatMap((stretch) => servicesOn(stretch))
            .flatMap((id) => (id === listed.id ? [] : (numberOf.get(id) ?? [])));
        return {
            name: spelledOut(name),
            metres: Math.round(stretches.reduce((sum, stretch) => sum + lengthOf(stretch), 0)),
            shared: [...new Set(others)].toSorted(byNumber),
            // A street runs through several towns under one name today. Where the service's towns are known, only
            // their historic names are told.
            formerly: formerNames(
                names[street],
                (used) =>
                    (towns.length === 0 || used.some((town) => towns.includes(town))) &&
                    (only || used.some((town) => here.has(town))),
                first,
            ),
            marks: book.cite(listed.known[street]?.claims ?? []),
            rails: listed.known[street]?.rails,
            rode: listed.known[street]?.rode,
        };
    });
}

/**
 * A service counts as running through a town that holds this much of it, in metres. A street along a town's limit
 * is given to one town or the other piece by piece, so less than this may be no more than that.
 */
const IN_TOWN = 150;

/**
 * The towns a service ran through, in the order it ran: the towns the map puts enough of it in, and a town whose
 * every rail it rode, however little lies there, as route 6 rode all that Kensington had. `rails` is how many
 * stretches the map draws in each town. A street's stretches are taken from the end the service came onto it by,
 * which is the end nearest the street before.
 */
function townsOf(listed: Told, rode: Stretch[], rails: Map<string, number>): string[] {
    const metres = new Map<string, number>();
    for (const stretch of rode) {
        const { town } = stretch.properties;
        if (town !== undefined) metres.set(town, (metres.get(town) ?? 0) + lengthOf(stretch));
    }
    const endsOfStretch = (stretch: Stretch): Flat[] =>
        [stretch.geometry.coordinates[0], stretch.geometry.coordinates.at(-1)].flatMap((point) =>
            point === undefined ? [] : [flat(point)],
        );
    const nearest = (from: Flat, places: Flat[]): number => Math.min(...places.map((place) => span(from, place)));
    const counts = (town: string): boolean =>
        (metres.get(town) ?? 0) >= IN_TOWN ||
        rode.filter((stretch) => stretch.properties.town === town).length === rails.get(town);
    const towns: string[] = [];
    for (const run of listed.runs) {
        const ridden = run.map((street) => rode.filter((stretch) => stretch.properties.street === street));
        for (const [at, own] of ridden.entries()) {
            const beside = (at > 0 ? ridden[at - 1] : ridden[1])?.flatMap((stretch) => endsOfStretch(stretch)) ?? [];
            const ends = own.flatMap((stretch) => endsOfStretch(stretch));
            const joint = ends.toSorted((a, b) => nearest(a, beside) - nearest(b, beside))[0];
            // The first street is taken from its far end, since it is the next street that it meets.
            const start =
                at > 0 || joint === undefined ? joint : ends.toSorted((a, b) => span(b, joint) - span(a, joint))[0];
            const inOrder =
                start === undefined || beside.length === 0
                    ? own
                    : own.toSorted((a, b) => nearest(start, endsOfStretch(a)) - nearest(start, endsOfStretch(b)));
            for (const stretch of inOrder) {
                const { town } = stretch.properties;
                if (town !== undefined && counts(town) && !towns.includes(town)) towns.push(town);
            }
        }
    }
    // A service with no run has no order to tell its towns in: they are told as the map file has them.
    if (listed.runs.length === 0) return [...metres.keys()].filter((town) => counts(town));
    return towns;
}

/**
 * The streets a service ran farthest along, three at most, in the order it ran them. One that held less than a tenth
 * of the service is left out: a car turned through many streets for a block or two.
 */
export function mainStreets(streets: Pick<StreetRidden, 'name' | 'metres'>[]): string[] {
    const whole = streets.reduce((sum, street) => sum + street.metres, 0);
    const longest = new Set(
        streets
            .filter((street) => street.metres >= whole * MAIN)
            .toSorted((a, b) => b.metres - a.metres)
            .slice(0, MAIN_AT_MOST),
    );
    return streets.filter((street) => longest.has(street)).map((street) => street.name);
}

/** The street a bus shares the most of with the service. */
function mainStreet(stretches: SharedStretch[]): string {
    const metres = new Map<string, number>();
    for (const stretch of stretches) metres.set(stretch.street, (metres.get(stretch.street) ?? 0) + stretch.metres);
    return [...metres].toSorted((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}

/** The all-day buses that follow the service, longest first. */
function busesOf(id: string, overlaps: Overlaps): { buses: BusNow[]; covered: number | undefined } {
    const followed = overlaps.services.find((entry) => entry.id === id);
    if (followed === undefined) return { buses: [], covered: undefined };
    const buses = followed.buses
        .filter((bus) => bus.service === 'all-day' && bus.share >= FOLLOWS)
        .toSorted((a, b) => b.share - a.share || byNumber(a.route, b.route))
        .slice(0, BUSES_AT_MOST)
        .map((bus) => ({
            route: bus.route,
            operator: overlaps['bus routes'][bus.route]?.operator ?? '',
            main: spelledOut(mainStreet(bus.stretches)),
        }));
    return { buses, covered: followed.covered['all-day'] };
}

/**
 * What a date records, in words. What ran is told only for a service that ever ran anything but electric cars: an
 * electric line is what a reader takes a tram line to be. An opening with a `from` changed the cars on rails that
 * were already there, so it reads as the change. `mixed` says whether the service ever ran anything but electric cars.
 */
function didOf(what: 'opened' | 'closed', entry: Dated, mixed: boolean): string {
    if (what === 'closed') return 'Closed';
    if (entry.as === undefined) return 'Opened';
    const power = `${entry.as === 'electric' ? 'an' : 'a'} ${entry.as} line`;
    if (entry.from !== undefined) return `Became ${power}`;
    return mixed ? `Opened as ${power}` : 'Opened';
}

/**
 * The first opening and the last closing, for the head of the page. A date that holds for the whole service is told
 * plainly, and otherwise as the first or last of its parts.
 */
function spanOf(events: Event[]): ServicePage['span'] {
    // A change of what ran is not an opening.
    // Nor is a day of the rails before the service's own first day: that one is the street's.
    const opened = events.filter((event) => event.what === 'opened' && !event.change && !event.earlier);
    const closed = events.filter((event) => event.what === 'closed');
    const first = opened[0];
    const last = closed.at(-1);
    return [
        ...(first === undefined
            ? []
            : [
                  {
                      label: opened.length === 1 && first.whole ? 'Opened' : 'First opened',
                      when: first.when,
                      date: first.date,
                  },
              ]),
        ...(last === undefined
            ? []
            : [
                  {
                      label: closed.length === 1 && last.whole ? 'Closed' : 'Last part closed',
                      when: last.when,
                      date: last.date,
                  },
              ]),
    ];
}

/** Fails when two pages share an address, or an address is not plain. */
function checked(told: Told[]): void {
    const slugs = told.flatMap((service) => service.page?.slug ?? []);
    const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
    if (twice !== undefined)
        throw new Error(`Two records of data/rail/services/ give their page the address ${twice}.`);
    const odd = slugs.find((slug) => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/v.test(slug));
    if (odd !== undefined)
        throw new Error(`A record of data/rail/services/ gives its page an address that is not plain: ${odd}.`);
}

/**
 * Every service's page: the services whose record has a `page`, the numbered trams first, then the trams with
 * no number, then the trains. `told` is what the records tell of every service, from `toldOf()`, and `names` the
 * streets' historic names, by today's name. It fails when two pages share an address.
 */
export function servicePages(
    told: Told[],
    network: Network,
    names: FormerNames,
    records: Records,
    overlaps: Overlaps,
    sources: Sources,
    claims: Claim[],
    links: Addresses,
): ServicePage[] {
    checked(told);
    const stretches = network.features.filter((feature) => isStretch(feature));
    const toldOf = new Map(told.map((service) => [service.id, service]));
    const contentOf = new Map(
        told.flatMap((service) => (service.page === undefined ? [] : [[service.id, service.page]])),
    );
    const factsOf = new Map(
        records.services.map((service): [string, Facts] => [
            service.id,
            {
                kind: kindOf(service),
                company: companyOf(records, service),
                ran: ranBy(records, service),
                no: toldOf.get(service.id)?.no,
            },
        ]),
    );
    /** What has a page and rode a stretch of street. */
    const pagesOn = (stretch: Stretch): string[] => servicesOn(stretch).filter((id) => contentOf.has(id));
    const stretchesOf = new Map<string, Stretch[]>();
    for (const stretch of stretches) {
        for (const id of pagesOn(stretch)) stretchesOf.set(id, [...(stretchesOf.get(id) ?? []), stretch]);
    }
    const pieces = new Map(
        [...stretchesOf].map(([service, rode]) => [service, rode.flatMap((stretch) => segments(stretch))]),
    );
    const numberOf = new Map([...factsOf].flatMap(([id, facts]) => (facts.no === undefined ? [] : [[id, facts.no]])));
    // Trams in the order of their numbers, then the trams that had none, by name, then the trains, by company.
    const place = (id: string): [rank: number, name: string] => {
        const title = contentOf.get(id)?.title ?? id;
        const facts = factsOf.get(id);
        if (facts !== undefined && facts.kind !== 'tram') return [2, `${facts.company} ${title}`];
        const number = numberOf.get(id);
        return number !== undefined && /^\d+$/v.test(number) ? [0, number] : [1, title];
    };
    const inOrder = (a: string, b: string): number => {
        const [first, second] = [place(a), place(b)];
        return first[0] - second[0] || byNumber(first[1], second[1]);
    };

    /** The services another one met: first those it shared a street with, then those it only crossed or touched. */
    function met(id: string): ServiceMet[] {
        const shared = new Set((stretchesOf.get(id) ?? []).flatMap((stretch) => pagesOn(stretch)));
        shared.delete(id);
        const mine = pieces.get(id) ?? [];
        const near = [...pieces]
            .filter(([other]) => other !== id && !shared.has(other))
            .filter(([, theirs]) => mine.some((a) => theirs.some((b) => between(a, b) <= MEETS)))
            .map(([other]) => other);
        const named = (other: string, how: ServiceMet['how']): ServiceMet[] => {
            const content = contentOf.get(other);
            const facts = factsOf.get(other);
            return content === undefined || facts === undefined
                ? []
                : [
                      {
                          number: facts.no,
                          type: facts.kind === 'tram' ? 'tram' : 'train',
                          slug: content.slug,
                          heading: headingOf(facts, content.title),
                          how,
                      },
                  ];
        };
        return [
            ...[...shared].toSorted(inOrder).flatMap((other) => named(other, 'shared')),
            ...near.toSorted(inOrder).flatMap((other) => named(other, 'crossed')),
        ];
    }

    const paged = [...contentOf.keys()].toSorted(inOrder);
    const rails = new Map<string, number>();
    for (const { properties } of stretches)
        if (properties.town !== undefined) rails.set(properties.town, (rails.get(properties.town) ?? 0) + 1);
    const claimOf = new Map(claims.map((claim) => [claim.id, claim]));
    return paged.flatMap((id): ServicePage[] => {
        const content = contentOf.get(id);
        const facts = factsOf.get(id);
        const held = toldOf.get(id);
        if (content === undefined || facts === undefined || held === undefined) return [];
        const rode = stretchesOf.get(id) ?? [];
        const towns = townsOf(held, rode, rails);
        const record = records.services.find((service) => service.id === id);
        const runs = (record?.routings ?? []).flatMap((routing) => routing.runs);
        // The notes are numbered in the order the page cites them: its days, its story, its streets, then what is
        // not certain.
        const book = noteBook(claimOf, sources, `data/rail/services/${id}.json`);
        const mixed = held.opened.some((entry) => entry.as !== undefined && entry.as !== 'electric');
        const dated = [
            ...held.opened.map((entry) => ({ what: 'opened' as const, entry })),
            ...held.closed.map((entry) => ({ what: 'closed' as const, entry })),
        ];
        const frame = frameOf(rode);
        const events = dated
            .toSorted((a, b) => a.entry.date.localeCompare(b.entry.date))
            .map(({ what, entry }) => ({
                what,
                change: entry.from !== undefined,
                earlier: entry.earlier === true,
                did: didOf(what, entry, mixed),
                part: entry.part,
                whole: WHOLE.has(entry.part),
                date: entry.date,
                when: inWords(entry.date, entry.when),
                marks: book.cite(entry.claims, entry.against),
            }));
        const story = proseOf(book, content.story, links);
        const streets = streetsOf(held, rode, numberOf, names, towns, book);
        const caveat = content.caveat === undefined ? undefined : paragraphOf(book, content.caveat, links);
        // The opening sentence carries no numbers, so what it says is listed after the rest, by name.
        book.list(
            [...runs.flatMap((run) => run.basis?.claims ?? []), ...(record?.stub?.basis.claims ?? [])],
            'Where it ran',
        );
        book.list(
            facts.ran.flatMap((one) => one.claims),
            record?.stub === undefined ? 'Who ran it' : 'Whose rails they were',
        );
        return [
            {
                id,
                number: facts.no,
                type: facts.kind === 'tram' ? 'tram' : 'train',
                ranBy: facts.ran.map(({ claims: _, ...one }): RanBy => one),
                operator: facts.company,
                lit: { ids: [id] },
                slug: content.slug,
                heading: headingOf(facts, content.title),
                title: content.title,
                towns,
                otherNames: content.otherNames,
                story,
                drawn: held.drawn,
                stub: records.services.some((one) => one.id === id && one.stub !== undefined),
                caveat,
                events,
                span: spanOf(events),
                ends: [...new Set(held.ends.map((end) => spelledOut(end)))],
                metres: Math.round(rode.reduce((sum, stretch) => sum + lengthOf(stretch), 0)),
                streets,
                met: met(id),
                ...busesOf(id, overlaps),
                frame,
                notes: book.notes,
            },
        ];
    });
}

/**
 * Every service of the records, for the index: those with a page in the order of the pages, then those with none, by
 * name. A service with no page is known only from its rails, so its towns and its length are those of the stretches
 * the map has it on.
 */
export function listOf(told: Told[], network: Network, records: Records, pages: ServicePage[]): Listed[] {
    const stretches = network.features.filter((feature) => isStretch(feature));
    const year = (dates: Dated[], which: 'first' | 'last'): string | undefined => {
        const years = dates.map((dated) => dated.date.slice(0, 4)).toSorted();
        return which === 'first' ? years[0] : years.at(-1);
    };
    const paged = pages.flatMap((page): Listed[] => {
        const service = records.services.find((one) => one.id === page.id);
        if (service === undefined) return [];
        // The head of a page tells an opening, a closing or both: `spanOf()` labels each.
        const yearOf = (word: string): string | undefined =>
            page.span.find((fact) => fact.label.includes(word))?.date.slice(0, 4);
        return [
            {
                id: page.id,
                slug: page.slug,
                name: /^\d+$/v.test(page.number ?? '') ? `${page.number ?? ''} · ${page.title}` : page.title,
                route: /^\d+$/v.test(page.number ?? '') ? page.number : undefined,
                called: page.title,
                type: page.type,
                company: operatorOf(service),
                towns: page.towns,
                metres: page.metres,
                drawn: page.drawn,
                opened: yearOf('pened'),
                closed: yearOf('losed'),
            },
        ];
    });
    const held = new Set(pages.map((page) => page.id));
    const unpaged = records.services
        .filter((service) => !held.has(service.id))
        .map((service): Listed => {
            const ridden = stretches.filter((stretch) => servicesOn(stretch).includes(service.id));
            const dates = told.find((one) => one.id === service.id);
            return {
                id: service.id,
                slug: undefined,
                name: calledOf(records, service).name,
                route: undefined,
                called: calledOf(records, service).name,
                type: kindOf(service) === 'tram' ? 'tram' : 'train',
                company: operatorOf(service),
                towns: [...new Set(ridden.flatMap((stretch) => stretch.properties.town ?? []))],
                metres: Math.round(ridden.reduce((sum, stretch) => sum + lengthOf(stretch), 0)),
                drawn: dates?.drawn ?? 'part',
                opened: year(dates?.opened ?? [], 'first'),
                closed: year(dates?.closed ?? [], 'last'),
            };
        })
        .toSorted((a, b) => byNumber(a.name, b.name));
    return [...paged, ...unpaged];
}
