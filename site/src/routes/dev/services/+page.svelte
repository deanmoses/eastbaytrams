<!--
@component
The index of the service pages: the map of the old network, and a row for each service that has a page, with a link
to it. The trains are a set of their own, last, split by company. A development page for now: the build leaves it out. docs/history-pages.md plans it, under "Service pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { inMiles } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    /** "Richmond to Hayward" for a service through many towns, and the towns themselves for one through a few. */
    const through = (towns: string[]): string =>
        towns.length > 3 ? `${towns[0] ?? ''} to ${towns.at(-1) ?? ''}` : towns.join(', ');
    /** "24 · Dwight Way", and the name alone for a service with no number. */
    const named = (service: { number: string | undefined; title: string }): string =>
        /^\d+$/v.test(service.number ?? '') ? `${service.number ?? ''} · ${service.title}` : service.title;
    /** The year the first of the trams opened and the year the last of them closed. */
    const years = $derived.by(() => {
        const dates = data.services
            .filter((service) => service.type === 'tram')
            .flatMap((service) => service.span.map(({ date }) => date))
            .toSorted();
        return [dates[0]?.slice(0, 4) ?? '', dates.at(-1)?.slice(0, 4) ?? ''];
    });
    type Row = (typeof data.services)[number];
    const trains = $derived(data.services.filter((service) => service.type === 'train'));
    /** The companies that ran trains, in the order the data has their lines. */
    const companies = $derived([...new Set(trains.map((service) => service.operator))]);
    // The numbered trams, then the trams with no number, then the trains, a table to a company.
    const groups = $derived([
        {
            title: 'The numbered routes',
            about: 'The services the Key System ran in 1932, by their numbers of that year.',
            tables: [
                {
                    company: '',
                    system: undefined,
                    column: 'Route',
                    services: data.services.filter(
                        (service) => service.type === 'tram' && service.number !== undefined,
                    ),
                },
            ],
        },
        {
            title: 'Other tram lines',
            about: 'Tram lines that none of those routes ran on.',
            tables: [
                {
                    company: '',
                    system: undefined,
                    column: 'Line',
                    services: data.services.filter(
                        (service) => service.type === 'tram' && service.number === undefined,
                    ),
                },
            ],
        },
        {
            title: 'The trains',
            about:
                'Trains, not trams. They ran along some of the same streets, and on to a ferry pier or, from 1939, over ' +
                'the Bay Bridge to San Francisco. Each line is given as far as its track along streets is drawn.',
            tables: companies.map((company) => ({
                company,
                system: trains.find((service) => service.operator === company)?.system,
                column: 'Line',
                services: trains.filter((service) => service.operator === company),
            })),
        },
    ]);
    /** What a row's miles say: a service not drawn to its end, and every train, has more than is drawn. */
    const miles = (service: Row): string =>
        `${inMiles(service.metres)}${service.drawn === 'part' || service.type === 'train' ? ' or more' : ''}`;
    /** The years a service ran: "1909 to 1938". */
    const ran = (span: { date: string }[]): string => span.map(({ date }) => date.slice(0, 4)).join(' to ');
</script>

<svelte:head>
    <title>The tram and train lines · East Bay Trams</title>
    <meta
        name="description"
        content="The East Bay's tram routes and the trains beside them, on a map and with a page for each. The oldest tram line opened in {years[0]} and the last closed in {years[1]}."
    />
</svelte:head>

<main>
    <PageTitle title="The tram and train lines" above={{ href: resolve('/'), text: 'East Bay Trams' }}>
        <p>
            The East Bay&rsquo;s tram routes, and the trains that ran beside them. The oldest tram line opened in {years[0]}
            and the last closed in {years[1]}.
        </p>
    </PageTitle>

    <MapFigure caption="A train line is drawn only as far as it ran along streets.">
        <PickMap
            map={data.map}
            alt="Map of the East Bay's tram and train lines, from Richmond through Berkeley and Oakland to Hayward."
        />
    </MapFigure>

    {#each groups as group (group.title)}
        <section>
            <h2>{group.title}</h2>
            <p>{group.about}</p>
            {#each group.tables as table (table.company)}
                {#if table.company !== ''}
                    <h3>
                        {#if table.system === undefined}{table.company}{:else}
                            <a href={resolve('/dev/systems/[slug]', { slug: table.system })}>{table.company}</a>
                        {/if}
                    </h3>
                {/if}
                <table>
                    <thead>
                        <tr>
                            <th scope="col">{table.column}</th><th scope="col">Through</th><th scope="col">Miles</th><th
                                scope="col"
                            >
                                Ran
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each table.services as service (service.slug)}
                            <tr>
                                <th scope="row">
                                    <a href={resolve('/dev/services/[slug]', { slug: service.slug })}>
                                        {named(service)}
                                    </a>
                                </th>
                                <td>{through(service.towns)}</td>
                                <td>{miles(service)}</td>
                                <td>{ran(service.span)}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/each}
        </section>
    {/each}
    <p><small>A length marked &ldquo;or more&rdquo; is of a route or line not drawn to its end.</small></p>
</main>
