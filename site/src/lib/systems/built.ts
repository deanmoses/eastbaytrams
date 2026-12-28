// Every system's page, made once at build time: the system's own words from data/, its services from data/rail/,
// its lines from maps/network/, and the route and city pages it links to. The system pages and their index read it.
// site/CLAUDE.md says more, under "System pages".
import contents from '#data/systems.json';
import { pages as cities } from '#lib/cities/built.ts';
import { lines } from '#lib/map/built.ts';
import { records } from '#lib/rail/built.ts';
import { pages as routes } from '#lib/routes/built.ts';
import { systemPages } from '#lib/systems/systems.ts';
import list from '#maps/network.json';
import { sources } from '#lib/routes/built-sources.ts';

/** Every system's page, in the order of the systems file. */
export const pages = systemPages(contents, list, lines, records, routes, cities, sources);
