// A company's page. Every company whose record has a `page` has one. .claude/rules/site-history-pages.md says more.
import { error } from '@sveltejs/kit';
import { photographsBy } from '#lib/photos/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import { pages } from '#lib/companies/built.ts';
import { curled } from '#lib/quotes.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no company page at this address.');
    return curled({
        page,
        /** The years in which the companies it took in ended, each once: one year where they merged together. */
        tookInYears: [
            ...new Set(
                pages
                    .filter((each) => page.tookIn.some((other) => other.slug === each.slug))
                    .flatMap((each) => each.ended ?? []),
            ),
        ],
        /** The years of the whole network: the first opening and the last closing of any company's lines. */
        network: {
            opened: pages.flatMap((each) => each.ran.opened ?? []).toSorted()[0],
            closed: pages
                .flatMap((each) => each.ran.closed ?? [])
                .toSorted()
                .at(-1),
        },
        map: stillMap(`companies/${page.slug}`, pageMap(page.frame), {
            lit: page.lit,
            // Lines of one kind are drawn heavier.
            strong: new Set(page.services.map((service) => service.kind)).size === 1,
            alt: `The lines of ${page.inWords}, lit up on a map of the East Bay's historic tram and train lines.`,
        }),
        /** The historic photographs of the company. */
        photos: photographsBy(page),
    });
};
