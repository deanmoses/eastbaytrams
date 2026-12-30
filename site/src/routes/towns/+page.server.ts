// The index of the town pages: every town, on the map of the whole network.
// .claude/rules/site-history-pages.md says more.
import { pages } from '#lib/towns/built.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import labels from '#maps/labels.json';
import { curled } from '#lib/quotes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () =>
    curled({
        /** The map of every line, in the frame of the Python build's picture of the network. */
        map: stillMap('towns', pageMap(labels.frame), {
            alt: "Map of the East Bay's historic tram and train lines, from Richmond through Berkeley and Oakland to Hayward.",
        }),
        towns: pages.map(({ name, slug, trams, metres, first, last }) => ({
            name,
            slug,
            /** How many tram services the town's page lists. */
            trams: trams.length,
            metres,
            first,
            last,
        })),
    });
