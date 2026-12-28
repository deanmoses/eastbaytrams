// The index of the system pages: every system, on the map of the whole network. site/CLAUDE.md says more, under
// "System pages".
import { pageMap } from '#lib/map/page-map.ts';
import { pages } from '#lib/systems/built.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    /** The map of every line, in the frame of the Python build's picture of the routes. */
    map: pageMap(labels.frame),
    systems: pages.map(({ slug, name, title, summary, lines: its, cities, metres, ran }) => ({
        slug,
        name,
        title,
        summary,
        lines: its.length,
        cities: cities.length,
        metres,
        /** The years the first of its lines opened and the last of them closed. */
        ran,
    })),
});
