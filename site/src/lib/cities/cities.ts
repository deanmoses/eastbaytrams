// Joins the files a city page is made from into the facts each page shows. It reads no file itself: built.ts hands it
// their contents, and cities.test.ts does the same from disk. site/CLAUDE.md says more, under "City pages".
import { isLine } from '../map/drawing.ts';
import type { Kind, Line, Network } from '../map/types.ts';
import { frameOf, inWords, labelsOf, lengthOf, spelledOut, untilOf } from '../routes/routes.ts';
import type { RouteList, RoutePage, Sources } from '../routes/types.ts';
import type {
    Cited,
    CityContents,
    CityDate,
    CityEvent,
    CityPage,
    Remnants,
    RouteHere,
    StreetHere,
    Town,
    TrainHere,
} from './types.ts';

const PLAIN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/v;

/** Fails when the files disagree about which cities there are, or two pages or two remnants share a name. */
function checked(contents: CityContents, remnants: Remnants, towns: Town[], routes: RoutePage[]): void {
    const names = contents.cities.map((city) => city.name);
    const limits = towns.map((town) => town.name);
    if (names.join(', ') !== limits.join(', '))
        throw new Error(
            `data/cities.json and maps/network/data/towns.json do not hold the same cities in the same order: ` +
                `${names.join(', ')} against ${limits.join(', ')}.`,
        );
    const slugs = contents.cities.map((city) => city.slug);
    const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
    if (twice !== undefined) throw new Error(`data/cities.json gives two cities the address ${twice}.`);
    const odd = slugs.find((slug) => !PLAIN.test(slug));
    if (odd !== undefined) throw new Error(`data/cities.json has an address that is not plain: ${odd}.`);
    const ids = remnants.remnants.map((remnant) => remnant.id);
    const again = ids.find((id, index) => ids.indexOf(id) !== index || !PLAIN.test(id));
    if (again !== undefined) throw new Error(`data/remnants.json has an id twice, or one that is not plain: ${again}.`);
    const lost = remnants.remnants.find((remnant) => !names.includes(remnant.town));
    if (lost !== undefined)
        throw new Error(`data/remnants.json puts ${lost.id} in ${lost.town}, which is no city of data/cities.json.`);
    const stray = routes.flatMap((route) => route.towns).find((town) => !names.includes(town));
    if (stray !== undefined)
        throw new Error(`data/routes.json names the town ${stray}, which is no city of data/cities.json.`);
}

const total = (lines: Line[]): number => Math.round(lines.reduce((sum, line) => sum + lengthOf(line), 0));

/** The first or last tram, in words. */
function eventOf(entry: CityDate | undefined): CityEvent | undefined {
    if (entry === undefined) return undefined;
    return { date: entry.date, when: inWords(entry.date, entry.when), what: entry.what, source: entry.source };
}

/** The streets of a city that carried rails, longest first, each with what it was called then in that city. */
function streetsOf(
    city: string,
    lines: Line[],
    names: RouteList['names'],
    firstOf: (line: Line) => string | undefined,
): StreetHere[] {
    const streets = [...new Set(lines.map((line) => line.properties.street))];
    return streets
        .map((street) => {
            const stretches = lines.filter((line) => line.properties.street === street);
            const kinds = new Set(stretches.flatMap((line) => line.properties.kinds));
            const first = stretches.flatMap((line) => firstOf(line) ?? []).toSorted()[0];
            return {
                name: spelledOut(street),
                metres: total(stretches),
                kinds: (['tram', 'key', 'sp'] satisfies Kind[]).filter((kind) => kinds.has(kind)),
                formerly: (names.streets[street] ?? [])
                    .filter((old) => old.town.split(' and ').includes(city))
                    // A name that went before the street's first rails is not one its trams ran under.
                    .filter((old) => first === undefined || old.until === undefined || old.until.slice(0, 4) >= first)
                    .map((old) => ({
                        name: old.name
                            .split(';')
                            .map((name) => spelledOut(name.trim()))
                            .join(' or '),
                        where: old.where,
                        until: old.until === undefined ? undefined : untilOf(old.until, old.when),
                    })),
            };
        })
        .toSorted((a, b) => b.metres - a.metres || a.name.localeCompare(b.name));
}

/** The same point, as the geometry file writes it. */
const spot = (point: readonly number[]): string => point.join(',');

/**
 * Every city's page, north to south. `routes` is the route pages, which a city's page links to. It fails when the
 * files disagree about which cities there are.
 */
