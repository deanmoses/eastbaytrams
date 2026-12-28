// Joins what a company's page is made from into the facts each page shows: the company's record, with the page's own
// words, its services and the map. It reads no file itself: built.ts hands it their contents, and companies.test.ts
// does the same from disk. site/CLAUDE.md says more, under "Company pages".
import type { Cited } from '../cities/types.ts';
import { isStretch } from '../map/drawing.ts';
import { frameOf, labelsOf, lengthOf } from '../map/measure.ts';
import type { Kind, Stretch, Network } from '../map/types.ts';
import { calledOf, kindOf, operatorOf, sourcesOf } from '../rail/records.ts';
import type { Company, Records } from '../rail/records.ts';
import type { Dated, Told } from '../rail/told.ts';
import type { ServicePage, Sources } from '../services/types.ts';
import { inWords } from '../words.ts';
import type { CompanyCity, CompanyPage, CompanyService } from './types.ts';

// A map wider than this, in degrees of longitude, is too far out for street names: it gets the towns' names alone.
const NAMED_WITHIN = 0.12;

/** A company whose record has a page. */
type Paged = Company & { page: NonNullable<Company['page']> };

/** A service with the company that operated it. */
interface Owned {
    id: string;
    kind: Kind;
    /** The company's id. */
    company: string;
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

/**
 * What a company's page calls one of its services. A train's page names its company, as "The Southern Pacific's
 * Shattuck Avenue line": under the company's own heading it is named without it. A service with no page is named as its
 * record names it, or by the tracks it is known from.
 */
function headingOf(called: string, page: ServicePage | undefined): string {
    if (page === undefined) return called;
    return page.type === 'train' ? `The ${page.title} line` : page.heading;
}

/** The page of the company that operated a service, by the service's id: what a service's page links to. */
export function companyPageOf(pages: CompanyPage[], id: string): CompanyPage | undefined {
    return pages.find((page) => page.ids.includes(id));
}

/**
 * Every company's page: the companies whose record has a `page`, the one with the most services first. `told` is what
 * the records tell of every service, `services` the service pages and `cities` the cities with a page, north to
 * south, both of which a company's page links to. It fails when a company that operated a service has no page.
 */
export function companyPages(
    told: Told[],
    network: Network,
    records: Records,
    services: ServicePage[],
    cities: { name: string; slug: string }[],
    sources: Sources,
): CompanyPage[] {
    // What the records tell of a service: the years it opened and closed.
    const listed = new Map(told.map((service) => [service.id, service]));
    const paged = new Map(services.map((page) => [page.id, page]));
    // The services, in the order of the service pages, and one with no page last.
    const order = services.map((page) => page.id);
    const place = (id: string): number => (order.includes(id) ? order.indexOf(id) : Infinity);
    const owned = records.services
        .map((service) => ({
            id: service.id,
            kind: kindOf(service),
            company: operatorOf(service),
            called: calledOf(records, service).name,
        }))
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
        return found === undefined ? undefined : { slug: found.page.slug, title: found.page.title };
    };

    return companies.map((company): CompanyPage => {
        const { page: content } = company;
        const mine = owned.filter((service) => service.company === company.id);
        const ids = new Set(mine.map((service) => service.id));
        const laid = stretches.filter((stretch) => idsOn(stretch).some((id) => ids.has(id)));
        /** The kinds of service the company had on a stretch of street. */
        const kindsOn = (stretch: Stretch): Kind[] => [
            ...new Set(idsOn(stretch).flatMap((id) => (ids.has(id) ? (kinds.get(id) ?? []) : []))),
        ];
        const ridden = (id: string): Stretch[] => laid.filter((stretch) => idsOn(stretch).includes(id));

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
                    group,
                    kind: service.kind,
                    metres: total(own),
                    opened: yearOf(listed.get(service.id)?.opened, 'first'),
                    closed: yearOf(listed.get(service.id)?.closed, 'last'),
                    told: toldBy.map((other) => ({ slug: other.slug, heading: other.heading })),
                },
            ];
        });

        const here = cities.flatMap((city): CompanyCity[] => {
            const inside = laid.filter((stretch) => stretch.properties.town === city.name);
            return inside.length === 0 ? [] : [{ name: city.name, slug: city.slug, metres: total(inside) }];
        });

        const frame = frameOf(laid);
        // What the rails rest on, and what shows the company's services on them.
        const read = new Set([
            ...laid.flatMap((stretch) => stretch.properties.evidence.flatMap((claim) => claim.source ?? [])),
            ...records.services.filter((service) => ids.has(service.id)).flatMap((service) => sourcesOf(service)),
        ]);
        const cited: Cited[] = [
            ...(content.dates ?? []).map((dated) => dated.source),
            ...(content.sources ?? []),
            ...Object.entries(sources.sources)
                .filter(([id]) => read.has(id))
                .map(([, source]) => ({ title: `${source.title}, ${source.creator}`, url: source.url })),
        ];
        return {
            id: company.id,
            slug: content.slug,
            name: company.name,
            title: content.title,
            summary: content.summary,
            ids: [...ids],
            events: (content.dates ?? [])
                .map((dated) => ({
                    date: dated.date,
                    when: inWords(dated.date, dated.when),
                    label: dated.label,
                    what: dated.what,
                    source: dated.source,
                }))
                .toSorted((a, b) => a.date.localeCompare(b.date)),
            history: content.history ?? [],
            uncertain: content.uncertain ?? [],
            services: (['numbered', 'tram', 'train'] satisfies CompanyService['group'][]).flatMap((group) =>
                shown.filter((service) => service.group === group),
            ),
            cities: here,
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
            into: link(company.successor?.company),
            tookIn: companies
                .filter((other) => other.successor?.company === company.id)
                .map((other) => ({ slug: other.page.slug, title: other.page.title })),
            // The map lights a kind of service on a stretch of street where a service of that kind there has one
            // of these ids. So a street two companies used, as route 1's in Richmond, is lit for each.
            lit: { ids: [...ids] },
            frame,
            labels: frame === undefined || frame[2] - frame[0] > NAMED_WITHIN ? [] : labelsOf(laid, stretches, frame),
            // A source cited twice is listed once.
            sources: cited.filter((source, index) => cited.findIndex((other) => other.url === source.url) === index),
        };
    });
}
