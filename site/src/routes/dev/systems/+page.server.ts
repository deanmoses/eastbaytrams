// The index of the system pages: every system, on the map of the whole network. site/CLAUDE.md says more, under
// "System pages".
import { cards, lines } from '#lib/routes/built.ts';
import { townNames } from '#lib/routes/towns.ts';
import { pages } from '#lib/systems/built.ts';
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
