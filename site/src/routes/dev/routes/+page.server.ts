// The index of the route pages: every route and line that has a page, on the map of them all. site/CLAUDE.md says more, under
// "Route pages".
import { lines, pages } from '#lib/routes/built.ts';
import { towns as names } from '#lib/routes/towns.ts';
import water from '#maps/data/water.json';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    network: lines,
    water,
    /** The frame of the Python build's picture of the routes. */
    frame: labels.frame,
    /** The town names, under the lines. */
    names,
    routes: pages.map(({ slug, route, kind, operator, heading, title, ends, towns, metres, drawn, span }) => ({
        slug,
        route,
        kind,
        operator,
        heading,
        title,
        ends,
        towns,
        metres,
        drawn,
        span,
    })),
});
