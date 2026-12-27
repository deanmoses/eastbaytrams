// Joins the files a system page is made from into the facts each page shows. It reads no file itself: built.ts hands
// it their contents, and systems.test.ts does the same from disk. site/CLAUDE.md says more, under "System pages".
import type { Cited } from '../cities/types.ts';
import { isLine, strands } from '../map/drawing.ts';
import type { Kind, Line, Network, Selection } from '../map/types.ts';
import { frameOf, inWords, labelsOf, lengthOf } from '../routes/routes.ts';
import type { ListedRoute, RouteList, RoutePage, Sources } from '../routes/types.ts';
import type { SystemCity, SystemContents, SystemLine, SystemPage } from './types.ts';

const PLAIN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/v;

// A map wider than this, in degrees of longitude, is too far out for street names: it gets the towns' names alone.
const NAMED_WITHIN = 0.12;

// The company a line of the track layer is named after, as in `Key Route: Berkeley line`.
const OF_COMPANY = /^[^:]+: /v;

/** Fails when the systems file and the network file disagree about the companies, or two systems share an address. */
function checked(contents: SystemContents, listed: ListedRoute[]): void {
    const slugs = contents.systems.map((system) => system.slug);
    const odd = slugs.find((slug, index) => slugs.indexOf(slug) !== index || !PLAIN.test(slug));
    if (odd !== undefined) throw new Error(`data/systems.json has an address twice, or one that is not plain: ${odd}.`);
    const claimed = contents.systems.flatMap((system) => system.companies);
    const twice = claimed.find((company, index) => claimed.indexOf(company) !== index);
    if (twice !== undefined) throw new Error(`data/systems.json puts the company ${twice} in two systems.`);
    const companies = new Set(listed.map((line) => line.company));
    const lost = listed.find((line) => !claimed.includes(line.company));
    if (lost !== undefined)
        throw new Error(
            `maps/network/network.json gives ${lost.id} the company ${lost.company}, which no system of ` +
                `data/systems.json covers.`,
        );
    const stale = claimed.find((company) => !companies.has(company));
    if (stale !== undefined)
        throw new Error(
            `data/systems.json names the company ${stale}, which no line of maps/network/network.json has.`,
        );
    const nowhere = contents.systems.find((system) => system.into !== undefined && !slugs.includes(system.into));
    if (nowhere !== undefined)
        throw new Error(
            `data/systems.json merges ${nowhere.slug} into ${nowhere.into ?? ''}, which is no system of the file.`,
        );
}

const total = (lines: Line[]): number => Math.round(lines.reduce((sum, line) => sum + lengthOf(line), 0));

/** The ids of every route and track line on a stretch of street. */
const idsOn = (line: Line): string[] => [
    ...(line.properties.routes ?? []).map((use) => use.id),
    ...(line.properties.track_lines ?? []).map((use) => use.id),
];

/** One kind of line on one stretch of street, as a name to compare by. */
const strandName = (line: Line, kind: Kind): string => `${kind} ${line.geometry.coordinates.flat().join(',')}`;

/**
 * What the map is asked to light for a system, and how far that misses. The map's filters choose lines by kind and by
 * track line, and cannot choose "these routes or those track lines". So each filter that could fit is tried against
 * the system's own lines, and the one that lights all of them and the least besides is kept.
 */
function litFor(network: Network, own: Set<string>, kinds: Kind[], track: string[]): { lit: Selection; extra: Line[] } {
    // The plainest first: of two that do as well, the first is kept.
    const tries: Selection[] = [{ kinds }, { track }, { kinds, track }];
    const scored = tries.map((lit) => {
        const chosen = strands(network, undefined, lit).filter((strand) => strand.lit);
        const names = new Set(chosen.map((strand) => strandName(strand.line, strand.kind)));
        return {
            lit,
            missed: [...own].filter((name) => !names.has(name)).length,
            extra: chosen.filter((strand) => !own.has(strandName(strand.line, strand.kind))).map(({ line }) => line),
        };
    });
    const [best] = scored.toSorted((a, b) => a.missed - b.missed || a.extra.length - b.extra.length);
    if (best === undefined) throw new Error('No filter was tried for a system.');
    return best;
}

/** The year of the earliest or the latest of a line's openings or closings. */
function yearOf(dates: ListedRoute['opened'], which: 'first' | 'last'): string | undefined {
    const years = (dates ?? []).map((dated) => dated.date.slice(0, 4)).toSorted();
    return which === 'first' ? years[0] : years.at(-1);
}

/**
 * What a system's page calls one of its lines. A train's page names its company, as "The Southern Pacific's Shattuck
 * Avenue line", and so does the track layer, as `Key Route: Berkeley line`: under the system's own heading the line
 * is named without it.
 */
function headingOf(line: ListedRoute, page: RoutePage | undefined): string {
    if (page === undefined) return line.name.replace(OF_COMPANY, '');
    return page.kind === 'train' ? `The ${page.title} line` : page.heading;
}

/** The system of a route or a line of the network file, by its id: what a line's page links to. */
export function systemOf(pages: SystemPage[], id: string): SystemPage | undefined {
    return pages.find((page) => page.ids.includes(id));
}

