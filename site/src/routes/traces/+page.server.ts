// The index of the trace pages: every trace, with those that have a place ringed on the map of the whole network.
// site/CLAUDE.md says more, under "Trace pages".
import { pageMap } from '#lib/map/page-map.ts';
import { slugs } from '#lib/towns/built.ts';
import { pages } from '#lib/traces/built.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    map: pageMap(labels.frame),
    /** Each town's page address, by the town's name. */
    towns: slugs,
    marks: pages.flatMap((page) => (page.point === undefined ? [] : [page.point])),
    traces: pages.map(({ slug, title, name, town, hearsay }) => ({
        slug,
        title,
        name,
        town,
        hearsay: hearsay !== undefined,
    })),
});
