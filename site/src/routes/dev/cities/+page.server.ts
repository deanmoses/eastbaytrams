// The index of the city pages: every city, on the map of the whole network. site/CLAUDE.md says more, under
// "City pages".
import { pages } from '#lib/cities/built.ts';
import { lines } from '#lib/routes/built.ts';
import water from '#maps/data/water.json';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    network: lines,
    water,
    /** The frame of the Python build's picture of the routes, and its town names. Its title plate is left off. */
    frame: labels.frame,
    towns: labels.labels.filter((label) => label.at !== undefined),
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
