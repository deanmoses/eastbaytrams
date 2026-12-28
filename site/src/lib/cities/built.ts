// Every city's page, made once at build time: the city's own words and what is left to see from data/, its limits
// and its lines from maps/network/, the services from data/rail/, and the route pages it links to. The city pages,
// their index and the route pages read it. site/CLAUDE.md says more, under "City pages".
import contents from '#data/cities.json';
import remnants from '#data/remnants.json';
import { cityPages } from '#lib/cities/cities.ts';
import { lines, names } from '#lib/map/built.ts';
import { records } from '#lib/rail/built.ts';
import { pages as routes } from '#lib/routes/built.ts';
import towns from '#maps/data/towns.json';
import list from '#maps/network.json';
import { sources } from '#lib/routes/built-sources.ts';

/** Every city's page, north to south. */
export const pages = cityPages(contents, remnants, towns, list, lines, names, records, routes, sources);

/** Each city's address, by its name: what a page that names a town links to. */
export const slugs: Record<string, string> = Object.fromEntries(pages.map((page) => [page.name, page.slug]));
