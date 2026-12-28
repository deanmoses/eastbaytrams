// Every company's page, made once at build time: the company's record in data/rail/, with the page's own words, its
// services, the map from maps/network/, and the service and city pages it links to. The company pages and their index
// read it. site/CLAUDE.md says more, under "Company pages".
import { pages as cities } from '#lib/cities/built.ts';
import { companyPages } from '#lib/companies/companies.ts';
import { network } from '#lib/map/built.ts';
import { records } from '#lib/rail/built.ts';
import { pages as services, told } from '#lib/services/built.ts';
import { sources } from '#lib/sources/built.ts';

/** Every company's page, the one with the most services first. */
export const pages = companyPages(told, network, records, services, cities, sources);
