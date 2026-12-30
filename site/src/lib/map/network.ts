// Makes the historic network as the site holds it from the built map file, maps/network/data/network.geojson. The file
// says what type of service rode each track and whose it was, and holds no kind: the kind, which says how a stretch
// is drawn, is worked out here. It reads no file itself: built.ts hands it the file, and a test does the same from
// disk.
import type { End as EndInFile, NetworkMap, Stretch as StretchInFile } from '../../built/schemas/network-map.d.ts';
import { kindFrom, kindOf } from '../rail/records.ts';
import type { Service } from '../rail/records.ts';
import type { End, Kind, Stretch, Network, Point } from './types.ts';

// The kinds of line, in the order a stretch lists them.
const ORDER: Kind[] = ['tram', 'key', 'sp'];

/** These kinds, each once, in one order. */
const sorted = (kinds: Kind[]): Kind[] => ORDER.filter((kind) => kinds.includes(kind));

/**
 * Whether a value read from a file is the built map file, as far as having a list of features. The shape of each is
 * the schema's to hold, data/schemas/network-map.schema.json, which site/check-data.ts and the tests check.
 */
export function isNetworkMap(value: unknown): value is NetworkMap {
    return typeof value === 'object' && value !== null && 'features' in value && Array.isArray(value.features);
}

/** A point of the file. The schema holds it to a longitude and a latitude. */
function pointOf(point: number[], where: string): Point {
    const [longitude, latitude] = point;
    if (longitude === undefined || latitude === undefined) {
        throw new Error(`maps/network/data/network.geojson has a point with no place, on ${where}.`);
    }
    return [longitude, latitude];
}

/**
 * The network of the built map file, with a kind on every stretch and every end.
 *
 * A kind belongs to a service and evidence to a track, so a track's evidence on a stretch counts for the kinds of
 * the services that rode that track there. Several companies' rails can share a street, each with evidence of its
 * own. An end's kinds are those of the services that end there and of the services on the tracks that end there.
 * `services` is the records, read only for a service that ends at a point and is on no stretch of the file. It
 * fails on a train of a company the site draws no line for, and on a service at an end that nothing tells the
 * kind of.
 */
export function networkOf(file: NetworkMap, services: Service[]): Network {
    const isStretchInFile = (feature: StretchInFile | EndInFile): feature is StretchInFile =>
        feature.geometry.type === 'LineString';
    // The kind of every service on the map, and the kinds that rode each track anywhere.
    const kindOfService = new Map<string, Kind>();
    const kindsOnTrack = new Map<string, Set<Kind>>();
    for (const feature of file.features) {
        if (!isStretchInFile(feature)) continue;
        for (const track of feature.properties.tracks) {
            const kinds = kindsOnTrack.get(track.id) ?? new Set<Kind>();
            for (const { id, type, company } of track.services) {
                const kind = kindFrom(type, company, id);
                kindOfService.set(id, kind);
                kinds.add(kind);
            }
            kindsOnTrack.set(track.id, kinds);
        }
    }
    const ending = (id: string): Kind => {
        const record = services.find((service) => service.id === id);
        const kind = kindOfService.get(id) ?? (record === undefined ? undefined : kindOf(record));
        if (kind === undefined) {
            throw new Error(
                `maps/network/data/network.geojson ends the service ${id}, which is on none of its tracks and ` +
                    'has no record in data/rail/services/.',
            );
        }
        return kind;
    };

    const stretch = ({ geometry, properties }: StretchInFile): Stretch => {
        const riding = new Map<string, Stretch['properties']['services'][number]>();
        const evidence = new Map<string, Stretch['properties']['evidence'][number]>();
        for (const track of properties.tracks) {
            const kinds: Kind[] = [];
            for (const { id, type, company, when } of track.services) {
                const kind = kindFrom(type, company, id);
                const day = when !== undefined && 'on' in when ? when.on : undefined;
                kinds.push(kind);
                // A service is in the file once for each routing that rode here: here, once for each day.
                riding.set(`${id} ${day ?? ''}`, { id, kind, ...(day === undefined ? {} : { when: day }) });
            }
            for (const kind of sorted(kinds)) {
                for (const { basis, source, shows } of track.evidence) {
                    evidence.set(`${kind} ${basis} ${source ?? ''} ${shows ?? ''}`, {
                        kind,
                        basis,
                        ...(source === undefined ? {} : { source }),
                        ...(shows === undefined ? {} : { shows }),
                    });
                }
            }
        }
        const here = [...riding.values()];
        return {
            geometry: {
                type: 'LineString',
                coordinates: geometry.coordinates.map((point) => pointOf(point, properties.street)),
            },
            properties: {
                street: properties.street,
                ...(properties.town === undefined ? {} : { town: properties.town }),
                kinds: sorted(here.map(({ kind }) => kind)),
                services: here,
                evidence: [...evidence.values()],
            },
        };
    };

    const end = ({ geometry, properties }: EndInFile): End => ({
        geometry: { type: 'Point', coordinates: pointOf(geometry.coordinates, properties.end) },
        properties: {
            end: properties.end,
            kinds: sorted([
                ...(properties.services ?? []).map((id) => ending(id)),
                ...(properties.tracks ?? []).flatMap((track) => [...(kindsOnTrack.get(track) ?? [])]),
            ]),
            ...(properties.last === undefined ? {} : { last: properties.last }),
            // eslint-disable-next-line @typescript-eslint/naming-convention -- the name the map file gives it
            ...(properties.goes_on === undefined ? {} : { goes_on: properties.goes_on }),
        },
    });

    return {
        features: file.features.map((feature) => (isStretchInFile(feature) ? stretch(feature) : end(feature))),
        piers: (file.piers ?? []).map(({ name, ring }) => ({ name, ring: ring.map((point) => pointOf(point, name)) })),
        ferries: (file.ferries ?? []).map(({ name, lines, points }) => ({
            name,
            lines,
            points: points.map((point) => pointOf(point, name)),
        })),
    };
}

/** What a street was called while cars ran on it, as the map file's head gives it, by today's name. */
export type OldNames = NonNullable<NetworkMap['names']>;
