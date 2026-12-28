// A service's page. Every service whose record has a `page` has one. site/CLAUDE.md says more, under "Service pages".
import { error } from '@sveltejs/kit';
import { slugs } from '#lib/cities/built.ts';
import { photographsOf } from '#lib/photos/built.ts';
import { pages as companies } from '#lib/companies/built.ts';
import { companyPageOf } from '#lib/companies/companies.ts';
import { credit, pages } from '#lib/services/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no service page at this address.');
    return {
        page,
        /** The map, with every other service that has a page a link. */
        map: pageMap(page.frame, { labels: page.labels, without: page.id }),
        /** Each city's page address, by the city's name, for the towns the page names. */
        cities: slugs,
        /** The page address of the company that ran the service. */
        companyPage: companyPageOf(companies, page.id)?.slug,
        credit,
        /** The old photographs taken where the service ran. */
        photos: photographsOf(page.id),
    };
};
