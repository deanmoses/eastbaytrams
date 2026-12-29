// A city's page. Every town of data/rail/towns/ with a `page` has one. site/CLAUDE.md says more, under "City pages".
import { error } from '@sveltejs/kit';
import { pages } from '#lib/cities/built.ts';
import { photographsIn } from '#lib/photos/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { pages as companies } from '#lib/companies/built.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no city page at this address.');
    return {
        page,
        map: pageMap(page.frame, { labels: page.labels }),
        /** The old photographs taken in the city. */
        photos: photographsIn(page.name),
        /** The companies that ran in the city, each with its page's address, the one with the most services first. */
        companies: companies
            .filter((company) => company.cities.some((city) => city.slug === page.slug))
            .map(({ slug, name }) => ({ slug, name })),
    };
};
