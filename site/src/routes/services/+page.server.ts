// The index of the services: every service of the records, listed by the company that ran it, on the map of them all.
// site/CLAUDE.md says more, under "Service pages".
import { pages as companies } from '#lib/companies/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { list } from '#lib/services/built.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () => ({
    /** The map of every service, in the frame of the Python build's picture of the network. */
    map: pageMap(labels.frame),
    /** The companies, the one with the most services first, each with every service it ran. */
    companies: companies.map(({ id, slug, name }) => ({
        slug,
        name,
        services: list.filter((service) => service.company === id),
    })),
});
