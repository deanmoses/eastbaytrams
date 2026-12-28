// Every city's page, made once at build time: the city's own words and what is left to see from data/, its limits
// and its lines from maps/network/, the services from data/rail/, and the service pages it links to. The city pages,
// their index and the service pages read it. site/CLAUDE.md says more, under "City pages".
import contents from '#data/cities.json';
import remnants from '#data/remnants.json';
import { cityPages } from '#lib/cities/cities.ts';
import { network, names } from '#lib/map/built.ts';
import { records } from '#lib/rail/built.ts';
import { pages as services, told } from '#lib/services/built.ts';
import towns from '#maps/data/towns.json';
import { sources } from '#lib/sources/built.ts';

/** Every city's page, north to south. */
export const pages = cityPages(contents, remnants, towns, told, network, names, records, services, sources);

/** Each city's address, by its name: what a page that names a town links to. */
export const slugs: Record<string, string> = Object.fromEntries(pages.map((page) => [page.name, page.slug]));
