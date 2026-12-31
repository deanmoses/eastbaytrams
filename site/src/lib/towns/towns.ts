// Joins the files a town page is made from into the facts each page shows. It reads no file itself: built.ts hands it
// their contents, and towns.test.ts does the same from disk. .claude/rules/site-history-pages.md says more.
import { isStretch, nameOf } from '../map/drawing.ts';
import type { Kind, Stretch, Network } from '../map/types.ts';
import { calledOf, kindOf, sourcesOf } from '../rail/records.ts';
import type { FormerNames, Records } from '../rail/records.ts';
import { formerNames, numbered, spelledOut } from '../words.ts';
import { frameOf, lengthOf } from '../map/measure.ts';
import type { Claim, Told } from '../rail/told.ts';
import { noteBook } from '../sources/notes.ts';
import type { Addresses } from '../links/links.ts';
import { datedOf, proseOf, worksOf } from '../sources/prose.ts';
import type { ServicePage, Sources } from '../services/types.ts';
import type { Limits, TownPage, TramHere, StreetHere, Town, TrainHere } from './types.ts';

/** Fails when the files disagree about which towns there are, or two pages share an address. */
function checked(towns: Town[], limits: Limits[], services: ServicePage[]): void {
    const names = towns.map((town) => town.name);
    const drawn = limits.map((town) => town.name);
    if (names.toSorted().join(', ') !== drawn.toSorted().join(', '))
        throw new Error(
            `data/rail/towns/ and maps/network/data/towns.json do not hold the same towns: ` +
                `${names.toSorted().join(', ')} against ${drawn.toSorted().join(', ')}.`,
        );
    const slugs = towns.flatMap((town) => town.page?.slug ?? []);
    const twice = slugs.find((slug, index) => slugs.indexOf(slug) !== index);
    if (twice !== undefined) throw new Error(`data/rail/towns/ gives two towns the address ${twice}.`);
    const stray = services.flatMap((page) => page.towns).find((town) => !names.includes(town));
    if (stray !== undefined)
        throw new Error(`A service's page names the town ${stray}, which is no town of data/rail/towns/.`);
}

const total = (inside: Stretch[]): number => Math.round(inside.reduce((sum, stretch) => sum + lengthOf(stretch), 0));

/** A line as a table cell names it: "Route 4" for a numbered tram, and any other by its heading, as "the Ashby Avenue line". */
const shortName = (page: ServicePage): string =>
    page.type === 'tram' && /^\d+$/v.test(page.number ?? '')
        ? `Route ${page.number ?? ''}`
        : page.heading.replace(/^The /v, 'the ');

/** The streets of a town that carried rails, longest first, each with what it was called then in that town. */
function streetsOf(
    town: string,
    inside: Stretch[],
    names: FormerNames,
    firstOf: (stretch: Stretch) => string | undefined,
    services: ServicePage[],
): StreetHere[] {
    const streets = [...new Set(inside.map((stretch) => stretch.properties.street))];
    return streets
        .map((street) => {
            const stretches = inside.filter((stretch) => stretch.properties.street === street);
            const kinds = new Set(stretches.flatMap((stretch) => stretch.properties.kinds));
            const first = stretches.flatMap((stretch) => firstOf(stretch) ?? []).toSorted()[0];
            const riding = new Set(stretches.flatMap((stretch) => stretch.properties.services.map((use) => use.id)));
            return {
                name: spelledOut(stretches[0] === undefined ? street : nameOf(stretches[0])),
                metres: total(stretches),
                kinds: (['tram', 'key', 'sp'] satisfies Kind[]).filter((kind) => kinds.has(kind)),
                lines: services
                    .filter((page) => riding.has(page.id))
                    .map((page) => ({ name: shortName(page), slug: page.slug })),
                // A name that went before the street's first rails is not one its trams ran under.
                formerly: formerNames(names[street], (towns) => towns.includes(town), first).map(
                    ({ name, where, until }) => ({ name, where, until }),
                ),
            };
        })
        .toSorted((a, b) => b.metres - a.metres || a.name.localeCompare(b.name));
}

/** The same point, as the map file writes it. */
const spot = (point: readonly number[]): string => point.join(',');

/**
 * Every town's page, north to south. `told` is what the records tell of every service, `names` the streets' historic
 * names, by today's name, and `services` the service pages, which a town's page links to. It fails when the files disagree about which towns there are.
 */
export function townPages(
    towns: Town[],
    limits: Limits[],
    told: Told[],
    network: Network,
    names: FormerNames,
    records: Records,
    services: ServicePage[],
    sources: Sources,
    claims: Claim[],
    links: Addresses,
): TownPage[] {
    const claimOf = new Map(claims.map((claim) => [claim.id, claim]));
    checked(towns, limits, services);
    const ordered = limits.flatMap((drawn) => {
        const town = towns.find((one) => one.name === drawn.name);
        return town?.page === undefined ? [] : [{ name: town.name, type: town.type, page: town.page }];
    });
    const stretches = network.features.filter((feature) => isStretch(feature));
    // Which towns have a line that ends at each point. A line is cut at a town limit, so two towns share the point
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
    return ordered.map(({ name, type, page: town }): TownPage => {
        const inside = stretches.filter((stretch) => stretch.properties.town === name);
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
                          ...numbered(page, page.heading),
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
                          ...numbered(undefined, calledOf(records, service).name),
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
        const frame = frameOf(inside);
        // What the rails rest on, and what shows the services that rode them here.
        const riding = new Set(inside.flatMap((stretch) => ids(stretch)));
        const read = new Set([
            ...inside.flatMap((stretch) => stretch.properties.evidence.flatMap((claim) => claim.source ?? [])),
            ...records.services.filter((service) => riding.has(service.id)).flatMap((service) => sourcesOf(service)),
        ]);
        // The notes are numbered in the order the page cites them: its first and last tram, then its story.
        const book = noteBook(claimOf, sources, `data/rail/towns/${town.slug}.json`);
        const first = town.first === undefined ? undefined : datedOf(book, town.first);
        const last = town.last === undefined ? undefined : datedOf(book, town.last);
        const story = proseOf(book, town.story, links);
        return {
            name,
            type,
            slug: town.slug,
            heading: `The trams of ${name}`,
            first,
            last,
            story,
            trams: [...here.filter((tram) => tram.numbered), ...here.filter((tram) => !tram.numbered), ...unpaged],
            trains,
            streets: streetsOf(name, inside, names, firstOf, services),
            metres: {
                tram: total(inside.filter((stretch) => stretch.properties.kinds.includes('tram'))),
                train: total(inside.filter((stretch) => stretch.properties.kinds.some((kind) => kind !== 'tram'))),
            },
            neighbors: ordered
                .filter((other) => other.name !== name && met.has(other.name))
                .map((other) => ({ name: other.name, slug: other.page.slug })),
            lit: { towns: [name] },
            frame,
            notes: book.notes,
            works: worksOf(book, sources, read),
        };
    });
}
