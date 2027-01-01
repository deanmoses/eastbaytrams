// The index of the neighborhood pages: every neighborhood, dotted at its center on the map of the whole network.
// .claude/rules/site-history-pages.md says more.
import { resolve } from '$app/paths';
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import { pages } from '#lib/neighborhoods/built.ts';
import { curled } from '#lib/quotes.ts';
import { slugs } from '#lib/towns/built.ts';
import labels from '#maps/labels.json';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () =>
    curled({
        map: stillMap('neighborhoods', pageMap(labels.frame), {
            /** A dot at each neighborhood's center: a mark with no name is one, and its card opens on a click. */
            marks: pages.map(({ center, slug, name, towns, summary }) => ({
                at: center.point,
                card: {
                    id: `neighborhood-${slug}`,
                    href: resolve('/neighborhoods/[slug]', { slug }),
                    heading: name,
                    under: towns.join(' and '),
                    text: summary,
                    more: 'More about this neighborhood',
                },
            })),
            dotted: 'Tram neighborhoods',
            alt: "Map of the East Bay's historic tram and train lines, with a dot at the center of each neighborhood they made.",
        }),
        /** Each town's page address, by the town's name. */
        towns: slugs,
        neighborhoods: pages.map(({ slug, name, towns, summary }) => ({ slug, name, town: towns[0] ?? '', summary })),
    });
