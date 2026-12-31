// Joins what a company's page is made from into the facts each page shows: the company's record, with the page's own
// words, its services and the map. It reads no file itself: built.ts hands it their contents, and companies.test.ts
// does the same from disk. .claude/rules/site-history-pages.md says more.
import { isStretch } from '../map/drawing.ts';
import { frameOf, lengthOf } from '../map/measure.ts';
import type { Kind, Stretch, Network } from '../map/types.ts';
import { byDate, calledOf, kindOf, ranOf, sourcesOf } from '../rail/records.ts';
import type { Company, Records } from '../rail/records.ts';
import type { Claim, Dated, Told } from '../rail/told.ts';
import { noteBook } from '../sources/notes.ts';
import type { Addresses } from '../links/links.ts';
import { datedOf, proseOf, worksOf } from '../sources/prose.ts';
import { numbered } from '../words.ts';
import type { ServicePage, Sources } from '../services/types.ts';
import type { CompanyTown, CompanyPage, CompanyService } from './types.ts';

/** A company whose record has a page. */
type Paged = Company & { page: NonNullable<Company['page']> };

/** A service with a company that ran it: a service two companies ran is here once for each. */
interface Owned {
    id: string;
    kind: Kind;
    /** The company's id. */
    company: string;
    /** The company the service passed to from this one, by id. The last company to run it has none. */
    later: string | undefined;
}

/** Fails when a service's company has no page, or two companies share an address. */
function checked(paged: Paged[], owned: Owned[]): void {
    const slugs = paged.map((company) => company.page.slug);
    const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
    if (twice !== undefined)
        throw new Error(`Two records of data/rail/companies/ give their page the address ${twice}.`);
    const lost = owned.find((service) => paged.every((company) => company.id !== service.company));
    if (lost !== undefined)
        throw new Error(
            `data/rail/services/${lost.id}.json was run by ${lost.company}, whose record in ` +
                `data/rail/companies/ has no page.`,
        );
}

const total = (some: Stretch[]): number => Math.round(some.reduce((sum, stretch) => sum + lengthOf(stretch), 0));

/** The ids of every service on a stretch of street, each once. */
const idsOn = (stretch: Stretch): string[] => [...new Set(stretch.properties.services.map((use) => use.id))];

/** The year of the earliest or the latest of a service's openings or closings. */
function yearOf(dates: Dated[] | undefined, which: 'first' | 'last'): string | undefined {
    const years = (dates ?? []).map((dated) => dated.date.slice(0, 4)).toSorted();
    return which === 'first' ? years[0] : years.at(-1);
}

/** A company's name inside a sentence. One whose title has "The" takes it: "the Key System", "Oakland Traction". */
const inWords = (company: { name: string; page: { title: string } }): string =>
    company.page.title.startsWith(`The ${company.name}`) ? `the ${company.name}` : company.name;

/**
 * What a company's page calls one of its services. A train's page names its company, as "The Southern Pacific's
 * Shattuck Avenue line": under the company's own heading it is named without it. A service with no page is named as its
 * record names it, or by the tracks it is known from.
 */
function headingOf(called: string, page: ServicePage | undefined): string {
    if (page === undefined) return called;
    return page.type === 'train' ? `The ${page.title} line` : page.heading;
}

/**
 * Every company's page: the companies whose record has a `page`, the one with the most services first. `told` is what
 * the records tell of every service, `services` the service pages and `towns` the towns with a page, north to
 * south, both of which a company's page links to. It fails when a company that operated a service has no page.
 */
