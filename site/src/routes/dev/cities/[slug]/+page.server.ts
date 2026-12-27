// A city's page. Every city of data/cities.json has one. site/CLAUDE.md says more, under "City pages".
import { error } from '@sveltejs/kit';
import { pages } from '#lib/cities/built.ts';
import { townNames } from '#lib/routes/towns.ts';
import { cards, lines } from '#lib/routes/built.ts';
import { baseFor } from '#lib/map/base.ts';
import water from '#maps/data/water.json';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no city page at this address.');
    return {
        page,
        network: lines,
        water,
        /** A card for every line that has a page, shown when its line is clicked. */
        cards,
        /** Today's streets and landmarks, under the lines. */
        base: baseFor(page.frame),
        towns: page.frame === undefined ? [] : townNames(page.frame),
    };
};
