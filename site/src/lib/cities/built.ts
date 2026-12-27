// Every city's page, made once at build time: the city's own words and what is left to see from data/, its limits
// and its lines from maps/network/, and the route pages it links to. The city pages, their index and the route pages
// read it. site/CLAUDE.md says more, under "City pages".
import contents from '#data/cities.json';
import remnants from '#data/remnants.json';
import { cityPages } from '#lib/cities/cities.ts';
import type { Frame, Label } from '#lib/map/types.ts';
import { lines, pages as routes } from '#lib/routes/built.ts';
import towns from '#maps/data/towns.json';
import close from '#maps/labels-1916.json';
import whole from '#maps/labels.json';
import list from '#maps/network.json';
import sources from '#maps/sources.json';

// A map wider than this, in degrees of longitude, shows more ground than the close picture's lettering suits.
const WIDE = 0.2;

/** Every city's page, north to south. */
export const pages = cityPages(contents, remnants, towns, list, lines, routes, sources);

/** Each city's address, by its name: what a page that names a town links to. */
export const slugs: Record<string, string> = Object.fromEntries(pages.map((page) => [page.name, page.slug]));

/**
 * The town names that lie under the lines of a map, borrowed from the Python build's two pictures: those of the
 * close picture of Berkeley and Oakland, and for a map that shows more ground than that, those of the whole network.
 */
export function townNames([west, south, east, north]: Frame): Label[] {
    const wide = east - west > WIDE;
    return (wide ? whole.labels : close.labels)
        .filter((label) => (wide ? label.style === 'Bold' : label.under === true))
        .filter(
            (label) =>
                label.at !== undefined &&
                west < label.at[0] &&
                label.at[0] < east &&
                south < label.at[1] &&
                label.at[1] < north,
        );
}
