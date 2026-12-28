// Joins the files a system page is made from into the facts each page shows. It reads no file itself: built.ts hands
// it their contents, and systems.test.ts does the same from disk. site/CLAUDE.md says more, under "System pages".
import type { Cited } from '../cities/types.ts';
import { isLine } from '../map/drawing.ts';
import type { Kind, Line, Network } from '../map/types.ts';
import { calledOf, companyOf, kindOf, sourcesOf } from '../rail/records.ts';
import type { Records } from '../rail/records.ts';
import { frameOf, labelsOf, lengthOf } from '../map/measure.ts';
import { inWords } from '../words.ts';
import type { Dated, Told } from '../rail/told.ts';
import type { ServicePage, Sources } from '../services/types.ts';
import type { SystemCity, SystemContents, SystemLine, SystemPage } from './types.ts';

const PLAIN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/v;

// A map wider than this, in degrees of longitude, is too far out for street names: it gets the towns' names alone.
const NAMED_WITHIN = 0.12;

/** A service with the name a page gives the company that ran it. */
interface Owned {
    id: string;
    kind: Kind;
    company: string;
}

/** Fails when the systems file and the records disagree about the companies, or two systems share an address. */
function checked(contents: SystemContents, owned: Owned[]): void {
    const slugs = contents.systems.map((system) => system.slug);
    const odd = slugs.find((slug, index) => slugs.indexOf(slug) !== index || !PLAIN.test(slug));
    if (odd !== undefined) throw new Error(`data/systems.json has an address twice, or one that is not plain: ${odd}.`);
    const claimed = contents.systems.flatMap((system) => system.companies);
    const twice = claimed.find((company, index) => claimed.indexOf(company) !== index);
    if (twice !== undefined) throw new Error(`data/systems.json puts the company ${twice} in two systems.`);
    const companies = new Set(owned.map((service) => service.company));
    const lost = owned.find((service) => !claimed.includes(service.company));
    if (lost !== undefined)
        throw new Error(
            `data/rail/services/${lost.id}.json was run by ${lost.company}, which no system of ` +
                `data/systems.json covers.`,
        );
    const stale = claimed.find((company) => !companies.has(company));
    if (stale !== undefined)
        throw new Error(`data/systems.json names the company ${stale}, which ran no service of data/rail/services/.`);
    const nowhere = contents.systems.find((system) => system.into !== undefined && !slugs.includes(system.into));
    if (nowhere !== undefined)
        throw new Error(
            `data/systems.json merges ${nowhere.slug} into ${nowhere.into ?? ''}, which is no system of the file.`,
        );
}

const total = (lines: Line[]): number => Math.round(lines.reduce((sum, line) => sum + lengthOf(line), 0));

/** The ids of every service on a stretch of street, each once. */
const idsOn = (line: Line): string[] => [...new Set(line.properties.services.map((use) => use.id))];

/** The year of the earliest or the latest of a line's openings or closings. */
function yearOf(dates: Dated[] | undefined, which: 'first' | 'last'): string | undefined {
    const years = (dates ?? []).map((dated) => dated.date.slice(0, 4)).toSorted();
    return which === 'first' ? years[0] : years.at(-1);
}

/**
 * What a system's page calls one of its lines. A train's page names its company, as "The Southern Pacific's Shattuck
 * Avenue line": under the system's own heading the line is named without it. A service with no page is named as its
 * record names it, or by the tracks it is known from.
 */
function headingOf(called: string, page: ServicePage | undefined): string {
    if (page === undefined) return called;
    return page.type === 'train' ? `The ${page.title} line` : page.heading;
}

/** The system of a service, by its id: what a line's page links to. */
export function systemOf(pages: SystemPage[], id: string): SystemPage | undefined {
    return pages.find((page) => page.ids.includes(id));
}

/**
 * Every system's page, in the order of the systems file. `services` is what the records tell of every service,
 * `routes` the route pages and `cities` the cities with a page, north to south, both of which a system's page links
 * to. It fails when the systems file leaves out a company
 * that ran a service.
 */
