// The index of the system pages: every system, on the map of the whole network. site/CLAUDE.md says more, under
// "System pages".
import { lines } from '#lib/routes/built.ts';
import { towns as names } from '#lib/routes/towns.ts';
import { pages } from '#lib/systems/built.ts';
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
    systems: pages.map(({ slug, name, title, summary, lines: its, cities, metres, events }) => ({
        slug,
        name,
        title,
        summary,
        lines: its.length,
        cities: cities.length,
        metres,
        /** The years of its first and last dates. */
        years: [events[0]?.date.slice(0, 4), events.at(-1)?.date.slice(0, 4)],
    })),
});
