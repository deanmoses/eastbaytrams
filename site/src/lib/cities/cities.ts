// Joins the files a city page is made from into the facts each page shows. It reads no file itself: built.ts hands it
// their contents, and cities.test.ts does the same from disk. site/CLAUDE.md says more, under "City pages".
import { isStretch } from '../map/drawing.ts';
import type { OldNames } from '../map/network.ts';
import type { Kind, Stretch, Network } from '../map/types.ts';
import { calledOf, kindOf, sourcesOf } from '../rail/records.ts';
import type { Records } from '../rail/records.ts';
import { formerNames, inWords, spelledOut } from '../words.ts';
import { frameOf, labelsOf, lengthOf } from '../map/measure.ts';
import type { Told } from '../rail/told.ts';
import type { ServicePage, Sources } from '../services/types.ts';
import type {
    Cited,
    CityContents,
    CityDate,
    CityEvent,
    CityPage,
    Remnants,
    TramHere,
    StreetHere,
    Town,
    TrainHere,
} from './types.ts';

const PLAIN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/v;

/** Fails when the files disagree about which cities there are, or two pages or two remnants share a name. */
function checked(contents: CityContents, remnants: Remnants, towns: Town[], services: ServicePage[]): void {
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
    const stray = services.flatMap((page) => page.towns).find((town) => !names.includes(town));
    if (stray !== undefined)
        throw new Error(`A service's page names the town ${stray}, which is no city of data/cities.json.`);
}

const total = (inside: Stretch[]): number => Math.round(inside.reduce((sum, stretch) => sum + lengthOf(stretch), 0));

/** The first or last tram, in words. */
function eventOf(entry: CityDate | undefined): CityEvent | undefined {
    if (entry === undefined) return undefined;
    return { date: entry.date, when: inWords(entry.date, entry.when), what: entry.what, source: entry.source };
}

/** The streets of a city that carried rails, longest first, each with what it was called then in that city. */
function streetsOf(
    city: string,
    inside: Stretch[],
    names: OldNames,
    firstOf: (stretch: Stretch) => string | undefined,
): StreetHere[] {
    const streets = [...new Set(inside.map((stretch) => stretch.properties.street))];
    return streets
        .map((street) => {
            const stretches = inside.filter((stretch) => stretch.properties.street === street);
            const kinds = new Set(stretches.flatMap((stretch) => stretch.properties.kinds));
            const first = stretches.flatMap((stretch) => firstOf(stretch) ?? []).toSorted()[0];
            return {
                name: spelledOut(street),
                metres: total(stretches),
                kinds: (['tram', 'key', 'sp'] satisfies Kind[]).filter((kind) => kinds.has(kind)),
                // A name that went before the street's first rails is not one its trams ran under.
                formerly: formerNames(names[street], (towns) => towns.includes(city), first).map(
                    ({ name, where, until }) => ({ name, where, until }),
                ),
            };
        })
        .toSorted((a, b) => b.metres - a.metres || a.name.localeCompare(b.name));
}

/** The same point, as the map file writes it. */
const spot = (point: readonly number[]): string => point.join(',');

/**
 * Every city's page, north to south. `told` is what the records tell of every service, `names` the map file's old
 * street names, and `services` the service pages, which a city's page links to. It fails when the files disagree about which cities there are.
 */
