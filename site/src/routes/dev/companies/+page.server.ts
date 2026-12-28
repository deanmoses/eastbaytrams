// The index of the company pages: every company with a page, on the map of the whole network. site/CLAUDE.md says
// more, under "Company pages".
import { pageMap } from '#lib/map/page-map.ts';
import { pages } from '#lib/companies/built.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    /** The map of every service, in the frame of the Python build's picture of the network. */
    map: pageMap(labels.frame),
    companies: pages.map(({ slug, name, title, summary, services, cities, metres, ran }) => ({
        slug,
        name,
        title,
        summary,
        services: services.length,
        cities: cities.length,
        metres,
        /** The years the first of its services opened and the last of them closed. */
        ran,
    })),
});
