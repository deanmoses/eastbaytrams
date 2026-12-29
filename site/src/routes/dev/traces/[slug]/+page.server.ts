// A trace's page. Every record of data/rail/traces/ has one. site/CLAUDE.md says more, under "Trace pages".
import { error } from '@sveltejs/kit';
import { slugs } from '#lib/cities/built.ts';
import { network } from '#lib/map/built.ts';
import { isStretch } from '#lib/map/drawing.ts';
import { labelsOf } from '#lib/map/measure.ts';
import { pageMap } from '#lib/map/page-map.ts';
import { photographsAt } from '#lib/photos/built.ts';
import { pages } from '#lib/traces/built.ts';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no trace page at this address.');
    // The map names the streets of the services the trace belonged to, then the other streets that carried rails.
    const stretches = network.features.filter((feature) => isStretch(feature));
    const ids = new Set(page.services.map((service) => service.id));
    const own = stretches.filter((stretch) => stretch.properties.services.some((use) => ids.has(use.id)));
    return {
        page,
        map: pageMap(page.frame, { labels: page.frame === undefined ? [] : labelsOf(own, stretches, page.frame) }),
        /** The address of the page of the city it is in. */
        city: slugs[page.town],
        /** The old photographs of its place. */
        photos: photographsAt(page.id, page.photo),
    };
};