export function cityPages(
    contents: CityContents,
    remnants: Remnants,
    towns: Town[],
    told: Told[],
    network: Network,
    names: OldNames,
    records: Records,
    services: ServicePage[],
    sources: Sources,
): CityPage[] {
    checked(contents, remnants, towns, services);
    const stretches = network.features.filter((feature) => isStretch(feature));
    // Which cities have a line that ends at each point. A line is cut at a city limit, so two cities share the point
    // where a line runs from one into the other.
    const at = new Map<string, Set<string>>();
    for (const stretch of stretches) {
        const { town } = stretch.properties;
        const points = stretch.geometry.coordinates;
        const [first, last] = [points[0], points.at(-1)];
        if (town === undefined || first === undefined || last === undefined) continue;
        for (const point of [first, last]) at.set(spot(point), (at.get(spot(point)) ?? new Set()).add(town));
    }
    // The year each service first opened, by id, and from those the year a stretch of street first had rails. An
    // opening is not tied to a street here, so this is the earliest the street can have had them.
    const opened = new Map(
        told.map((service) => [service.id, service.opened.map((opening) => opening.date.slice(0, 4)).toSorted()[0]]),
    );
    const firstOf = (stretch: Stretch): string | undefined =>
        stretch.properties.services.flatMap((use) => opened.get(use.id) ?? []).toSorted()[0];
    const slugOf = new Map(contents.cities.map((city) => [city.name, city.slug]));

    return contents.cities.map((city): CityPage => {
        const inside = stretches.filter((stretch) => stretch.properties.town === city.name);
        const ids = (stretch: Stretch): string[] => [...new Set(stretch.properties.services.map((use) => use.id))];
        // A train line's page is linked from the trains, below.
        const here = services.flatMap((page): TramHere[] => {
            if (page.type === 'train') return [];
            const ridden = inside.filter((stretch) => ids(stretch).includes(page.id));
            return ridden.length === 0
                ? []
                : [
                      {
                          slug: page.slug,
                          heading: page.heading,
                          numbered: page.number !== undefined,
                          metres: total(ridden),
                      },
                  ];
        });
        // A tram service with no page is named where it ran here on a street that no tram's page covers. It is
        // known only from its rails, so it is named by them.
        const paged = new Set(services.filter((page) => page.type === 'tram').map((page) => page.id));
        const unpaged = records.services.flatMap((service): TramHere[] => {
            if (kindOf(service) !== 'tram' || paged.has(service.id)) return [];
            const ridden = inside.filter((stretch) => ids(stretch).includes(service.id));
            return ridden.some((stretch) => ids(stretch).every((id) => !paged.has(id)))
                ? [
                      {
                          slug: undefined,
                          heading: calledOf(records, service).name,
                          numbered: false,
                          metres: total(ridden),
                      },
                  ]
                : [];
        });
        // The trains, in the order of the service pages, and one with no page last.
        const order = services.map((page) => page.id);
        const trains = records.services
            .toSorted((a, b) => {
                const [first, second] = [order.indexOf(a.id), order.indexOf(b.id)];
                return (first < 0 ? Infinity : first) - (second < 0 ? Infinity : second) || a.id.localeCompare(b.id);
            })
            .flatMap((service): TrainHere[] => {
                const kind = kindOf(service);
                const ridden = inside.filter((stretch) => ids(stretch).includes(service.id));
                if (kind === 'tram' || ridden.length === 0) return [];
                const own = services.find((page) => page.id === service.id);
                return [
                    {
                        name: own?.heading ?? calledOf(records, service).name,
                        slug: own?.slug,
                        kind,
                        metres: total(ridden),
                    },
                ];
            });
        const met = new Set(
            inside.flatMap((stretch) => {
                const points = stretch.geometry.coordinates;
                return [points[0], points.at(-1)].flatMap((point) =>
                    point === undefined ? [] : [...(at.get(spot(point)) ?? [])],
                );
            }),
        );
        const mine = remnants.remnants.filter((remnant) => remnant.town === city.name);
        const frame = frameOf(inside);
        // What the rails rest on, and what shows the services that rode them here.
        const riding = new Set(inside.flatMap((stretch) => ids(stretch)));
        const read = new Set([
            ...inside.flatMap((stretch) => stretch.properties.evidence.flatMap((claim) => claim.source ?? [])),
            ...records.services.filter((service) => riding.has(service.id)).flatMap((service) => sourcesOf(service)),
        ]);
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
            trams: [...here.filter((tram) => tram.numbered), ...here.filter((tram) => !tram.numbered), ...unpaged],
            trains,
            streets: streetsOf(city.name, inside, names, firstOf),
            metres: {
                tram: total(inside.filter((stretch) => stretch.properties.kinds.includes('tram'))),
                train: total(inside.filter((stretch) => stretch.properties.kinds.some((kind) => kind !== 'tram'))),
            },
            remnants: mine,
            neighbors: contents.cities
                .filter((other) => other.name !== city.name && met.has(other.name))
                .map((other) => ({ name: other.name, slug: slugOf.get(other.name) ?? other.slug })),
            lit: { towns: [city.name] },
            frame,
            labels: frame === undefined ? [] : labelsOf(inside, stretches, frame),
            // A source cited twice is listed once.
            sources: cited.filter((source, index) => cited.findIndex((other) => other.url === source.url) === index),
        };
    });
}
