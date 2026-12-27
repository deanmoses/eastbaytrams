// The index of the route pages: every route and line that has a page, on the map of them all. site/CLAUDE.md says more, under
// "Route pages".
import { cards, lines, pages } from '#lib/routes/built.ts';
import { townNames } from '#lib/routes/towns.ts';
import { pages as systems } from '#lib/systems/built.ts';
import { systemOf } from '#lib/systems/systems.ts';
import { baseFor } from '#lib/map/base.ts';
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
    names: townNames(labels.frame),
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
