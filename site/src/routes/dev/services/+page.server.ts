// The index of the service pages: every service that has a page, on the map of them all. site/CLAUDE.md says more,
// under "Service pages".
import { pages } from '#lib/services/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { pages as systems } from '#lib/systems/built.ts';
import { systemOf } from '#lib/systems/systems.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    /** The map of every line, in the frame of the Python build's picture of the network. */
    map: pageMap(labels.frame),
    services: pages.map(({ id, slug, number, type, operator, heading, title, ends, towns, metres, drawn, span }) => ({
        /** The page address of the system the service belonged to. */
        system: systemOf(systems, id)?.slug,
        slug,
        number,
        type,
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
