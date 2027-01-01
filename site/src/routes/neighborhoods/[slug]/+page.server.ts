// A neighborhood's page. Every neighborhood of data/rail/neighborhoods/ with a `page` has one.
// .claude/rules/site-history-pages.md says more.
import { error } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import { pages } from '#lib/neighborhoods/built.ts';
import { photographsAround } from '#lib/photos/built.ts';
import { curled } from '#lib/quotes.ts';
import { slugs } from '#lib/towns/built.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no neighborhood page at this address.');
    return curled({
        page,
        /** The map round its center, which is lettered with its name, with its lines lit and a dot at each trace. */
        map: stillMap(`neighborhoods/${page.slug}`, pageMap(page.frame), {
            lit: page.lit,
            marks: [
                { at: page.center.point, name: page.name },
                ...page.traces.flatMap(({ point, slug, name, summary }) =>
                    point === undefined
                        ? []
                        : [
                              {
                                  at: point,
                                  card: {
                                      id: `trace-${slug}`,
                                      href: resolve('/traces/[slug]', { slug }),
                                      heading: name,
                                      text: summary,
                                      more: 'More about this trace',
                                  },
                              },
                          ],
                ),
            ],
            ...(page.traces.some((trace) => trace.point !== undefined) ? { dotted: 'What the trams left behind' } : {}),
            alt: `${page.name}, marked on a map of the historic tram and train lines around it, with its own lines lit up.`,
        }),
        /** Each town's page address, by the town's name, for the towns the page names. */
        towns: slugs,
        /** The photographs of the neighborhood and of its traces. */
        photos: photographsAround(
            page.id,
            page.traces.map((trace) => trace.id),
            page.photo,
        ),
    });
};
