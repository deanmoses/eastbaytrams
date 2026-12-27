// The index of the city pages: every city, on the map of the whole network. site/CLAUDE.md says more, under
// "City pages".
import { pages } from '#lib/cities/built.ts';
import { cards, lines } from '#lib/routes/built.ts';
import { baseFor } from '#lib/map/base.ts';
import { townNames } from '#lib/routes/towns.ts';
import water from '#maps/data/water.json';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    network: lines,
    water,
    /** A card for every line that has a page, shown when its line is clicked. */
    cards,
    /** The frame of the Python build's picture of the routes. */
    frame: labels.frame,
    /** Today's streets and landmarks, under the lines. */
    base: baseFor(labels.frame),
    /** The town names, beside the lines. */
    towns: townNames(labels.frame),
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
