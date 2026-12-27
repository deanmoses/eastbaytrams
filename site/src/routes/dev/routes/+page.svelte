<!--
@component
The index of the route pages: the map of the old network, and a row for each tram route, tram line and train line
with a link to its page. The trains are a set of their own, last, split by company. A development page for now: the build leaves it out. docs/history-pages.md plans it, under "Route pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { inMiles } from '#lib/routes/routes.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    /** "Richmond to Hayward" for a route through many towns, and the towns themselves for one through a few. */
    const through = (towns: string[]): string =>
        towns.length > 3 ? `${towns[0] ?? ''} to ${towns.at(-1) ?? ''}` : towns.join(', ');
    /** "24 · Dwight Way", and the name alone for a route with no number. */
    const named = (route: { route: string; title: string }): string =>
        /^\d+$/v.test(route.route) ? `${route.route} · ${route.title}` : route.title;
    /** The year the first of the routes opened and the year the last of them closed. */
    const years = $derived.by(() => {
        const dates = data.routes
            .filter((route) => route.kind !== 'train')
            .flatMap((route) => route.span.map(({ date }) => date))
            .toSorted();
        return [dates[0]?.slice(0, 4) ?? '', dates.at(-1)?.slice(0, 4) ?? ''];
    });
    type Row = (typeof data.routes)[number];
    const trains = $derived(data.routes.filter((route) => route.kind === 'train'));
    /** The companies that ran trains, in the order the data has their lines. */
    const companies = $derived([...new Set(trains.map((route) => route.operator))]);
    // The numbered routes, then the tram lines that no numbered route ran on, then the trains, a table to a company.
    const groups = $derived([
        {
            title: 'The numbered routes',
            about: 'The services the Key System ran in 1932, by their numbers of that year.',
            tables: [
                {
                    company: '',
                    system: undefined,
                    column: 'Route',
                    routes: data.routes.filter((route) => route.kind === 'route'),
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
                    routes: data.routes.filter((route) => route.kind === 'line'),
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
                system: trains.find((route) => route.operator === company)?.system,
                column: 'Line',
                routes: trains.filter((route) => route.operator === company),
            })),
        },
    ]);
    /** What a row's miles say: a route not drawn to its end, and every train line, has more than is drawn. */
    const miles = (route: Row): string =>
        `${inMiles(route.metres)}${route.drawn === 'part' || route.kind === 'train' ? ' or more' : ''}`;
    /** The years a route ran: "1909 to 1938". */
    const ran = (span: { date: string }[]): string => span.map(({ date }) => date.slice(0, 4)).join(' to ');
</script>

<svelte:head>
    <title>The tram routes · East Bay Trams</title>
    <meta
        name="description"
        content="The East Bay's tram routes and the trains beside them, on a map and with a page for each. The oldest tram line opened in {years[0]} and the last closed in {years[1]}."
    />
</svelte:head>

<main>
    <PageTitle title="The tram routes" above={{ href: resolve('/'), text: 'East Bay Trams' }}>
        <p>
            The East Bay&rsquo;s tram routes, and the trains that ran beside them. The oldest tram line opened in {years[0]}
            and the last closed in {years[1]}.
        </p>
    </PageTitle>

    <MapFigure
        caption="Trams in red. Trains in dark green: the Key Route’s dashed and the Southern Pacific’s solid, each as far as its track along streets is drawn."
    >
        <PickMap
            network={data.network}
            water={data.water}
            frame={data.frame}
            base={data.base}
            cards={data.cards}
            labels={data.names}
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
                        {#each table.routes as route (route.slug)}
                            <tr>
                                <th scope="row">
                                    <a href={resolve('/dev/routes/[slug]', { slug: route.slug })}>{named(route)}</a>
                                </th>
                                <td>{through(route.towns)}</td>
                                <td>{miles(route)}</td>
                                <td>{ran(route.span)}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/each}
        </section>
    {/each}
    <p><small>A length marked &ldquo;or more&rdquo; is of a route or line not drawn to its end.</small></p>
</main>