export function cityPages(
    contents: CityContents,
    remnants: Remnants,
    towns: Town[],
    list: RouteList,
    network: Network,
    routes: RoutePage[],
    sources: Sources,
): CityPage[] {
    checked(contents, remnants, towns, routes);
    const stretches = network.features.filter((feature) => isLine(feature));
    // Which cities have a line that ends at each point. A line is cut at a city limit, so two cities share the point
    // where a line runs from one into the other.
    const at = new Map<string, Set<string>>();
    for (const line of stretches) {
        const { town } = line.properties;
        const points = line.geometry.coordinates;
        const [first, last] = [points[0], points.at(-1)];
        if (town === undefined || first === undefined || last === undefined) continue;
        for (const point of [first, last]) at.set(spot(point), (at.get(spot(point)) ?? new Set()).add(town));
    }
    // The year each route and line first opened, by id, and from those the year a stretch of street first had rails.
    // A line's opening is not tied to a street, so this is the earliest the street can have had them.
    const opened = new Map(
        [...list.routes.lines, ...list.track.lines].map((listed) => [
            listed.id,
            (listed.opened ?? []).map((opening) => opening.date.slice(0, 4)).toSorted()[0],
        ]),
    );
    const firstOf = (line: Line): string | undefined =>
        [...(line.properties.routes ?? []), ...(line.properties.track_lines ?? [])]
            .flatMap((use) => opened.get(use.id) ?? [])
            .toSorted()[0];
    const slugOf = new Map(contents.cities.map((city) => [city.name, city.slug]));

    return contents.cities.map((city): CityPage => {
        const lines = stretches.filter((line) => line.properties.town === city.name);
        const ids = (line: Line): string[] => [
            ...(line.properties.routes ?? []).map((use) => use.id),
            ...(line.properties.track_lines ?? []).map((use) => use.id),
        ];
        // A train line's page is linked from the trains, below.
        const here = routes.flatMap((route): RouteHere[] => {
            if (route.kind === 'train') return [];
            const ridden = lines.filter((line) => ids(line).includes(route.id));
            return ridden.length === 0
                ? []
                : [{ slug: route.slug, heading: route.heading, kind: route.kind, metres: total(ridden) }];
        });
        // A tram line of the track layer with no page is named where it ran here on a street that no tram's page
        // covers, as the East Shore and Suburban's line does in San Pablo.
        const paged = new Set(routes.filter((route) => route.kind !== 'train').map((route) => route.id));
        const unpaged = list.track.lines.flatMap((listed): RouteHere[] => {
            if (listed.kind !== 'tram' || paged.has(listed.id)) return [];
            const ridden = lines.filter((line) => ids(line).includes(listed.id));
            return ridden.some((line) => ids(line).every((id) => !paged.has(id)))
                ? [{ slug: undefined, heading: listed.name, kind: 'line', metres: total(ridden) }]
                : [];
        });
        const trains = list.track.lines.flatMap((listed): TrainHere[] => {
            if (listed.kind === 'tram') return [];
            const ridden = lines.filter((line) => ids(line).includes(listed.id));
            if (ridden.length === 0) return [];
            const own = routes.find((route) => route.id === listed.id);
            return [{ name: own?.heading ?? listed.name, slug: own?.slug, kind: listed.kind, metres: total(ridden) }];
        });
        const met = new Set(
            lines.flatMap((line) => {
                const points = line.geometry.coordinates;
                return [points[0], points.at(-1)].flatMap((point) =>
                    point === undefined ? [] : [...(at.get(spot(point)) ?? [])],
                );
            }),
        );
        const mine = remnants.remnants.filter((remnant) => remnant.town === city.name);
        const frame = frameOf(lines);
        const read = new Set(lines.flatMap((line) => line.properties.evidence.flatMap((claim) => claim.source ?? [])));
        const cited: Cited[] = [
            ...[city.first, city.last].flatMap((entry) => (entry === undefined ? [] : [entry.source])),
            ...(city.sources ?? []),
            ...mine.flatMap((remnant) => remnant.sources),
            ...Object.entries(sources.sources)
                .filter(([id]) => read.has(id))
                .map(([, source]) => ({ title: `${source.title}, ${source.creator}`, url: source.url })),
        ];
        return {
            name: city.name,
            slug: city.slug,
            heading: `The trams of ${city.name}`,
            first: eventOf(city.first),
            last: eventOf(city.last),
            history: city.history ?? [],
            routes: [
                ...here.filter((route) => route.kind === 'route'),
                ...here.filter((route) => route.kind === 'line'),
                ...unpaged,
            ],
            trains,
            streets: streetsOf(city.name, lines, list.names, firstOf),
            metres: {
                tram: total(lines.filter((line) => line.properties.kinds.includes('tram'))),
                train: total(lines.filter((line) => line.properties.kinds.some((kind) => kind !== 'tram'))),
            },
            remnants: mine,
            neighbors: contents.cities
                .filter((other) => other.name !== city.name && met.has(other.name))
                .map((other) => ({ name: other.name, slug: slugOf.get(other.name) ?? other.slug })),
            lit: { towns: [city.name] },
            frame,
            labels: frame === undefined ? [] : labelsOf(lines, stretches, frame),
            // A source cited twice is listed once.
            sources: cited.filter((source, index) => cited.findIndex((other) => other.url === source.url) === index),
        };
    });
}
