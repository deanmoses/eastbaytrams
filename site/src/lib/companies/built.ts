// Every company's page, made once at build time: the company's record in data/rail/, with the page's own words, its
// services, the map from maps/network/, and the service and town pages it links to. The company pages and their index
// read it. .claude/rules/site-history-pages.md says more.
import { pages as towns } from '#lib/towns/built.ts';
import { addresses } from '#lib/links/built.ts';
import { companyPages } from '#lib/companies/companies.ts';
import { network } from '#lib/map/built.ts';
import { claims, records } from '#lib/rail/built.ts';
import { pages as services, told } from '#lib/services/built.ts';
import { sources } from '#lib/sources/built.ts';

/** Every company's page, the one with the most services first. */
export const pages = companyPages(told, network, records, services, towns, sources, claims, addresses);