export function companyPages(
    told: Told[],
    network: Network,
    records: Records,
    services: ServicePage[],
    towns: { name: string; slug: string }[],
    sources: Sources,
    claims: Claim[],
    links: Addresses,
): CompanyPage[] {
    const claimOf = new Map(claims.map((claim) => [claim.id, claim]));
    // What the records tell of a service: the years it opened and closed.
    const listed = new Map(told.map((service) => [service.id, service]));
    const paged = new Map(services.map((page) => [page.id, page]));
    // The services, in the order of the service pages, and one with no page last.
    const order = services.map((page) => page.id);
    const place = (id: string): number => (order.includes(id) ? order.indexOf(id) : Infinity);
    const owned = records.services
        .flatMap((service) => {
            const ran = ranOf(records, service);
            return ran.map((one, at) => ({
                id: service.id,
                kind: kindOf(service),
                company: one.company,
                later: ran[at + 1]?.company,
                called: calledOf(records, service).name,
            }));
        })
        .toSorted((a, b) => place(a.id) - place(b.id) || a.id.localeCompare(b.id));
    const count = (company: Company): number => owned.filter((service) => service.company === company.id).length;
    const companies = records.companies
        .flatMap((company): Paged[] => (company.page === undefined ? [] : [{ ...company, page: company.page }]))
        .toSorted((a, b) => count(b) - count(a) || a.id.localeCompare(b.id));
    checked(companies, owned);
    const stretches = network.features.filter((feature) => isStretch(feature));
    const kinds = new Map(owned.map((service) => [service.id, service.kind]));
    const link = (id: string | undefined) => {
        const found = companies.find((company) => company.id === id);
        return found === undefined
            ? undefined
            : { slug: found.page.slug, title: found.page.title, inWords: inWords(found) };
    };

    return companies.map((company): CompanyPage => {
        const { page: content } = company;
        const mine = owned.filter((service) => service.company === company.id);
        const ids = new Set(mine.map((service) => service.id));
        // A service it handed on kept running, and on rails laid later and on other companies' rails. So such a
        // service counts for this company only on the rails that were its own.
        const handedOn = new Set(mine.flatMap((service) => (service.later === undefined ? [] : [service.id])));
        const rails = new Set(
            records.tracks.flatMap((track) =>
                (track.owners ?? []).some((owner) => owner.company === company.id) ? [track.id] : [],
            ),
        );
        /** The company's services on a stretch of street, by id, each once. */
        const mineOn = (stretch: Stretch): string[] => [
            ...new Set(
                stretch.properties.services.flatMap((use) =>
                    ids.has(use.id) && (!handedOn.has(use.id) || rails.has(use.track)) ? [use.id] : [],
                ),
            ),
        ];
        const laid = stretches.filter((stretch) => mineOn(stretch).length > 0);
        /** The kinds of service the company had on a stretch of street. */
        const kindsOn = (stretch: Stretch): Kind[] => [
            ...new Set(mineOn(stretch).flatMap((id) => kinds.get(id) ?? [])),
        ];
        const ridden = (id: string): Stretch[] => laid.filter((stretch) => mineOn(stretch).includes(id));
        // The tracks the map lights its services on: every track of a service it ran to the end, and its own rails.
        const lit = new Set([
            ...rails,
            ...stretches.flatMap((stretch) =>
                stretch.properties.services.flatMap((use) =>
                    ids.has(use.id) && !handedOn.has(use.id) ? [use.track] : [],
                ),
            ),
        ]);

        const shown = mine.flatMap((service): CompanyService[] => {
            const page = paged.get(service.id);
            const own = ridden(service.id);
            const isNumbered = page?.type === 'tram' && page.number !== undefined;
            // The numbered trams that ran on its rails. A train only shared a street with one, on rails of its own.
            const carried =
                service.kind === 'tram' && !isNumbered
                    ? services.filter(
                          (other) =>
                              other.type === 'tram' &&
                              other.number !== undefined &&
                              own.some((stretch) => idsOn(stretch).includes(other.id)),
                      )
                    : [];
            // A tram service with no page is known only from its rails, and where numbered trams of its own company
            // ran on them their pages tell it. So it is left off, unless the numbered trams on its rails were
            // another company's: then it is named, with those.
            if (page === undefined && service.kind === 'tram' && carried.some((other) => ids.has(other.id))) return [];
            const toldBy = page === undefined ? carried : [];
            let group: CompanyService['group'] = 'train';
            if (isNumbered) group = 'numbered';
            else if (service.kind === 'tram') group = 'tram';
            return [
                {
                    id: service.id,
                    slug: page?.slug,
                    heading: headingOf(service.called, page),
                    ...numbered(page, headingOf(service.called, page)),
                    group,
                    kind: service.kind,
                    metres: total(own),
                    opened: yearOf(listed.get(service.id)?.opened, 'first'),
                    closed: yearOf(listed.get(service.id)?.closed, 'last'),
                    told: toldBy.map((other) => ({ slug: other.slug, heading: other.heading })),
                    later: link(service.later),
                },
            ];
        });

        const here = towns.flatMap((town): CompanyTown[] => {
            const inside = laid.filter((stretch) => stretch.properties.town === town.name);
            // The lines counted are those the page lists, so that a town's count is of lines a reader can find on it.
            const lines = shown.filter((service) => inside.some((stretch) => mineOn(stretch).includes(service.id)));
            return inside.length === 0
                ? []
                : [{ name: town.name, slug: town.slug, lines: lines.length, metres: total(inside) }];
        });

        const frame = frameOf(laid);
        // What the rails rest on, and what shows the company's services on them.
        const read = new Set([
            ...laid.flatMap((stretch) => stretch.properties.evidence.flatMap((claim) => claim.source ?? [])),
            ...records.services.filter((service) => ids.has(service.id)).flatMap((service) => sourcesOf(service)),
        ]);
        // The notes are numbered in the order the page cites them: its dates, its story, then what is not certain.
        const book = noteBook(claimOf, sources, `data/rail/companies/${company.id}.json`);
        const events = (content.dates ?? [])
            .toSorted((a, b) => byDate(a.date, b.date))
            .map((dated) => datedOf(book, dated));
        const story = proseOf(book, content.story, links);
        const uncertain = proseOf(book, content.uncertain, links);
        return {
            id: company.id,
            slug: content.slug,
            name: company.name,
            inWords: inWords(company),
            title: content.title,
            summary: content.summary,
            beganWith: content.began,
            ids: [...ids],
            events,
            story,
            uncertain,
            services: (['numbered', 'tram', 'train'] satisfies CompanyService['group'][]).flatMap((group) =>
                shown.filter((service) => service.group === group),
            ),
            towns: here,
            ran: {
                opened: mine.flatMap((service) => yearOf(listed.get(service.id)?.opened, 'first') ?? []).toSorted()[0],
                closed: mine
                    .flatMap((service) => yearOf(listed.get(service.id)?.closed, 'last') ?? [])
                    .toSorted()
                    .at(-1),
            },
            metres: {
                tram: total(laid.filter((stretch) => kindsOn(stretch).includes('tram'))),
                train: total(laid.filter((stretch) => kindsOn(stretch).some((kind) => kind !== 'tram'))),
            },
            began:
                company.when !== undefined && 'from' in company.when ? company.when.from.date.slice(0, 4) : undefined,
            ended: company.when !== undefined && 'to' in company.when ? company.when.to.date.slice(0, 4) : undefined,
            into: link(company.successor?.company),
            tookIn: companies
                .filter((other) => other.successor?.company === company.id)
                .flatMap((other) => link(other.id) ?? []),
            // The map lights a kind of service on a stretch of street where a service of that kind there has one
            // of these ids, on one of these tracks. So a street two companies used, as route 1's in Richmond, is
            // lit for each, and a service the company handed on is lit on the company's own rails alone.
            lit: { ids: [...ids], tracks: [...lit].toSorted() },
            frame,
            notes: book.notes,
            works: worksOf(book, sources, read),
        };
    });
}
