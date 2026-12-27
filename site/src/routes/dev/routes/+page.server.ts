// The index of the route pages: every route and line that has a page, on the map of them all. site/CLAUDE.md says more, under
// "Route pages".
import { pages } from '#lib/routes/built.ts';
import { pageMap } from '#lib/routes/map.ts';
import { pages as systems } from '#lib/systems/built.ts';
import { systemOf } from '#lib/systems/systems.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    /** The map of every line, in the frame of the Python build's picture of the routes. */
    map: pageMap(labels.frame),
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
