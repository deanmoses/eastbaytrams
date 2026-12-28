// A route's page. Every route of the list has one. site/CLAUDE.md says more, under "Route pages".
import { error } from '@sveltejs/kit';
import { slugs } from '#lib/cities/built.ts';
import { photographsOf } from '#lib/photos/built.ts';
import { pages as systems } from '#lib/systems/built.ts';
import { systemOf } from '#lib/systems/systems.ts';
import { credit, pages } from '#lib/routes/built.ts';
import { pageMap } from '#lib/routes/map.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no route page at this address.');
    return {
        page,
        /** The map, with every other line that has a page a link. */
        map: pageMap(page.frame, { labels: page.labels, without: page.id }),
        /** Each city's page address, by the city's name, for the towns the page names. */
        cities: slugs,
        /** The page address of the system the route or line belonged to, for "Run by". */
        system: systemOf(systems, page.id)?.slug,
        credit,
        /** The old photographs taken where the route or line ran. */
        photos: photographsOf(page.id),
    };
};
