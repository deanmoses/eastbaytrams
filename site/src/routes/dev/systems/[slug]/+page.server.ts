// A system's page. Every system of data/systems.json has one. site/CLAUDE.md says more, under "System pages".
import { error } from '@sveltejs/kit';
import { photographsBy } from '#lib/photos/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { pages } from '#lib/systems/built.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no system page at this address.');
    return {
        page,
        map: pageMap(page.frame, { labels: page.labels }),
        /** The old photographs of the system. */
        photos: photographsBy(page),
    };
};
