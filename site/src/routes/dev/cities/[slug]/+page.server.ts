// A city's page. Every city of data/cities.json has one. site/CLAUDE.md says more, under "City pages".
import { error } from '@sveltejs/kit';
import { pages } from '#lib/cities/built.ts';
import { pageMap } from '#lib/routes/map.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no city page at this address.');
    return {
        page,
        map: pageMap(page.frame, { labels: page.labels }),
    };
};
