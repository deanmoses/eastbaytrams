// The history's front door: the map of the whole network, and how much of it each section holds.
import { pages as companies } from '#lib/companies/built.ts';
import { whole } from '#lib/map/whole.ts';
import { pages as neighborhoods } from '#lib/neighborhoods/built.ts';
import { NEIGHBORHOODS_LIVE } from '#lib/neighborhoods/live.ts';
import { list } from '#lib/services/built.ts';
import { pages as towns } from '#lib/towns/built.ts';
import { pages as traces } from '#lib/traces/built.ts';
import { curled } from '#lib/quotes.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = () =>
    curled({
        ...whole('history'),
        services: list.length,
        trams: list.filter((service) => service.type === 'tram').length,
        trains: list.filter((service) => service.type === 'train').length,
        /** The years of the first tram and the last in any town, where the towns' records give them. */
        years: {
            from: towns.flatMap((town) => town.first?.date.slice(0, 4) ?? []).toSorted()[0],
            to: towns
                .flatMap((town) => town.last?.date.slice(0, 4) ?? [])
                .toSorted()
                .at(-1),
        },
        /** Every town with a page, north to south. */
        towns: towns.map(({ name, slug }) => ({ name, slug })),
        /** The neighborhoods with a page, once their pages are published: none until then, and the section is left off. */
        neighborhoods: NEIGHBORHOODS_LIVE ? neighborhoods.map(({ name, slug }) => ({ name, slug })) : [],
        traces: traces.length,
        companies: companies.map(({ name }) => name),
    });
