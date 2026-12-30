// The history's front door: the map of the whole network, and how much of it each section holds.
import { pages as companies } from '#lib/companies/built.ts';
import { whole } from '#lib/map/whole.ts';
import { list } from '#lib/services/built.ts';
import { pages as towns } from '#lib/towns/built.ts';
import { pages as traces } from '#lib/traces/built.ts';
import { curled } from '#lib/quotes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () =>
    curled({
        ...whole('history'),
        services: list.length,
        /** Every town with a page, north to south. */
        towns: towns.map(({ name, slug }) => ({ name, slug })),
        traces: traces.length,
        companies: companies.map(({ name }) => name),
    });
