// The index of the route pages: every route of the list, on the map of them all. site/CLAUDE.md says more, under
// "Route pages".
import { lines, pages } from '#lib/routes/built.ts';
import water from '#maps/data/water.json';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    network: lines,
    water,
    /** The frame of the Python build's picture of the routes, and its town names. Its title plate is left off. */
    frame: labels.frame,
    towns: labels.labels.filter((label) => label.at !== undefined),
    date: pages[0]?.date,
    routes: pages.map(({ slug, route, heading, title, ends, towns, metres, drawn, span }) => ({
        slug,
        route,
        heading,
        title,
        ends,
        towns,
        metres,
        drawn,
        span,
    })),
});
