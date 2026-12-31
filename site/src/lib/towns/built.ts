// Every town's page, made once at build time: the town's own words from data/, its limits
// and its lines from maps/network/, the services from data/rail/, and the service pages it links to. The town pages,
// their index and the service pages read it. .claude/rules/site-history-pages.md says more.
import { addresses } from '#lib/links/built.ts';
import { townPages } from '#lib/towns/towns.ts';
import { network } from '#lib/map/built.ts';
import { claims, names, records, towns } from '#lib/rail/built.ts';
import { pages as services, told } from '#lib/services/built.ts';
import limits from '#maps/data/towns.json';
import { sources } from '#lib/sources/built.ts';

/** Every town's page, north to south. */
export const pages = townPages(towns, limits, told, network, names, records, services, sources, claims, addresses);

/** Each town's address, by its name: what a page that names a town links to. */
export const slugs: Record<string, string> = Object.fromEntries(pages.map((page) => [page.name, page.slug]));
