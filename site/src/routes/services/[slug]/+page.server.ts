// A service's page. Every service whose record has a `page` has one. site/CLAUDE.md says more, under "Service pages".
import { error } from '@sveltejs/kit';
import { slugs } from '#lib/towns/built.ts';
import { photographsOf } from '#lib/photos/built.ts';
import { pages as companies } from '#lib/companies/built.ts';
import { credit, pages } from '#lib/services/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import { routeNamed } from '#lib/words.ts';
import { curled } from '#lib/quotes.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no service page at this address.');
    return curled({
        page,
        /** The map, with every other service that has a page a link. */
        map: stillMap(`services/${page.slug}`, pageMap(page.frame, { without: page.id }), {
            lit: page.lit,
            strong: true,
            // What the key under the map calls the page's own service.
            subject: page.type === 'train' ? 'This line' : routeNamed(page.number),
            alt: `${page.heading}, lit up on a map of the historic tram and train lines around it.`,
        }),
        /** Each town's page address, by the town's name, for the towns the page names. */
        towns: slugs,
        /** Who ran the service, each with its page's address where it has a page. */
        ranBy: page.ranBy.map((ran) => ({
            ...ran,
            slug: companies.find((company) => company.id === ran.company)?.slug,
        })),
        credit,
        /** The historic photographs taken where the service ran. */
        photos: photographsOf(page.id),
    });
};