export function systemPages(
    contents: SystemContents,
    services: Told[],
    network: Network,
    records: Records,
    routes: ServicePage[],
    cities: { name: string; slug: string }[],
    sources: Sources,
): SystemPage[] {
    // What the records tell of a service: the years it opened and closed.
    const listed = new Map(services.map((line) => [line.id, line]));
    const paged = new Map(routes.map((route) => [route.id, route]));
    // The services, in the order of the route pages, and one with no page last.
    const order = routes.map((route) => route.id);
    const place = (id: string): number => (order.includes(id) ? order.indexOf(id) : Infinity);
    const owned = records.services
        .map((service) => ({
            id: service.id,
            kind: kindOf(service),
            company: companyOf(records, service),
            called: calledOf(records, service).name,
        }))
        .toSorted((a, b) => place(a.id) - place(b.id) || a.id.localeCompare(b.id));
    checked(contents, owned);
    const stretches = network.features.filter((feature) => isLine(feature));
    const kinds = new Map(owned.map((service) => [service.id, service.kind]));
    const link = (slug: string | undefined) => {
        const found = contents.systems.find((system) => system.slug === slug);
        return found === undefined ? undefined : { slug: found.slug, title: found.title };
    };

    return contents.systems.map((system): SystemPage => {
        const mine = owned.filter((service) => system.companies.includes(service.company));
        const ids = new Set(mine.map((line) => line.id));
        const lines = stretches.filter((line) => idsOn(line).some((id) => ids.has(id)));
        /** The kinds of line the system had on a stretch of street. */
        const kindsOn = (line: Line): Kind[] => [
            ...new Set(idsOn(line).flatMap((id) => (ids.has(id) ? (kinds.get(id) ?? []) : []))),
        ];
        const ridden = (id: string): Line[] => lines.filter((line) => idsOn(line).includes(id));

        const shown = mine.flatMap((line): SystemLine[] => {
            const page = paged.get(line.id);
            const own = ridden(line.id);
            const isRoute = page?.type === 'tram' && page.number !== undefined;
            // The numbered routes that ran on its rails. A train only shared a street with one, on rails of its own.
            const carried =
                line.kind === 'tram' && !isRoute
                    ? routes.filter(
                          (route) =>
                              route.type === 'tram' &&
                              route.number !== undefined &&
                              own.some((stretch) => idsOn(stretch).includes(route.id)),
                      )
                    : [];
            // A tram service with no page is known only from its rails, and where numbered routes of its own system
            // ran on them their pages tell it. So it is left off, unless the routes on its rails were another
            // system's: then it is named, with those routes.
            if (page === undefined && line.kind === 'tram' && carried.some((route) => ids.has(route.id))) return [];
            const told = page === undefined ? carried : [];
            let group: SystemLine['group'] = 'train';
            if (isRoute) group = 'route';
            else if (line.kind === 'tram') group = 'tram';
            return [
                {
                    id: line.id,
                    slug: page?.slug,
                    heading: headingOf(line.called, page),
                    group,
                    kind: line.kind,
                    metres: total(own),
                    opened: yearOf(listed.get(line.id)?.opened, 'first'),
                    closed: yearOf(listed.get(line.id)?.closed, 'last'),
                    told: told.map((route) => ({ slug: route.slug, heading: route.heading })),
                },
            ];
        });

        const here = cities.flatMap((city): SystemCity[] => {
            const inside = lines.filter((line) => line.properties.town === city.name);
            return inside.length === 0 ? [] : [{ name: city.name, slug: city.slug, metres: total(inside) }];
        });

        const frame = frameOf(lines);
        // What the rails rest on, and what shows the system's services on them.
        const read = new Set([
            ...lines.flatMap((line) => line.properties.evidence.flatMap((claim) => claim.source ?? [])),
            ...records.services.filter((service) => ids.has(service.id)).flatMap((service) => sourcesOf(service)),
        ]);
        const cited: Cited[] = [
            ...(system.dates ?? []).map((dated) => dated.source),
            ...(system.sources ?? []),
            ...Object.entries(sources.sources)
                .filter(([id]) => read.has(id))
                .map(([, source]) => ({ title: `${source.title}, ${source.creator}`, url: source.url })),
        ];
        return {
            slug: system.slug,
            name: system.name,
            title: system.title,
            summary: system.summary,
            companies: system.companies,
            ids: [...ids],
            events: (system.dates ?? [])
                .map((dated) => ({
                    date: dated.date,
                    when: inWords(dated.date, dated.when),
                    label: dated.label,
                    what: dated.what,
                    source: dated.source,
                }))
                .toSorted((a, b) => a.date.localeCompare(b.date)),
            history: system.history ?? [],
            uncertain: system.uncertain ?? [],
            lines: (['route', 'tram', 'train'] satisfies SystemLine['group'][]).flatMap((group) =>
                shown.filter((line) => line.group === group),
            ),
            cities: here,
            ran: {
                opened: mine.flatMap((line) => yearOf(listed.get(line.id)?.opened, 'first') ?? []).toSorted()[0],
                closed: mine
                    .flatMap((line) => yearOf(listed.get(line.id)?.closed, 'last') ?? [])
                    .toSorted()
                    .at(-1),
            },
            metres: {
                tram: total(lines.filter((line) => kindsOn(line).includes('tram'))),
                train: total(lines.filter((line) => kindsOn(line).some((kind) => kind !== 'tram'))),
            },
            into: link(system.into),
            tookIn: contents.systems
                .filter((other) => other.into === system.slug)
                .map((other) => ({ slug: other.slug, title: other.title })),
            // The map lights a kind of line on a stretch of street where a service of that kind there has one of
            // these ids. So a street two systems used, as route 1's in Richmond, is lit for each.
            lit: { ids: [...ids] },
            frame,
            labels: frame === undefined || frame[2] - frame[0] > NAMED_WITHIN ? [] : labelsOf(lines, stretches, frame),
            // A source cited twice is listed once.
            sources: cited.filter((source, index) => cited.findIndex((other) => other.url === source.url) === index),
        };
    });
}
