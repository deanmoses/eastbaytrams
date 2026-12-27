// A route's page. Every route of the list has one. site/CLAUDE.md says more, under "Route pages".
import { error } from '@sveltejs/kit';
import type { Label } from '#lib/map/types.ts';
import { credit, lines, pages } from '#lib/routes/built.ts';
import water from '#maps/data/water.json';
import close from '#maps/labels-1916.json';
import whole from '#maps/labels.json';
import type { EntryGenerator, PageServerLoad } from './$types';

// A map wider than this, in degrees of longitude, shows more ground than the close picture's lettering suits.
const WIDE = 0.2;

export const entries: EntryGenerator = () => pages.map((page) => ({ slug: page.slug }));

export const load: PageServerLoad = ({ params }) => {
    const page = pages.find((candidate) => candidate.slug === params.slug);
    if (page === undefined) error(404, 'There is no route page at this address.');
    const [west, south, east, north] = page.frame ?? [0, 0, 0, 0];
    // Town names lie under the lines, borrowed from the Python build's two pictures: those of the close picture of
    // Berkeley and Oakland, and for a map that shows more ground than that picture, those of the whole network.
    const wide = east - west > WIDE;
    const towns: Label[] = (wide ? whole.labels : close.labels)
        .filter((label) => (wide ? label.style === 'Bold' : label.under === true))
        .filter(
            (label) =>
                label.at !== undefined &&
                west < label.at[0] &&
                label.at[0] < east &&
                south < label.at[1] &&
                label.at[1] < north,
        );
    return {
        page,
        network: lines,
        water,
        towns,
        /** How many routes the list has. */
        count: pages.length,
        credit,
    };
};
