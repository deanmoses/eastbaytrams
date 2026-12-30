// A town's page. Every town of data/rail/towns/ with a `page` has one. .claude/rules/site-history-pages.md says more.
import { error } from '@sveltejs/kit';
import { pages } from '#lib/towns/built.ts';
import { photographsIn } from '#lib/photos/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import { pages as companies } from '#lib/companies/built.ts';
import { curled } from '#lib/quotes.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no town page at this address.');
    return curled({
        page,
        map: stillMap(`towns/${page.slug}`, pageMap(page.frame), {
            lit: page.lit,
            outside: page.name,
            alt: `The historic tram and train lines of ${page.name}, lit up on a map of the lines around them.`,
        }),
        /** The historic photographs taken in the town. */
        photos: photographsIn(page.name),
        /**
         * The companies that ran in the town, each with its page's address, the one with the most services first,
         * and whether it ran one of the town's trams: a company that ran only trains here did not.
         */
        companies: companies
            .filter((company) => company.towns.some((town) => town.slug === page.slug))
            .map(({ slug, name, services }) => ({
                slug,
                name,
                trams: services.some(
                    (service) =>
                        service.group !== 'train' &&
                        page.trams.some((tram) =>
                            tram.slug === undefined ? tram.heading === service.heading : tram.slug === service.slug,
                        ),
                ),
            })),
    });
};