/**
 * Every system's page, in the order of the systems file. `routes` is the route pages and `cities` the cities with a
 * page, north to south, both of which a system's page links to. It fails when the systems file leaves a company of
 * the network file out.
 */
export function systemPages(
    contents: SystemContents,
    list: RouteList,
    network: Network,
    routes: RoutePage[],
    cities: { name: string; slug: string }[],
    sources: Sources,
): SystemPage[] {
    const listed = [...list.routes.lines, ...list.track.lines];
    checked(contents, listed);
    const stretches = network.features.filter((feature) => isLine(feature));
    const paged = new Map(routes.map((route) => [route.id, route]));
    const numbered = new Set(list.routes.lines.map((route) => route.id));
    const kindOf = new Map(listed.map((line) => [line.id, line.kind]));
    const systemOfId = new Map(
        contents.systems.flatMap((system) =>
            listed.filter((line) => system.companies.includes(line.company)).map((line) => [line.id, system.name]),
        ),
    );
    const link = (slug: string | undefined) => {
        const found = contents.systems.find((system) => system.slug === slug);
        return found === undefined ? undefined : { slug: found.slug, title: found.title };
    };

    return contents.systems.map((system): SystemPage => {
        const mine = listed.filter((line) => system.companies.includes(line.company));
        const ids = new Set(mine.map((line) => line.id));
        const lines = stretches.filter((line) => idsOn(line).some((id) => ids.has(id)));
        /** The kinds of line the system had on a stretch of street. */
        const kindsOn = (line: Line): Kind[] => [
            ...new Set(idsOn(line).flatMap((id) => (ids.has(id) ? (kindOf.get(id) ?? []) : []))),
        ];
        const ridden = (id: string): Line[] => lines.filter((line) => idsOn(line).includes(id));

        const shown = mine.flatMap((line): SystemLine[] => {
            const page = paged.get(line.id);
            const own = ridden(line.id);
            const isRoute = numbered.has(line.id);
            // The numbered routes that ran on its rails. A train only shared a street with one, on rails of its own.
            const carried =
                line.kind === 'tram' && !isRoute
                    ? routes.filter(
                          (route) => route.kind === 'route' && own.some((stretch) => idsOn(stretch).includes(route.id)),
                      )
                    : [];
            // A tram line of the track layer with no page is a grouping of streets made for reading the maps, and
            // the same rails as the numbered routes of its own system that ran on it, whose pages tell it. So it
            // is left off, unless the routes on its rails were another system's, as the Key System's route 1 was on
            // the East Shore and Suburban's first line: then it is named, with those routes.
            if (page === undefined && line.kind === 'tram' && carried.some((route) => ids.has(route.id))) return [];
            const told = page === undefined ? carried : [];
            let group: SystemLine['group'] = 'train';
            if (isRoute) group = 'route';
            else if (line.kind === 'tram') group = 'tram';
            return [
                {
                    id: line.id,
                    slug: page?.slug,
                    heading: headingOf(line, page),
                    group,
                    kind: line.kind,
                    metres: total(own),
                    opened: yearOf(line.opened, 'first'),
                    closed: yearOf(line.closed, 'last'),
                    told: told.map((route) => ({ slug: route.slug, heading: route.heading })),
                },
            ];
        });

        const here = cities.flatMap((city): SystemCity[] => {
            const inside = lines.filter((line) => line.properties.town === city.name);
            return inside.length === 0 ? [] : [{ name: city.name, slug: city.slug, metres: total(inside) }];
        });

        const own = new Set(lines.flatMap((line) => kindsOn(line).map((kind) => strandName(line, kind))));
        const { lit, extra } = litFor(
            network,
            own,
            [...new Set(mine.map((line) => line.kind))],
            list.track.lines.filter((line) => ids.has(line.id)).map((line) => line.id),
        );
        const alsoLit = [
            ...new Set(extra.flatMap((line) => idsOn(line).flatMap((id) => systemOfId.get(id) ?? []))),
        ].filter((name) => name !== system.name);

        const frame = frameOf(lines);
        const read = new Set(lines.flatMap((line) => line.properties.evidence.flatMap((claim) => claim.source ?? [])));
        const cited: Cited[] = [
            ...(system.dates ?? []).map((dated) => dated.source),
            ...(system.sources ?? []),
            ...Object.entries(sources.sources)
                .filter(([id]) => read.has(id))
                .map(([, source]) => ({ title: `${source.title}, ${source.maker}`, url: source.url })),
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
                opened: mine.flatMap((line) => yearOf(line.opened, 'first') ?? []).toSorted()[0],
                closed: mine
                    .flatMap((line) => yearOf(line.closed, 'last') ?? [])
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
            lit,
            alsoLit,
            frame,
            labels: frame === undefined || frame[2] - frame[0] > NAMED_WITHIN ? [] : labelsOf(lines, stretches, frame),
            // A source cited twice is listed once.
            sources: cited.filter((source, index) => cited.findIndex((other) => other.url === source.url) === index),
        };
    });
}
