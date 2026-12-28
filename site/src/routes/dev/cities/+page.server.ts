// The index of the city pages: every city, on the map of the whole network. site/CLAUDE.md says more, under
// "City pages".
import { pages } from '#lib/cities/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    /** The map of every line, in the frame of the Python build's picture of the network. */
    map: pageMap(labels.frame),
    cities: pages.map(({ name, slug, trams, metres, first, last }) => ({
        name,
        slug,
        /** How many tram services the city's page lists. */
        trams: trams.length,
        metres,
        first,
        last,
    })),
});
