// A company's page. Every company whose record has a `page` has one. site/CLAUDE.md says more, under "Company pages".
import { error } from '@sveltejs/kit';
import { photographsBy } from '#lib/photos/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { pages } from '#lib/companies/built.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no company page at this address.');
    return {
        page,
        map: pageMap(page.frame, { labels: page.labels }),
        /** The old photographs of the company. */
        photos: photographsBy(page),
    };
};
