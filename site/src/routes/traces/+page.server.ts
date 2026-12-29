// The index of the trace pages: every trace, with those that have a place ringed on the map of the whole network.
// site/CLAUDE.md says more, under "Trace pages".
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import { slugs } from '#lib/towns/built.ts';
import { pages } from '#lib/traces/built.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    map: stillMap('traces', pageMap(labels.frame), {
        /** A ring at each trace that has a known place. */
        marks: pages.flatMap((page) => (page.point === undefined ? [] : [{ at: page.point }])),
        alt: "Map of the East Bay's historic tram and train lines, with a ring at each trace that has a known place.",
    }),
    /** Each town's page address, by the town's name. */
    towns: slugs,
    traces: pages.map(({ slug, title, name, town, hearsay }) => ({
        slug,
        title,
        name,
        town,
        hearsay: hearsay !== undefined,
    })),
});
