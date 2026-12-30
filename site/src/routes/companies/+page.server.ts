// The index of the company pages: every company with a page, on the map of the whole network. site/CLAUDE.md says
// more, under "Company pages".
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import { pages } from '#lib/companies/built.ts';
import labels from '#maps/labels.json';
import { curled } from '#lib/quotes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () =>
    curled({
        /** The map of every service, in the frame of the Python build's picture of the network. */
        map: stillMap('companies', pageMap(labels.frame), {
            alt: "Map of the East Bay's historic tram and train lines, from Richmond through Berkeley and Oakland to Hayward.",
        }),
        companies: pages.map(({ slug, name, title, summary, services, towns, metres, ran }) => ({
            slug,
            name,
            title,
            summary,
            services: services.length,
            towns: towns.length,
            metres,
            /** The years the first of its services opened and the last of them closed. */
            ran,
        })),
    });
