// The index of the trace pages: every trace, with those that have a place dotted on the map of the whole network.
// site/CLAUDE.md says more, under "Trace pages".
import { resolve } from '$app/paths';
import { pageMap } from '#lib/map/page-map.ts';
import { stillMap } from '#lib/map/still-map.ts';
import { slugs } from '#lib/towns/built.ts';
import { pages } from '#lib/traces/built.ts';
import labels from '#maps/labels.json';
import { curled } from '#lib/quotes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () =>
    curled({
        map: stillMap('traces', pageMap(labels.frame), {
            /** A dot at each trace that has a known place: a mark with no name is one, and its card opens on a click. */
            marks: pages.flatMap(({ point, slug, name, town, summary }) => {
                if (point === undefined) return [];
                const href = resolve('/traces/[slug]', { slug });
                return [
                    {
                        at: point,
                        card: {
                            id: `trace-${slug}`,
                            href,
                            heading: name,
                            under: town,
                            text: summary,
                            more: 'More about this trace',
                        },
                    },
                ];
            }),
            dotted: 'What the trams left behind',
            alt: "Map of the East Bay's historic tram and train lines, with a dot at each trace that has a known place.",
        }),
        /** Each town's page address, by the town's name. */
        towns: slugs,
        traces: pages.map(({ slug, title, name, town, hearsay }) => ({
            slug,
            title,
            name,
            town,
            hearsay: hearsay !== undefined,
        })),
    });
