// The index of the route pages: every route and line that has a page, on the map of them all. site/CLAUDE.md says more, under
// "Route pages".
import { lines, pages } from '#lib/routes/built.ts';
import { towns as names } from '#lib/routes/towns.ts';
import { pages as systems } from '#lib/systems/built.ts';
import { systemOf } from '#lib/systems/systems.ts';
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
    routes: pages.map(({ id, slug, route, kind, operator, heading, title, ends, towns, metres, drawn, span }) => ({
        /** The page address of the system the route or line belonged to. */
        system: systemOf(systems, id)?.slug,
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
