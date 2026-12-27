// The map data, read at build time from maps/network/, which builds and commits it. The pictures' frames and
// lettering are borrowed from the labels files the Python build draws from, so the two drawings can be compared.
import network from '#maps/data/network.geojson?raw';
import water from '#maps/data/water.json';
import labels1916 from '#maps/labels-1916.json';
import labels1932 from '#maps/labels.json';
import { baseFor } from '#lib/map/base.ts';
import { isNetwork } from '#lib/map/drawing.ts';
import type { Frame, Label, Network, Picture } from '#lib/map/types.ts';
import { townNames } from '#lib/routes/towns.ts';
import type { PageServerLoad } from './$types';

/** The geometry file's contents. */
function parsed(text: string): Network {
    const value: unknown = JSON.parse(text);
    if (!isNetwork(value)) throw new Error('maps/network/data/network.geojson has no layers or no features.');
    return value;
}

/**
 * A picture of the Python build with its own plate, key and street names, and the towns named as every map of the
 * site names them: a town's name in the labels file is set in the world, level, in bold.
 */
function lettered(picture: Picture): Label[] {
    const town = (label: Label): boolean =>
        label.at !== undefined && label.beside === undefined && label.style === 'Bold' && label.angle === undefined;
    return [...picture.labels.filter((label) => !town(label) && label.under !== true), ...townNames(picture.frame)];
}

// The frames of the close maps.
const FRAMES = {
    // Shattuck Avenue from Rose Street down to where Adeline Street leaves it, and Adeline Street beyond: trams,
    // Key Route trains and Southern Pacific trains in turn share the street.
    shattuck: [-122.283, 37.846, -122.255, 37.884],
    // Telegraph Avenue near 55th Street, where a Key Route train ran a short way along the tram line.
    telegraph: [-122.272, 37.832, -122.254, 37.846],
    // Yerba Buena Avenue in Emeryville, which carried a tram line and a Key Route train.
    yerbaBuena: [-122.288, 37.824, -122.27, 37.836],
    berkeley: [-122.31, 37.845, -122.235, 37.895],
    route6: [-122.33, 37.78, -122.19, 37.9],
} satisfies Record<string, Frame>;

export const load: PageServerLoad = () => ({
    water,
    network: parsed(network),
    labels1916: { ...labels1916, labels: lettered(labels1916) },
    labels1932: { ...labels1932, labels: lettered(labels1932) },
    frames: FRAMES,
    /** Today's streets and landmarks under each map, by the map's name. */
    bases: {
        track1916: baseFor(labels1916.frame),
        routes1932: baseFor(labels1932.frame),
        shattuck: baseFor(FRAMES.shattuck),
        telegraph: baseFor(FRAMES.telegraph),
        yerbaBuena: baseFor(FRAMES.yerbaBuena),
        berkeley: baseFor(FRAMES.berkeley),
        route6: baseFor(FRAMES.route6),
    },
});
