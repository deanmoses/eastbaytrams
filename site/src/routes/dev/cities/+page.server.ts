// The index of the city pages: every city, on the map of the whole network. site/CLAUDE.md says more, under
// "City pages".
import { pages } from '#lib/cities/built.ts';
import { pageMap } from '#lib/routes/map.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    /** The map of every line, in the frame of the Python build's picture of the routes. */
    map: pageMap(labels.frame),
    cities: pages.map(({ name, slug, routes, metres, first, last }) => ({
        name,
        slug,
        /** How many tram routes and lines the city's page lists. */
        lines: routes.length,
        metres,
        first,
        last,
    })),
});
