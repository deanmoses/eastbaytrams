<!--
@component
The index of the route pages: the map of every tram route that has a page, and a row for each with a link to its
page. A development page for now: the build leaves it out. docs/history-pages.md plans it, under "Route pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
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
        const dates = data.routes.flatMap((route) => route.span.map(({ date }) => date)).toSorted();
        return [dates[0]?.slice(0, 4) ?? '', dates.at(-1)?.slice(0, 4) ?? ''];
    });
    // The numbered routes, then the lines that no numbered route ran on.
    const groups = $derived([
        {
            title: 'The numbered routes',
            about: 'The services the Key System ran in 1932, by their numbers of that year.',
            column: 'Route',
            routes: data.routes.filter((route) => route.kind === 'route'),
        },
        {
            title: 'Other lines',
            about: 'Lines that none of those routes ran on.',
            column: 'Line',
            routes: data.routes.filter((route) => route.kind === 'line'),
        },
    ]);
    /** The years a route ran: "1909 to 1938". */
    const ran = (span: { date: string }[]): string => span.map(({ date }) => date.slice(0, 4)).join(' to ');
</script>

<svelte:head>
    <title>The tram routes · East Bay Trams</title>
    <meta
        name="description"
        content="The East Bay's tram routes, on a map and with a page for each. The oldest opened in {years[0]} and the last closed in {years[1]}."
    />
</svelte:head>

<main>
    <PageTitle title="The tram routes" above={{ href: resolve('/'), text: 'East Bay Trams' }}>
        <p>The East Bay&rsquo;s tram routes. The oldest opened in {years[0]} and the last closed in {years[1]}.</p>
    </PageTitle>

    <MapFigure>
        <NetworkMap
            network={data.network}
            water={data.water}
            frame={data.frame}
            show={{ kinds: ['tram'] }}
            labels={data.names}
            alt="Map of the East Bay's tram lines, from Richmond through Berkeley and Oakland to Hayward."
        />
    </MapFigure>

    {#each groups as group (group.title)}
        <section>
            <h2>{group.title}</h2>
            <p>{group.about}</p>
            <table>
                <thead>
                    <tr>
                        <th scope="col">{group.column}</th><th scope="col">Through</th><th scope="col">Miles</th><th
                            scope="col"
                        >
                            Ran
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {#each group.routes as route (route.slug)}
                        <tr>
                            <th scope="row">
                                <a href={resolve('/dev/routes/[slug]', { slug: route.slug })}>{named(route)}</a>
                            </th>
                            <td>{through(route.towns)}</td>
                            <td>{inMiles(route.metres)}{route.drawn === 'part' ? ' or more' : ''}</td>
                            <td>{ran(route.span)}</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </section>
    {/each}
    <p><small>A length marked &ldquo;or more&rdquo; is of a route not yet drawn to its end.</small></p>
</main>
