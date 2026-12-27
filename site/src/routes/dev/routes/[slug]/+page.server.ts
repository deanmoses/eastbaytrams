// A route's page. Every route of the list has one. site/CLAUDE.md says more, under "Route pages".
import { error } from '@sveltejs/kit';
import { slugs } from '#lib/cities/built.ts';
import { townNames } from '#lib/routes/towns.ts';
import { pages as systems } from '#lib/systems/built.ts';
import { systemOf } from '#lib/systems/systems.ts';
import { cards, credit, lines, pages } from '#lib/routes/built.ts';
import { baseFor } from '#lib/map/base.ts';
import water from '#maps/data/water.json';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no route page at this address.');
    return {
        page,
        network: lines,
        water,
        /** A card for every other line that has a page, shown when its line is clicked. */
        cards: cards.filter((card) => card.id !== page.id),
        /** Today's streets and landmarks, under the lines. */
        base: baseFor(page.frame),
        /** The town names under the map's lines. */
        towns: page.frame === undefined ? [] : townNames(page.frame),
        /** Each city's page address, by the city's name, for the towns the page names. */
        cities: slugs,
        /** The page address of the system the route or line belonged to, for "Run by". */
        system: systemOf(systems, page.id)?.slug,
        credit,
    };
};
