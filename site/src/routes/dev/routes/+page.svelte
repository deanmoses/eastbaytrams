<!--
@component
The index of the route pages: the map of every tram route of the 1932 list, and a row for each with a link to its
page. A development page for now: the build leaves it out. docs/history-pages.md plans it, under "Route pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import { inMiles, inWords } from '#lib/routes/routes.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const count = $derived(data.routes.length);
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
    /** The years a route ran: "1909 to 1938". */
    const ran = (span: { date: string }[]): string => span.map(({ date }) => date.slice(0, 4)).join(' to ');
</script>

<svelte:head>
    <title>The tram routes · East Bay Trams</title>
    <meta
        name="description"
        content="The {count} tram routes the Key System ran in 1932, from Richmond to Hayward: a page for each."
    />
</svelte:head>

<main>
    <PageTitle title="The tram routes" above={{ href: resolve('/'), text: 'East Bay Trams' }}>
        {#if data.date !== undefined}
            <p>
                The {count} tram routes the Key System ran on {inWords(data.date)}, from Richmond to Hayward. The oldest
                opened in {years[0]} and the last closed in {years[1]}.
            </p>
        {/if}
    </PageTitle>

    <figure class="map">
        <NetworkMap
            network={data.network}
            water={data.water}
            frame={data.frame}
            show={{ layers: ['routes'] }}
            labels={data.towns}
            alt="Map of the Key System's tram routes in 1932, from Richmond through Berkeley and Oakland to Hayward."
        />
    </figure>

    <section>
        <h2>Every route</h2>
        <table>
            <thead>
                <tr><th>Route</th><th>Through</th><th>Miles</th><th>Ran</th></tr>
            </thead>
            <tbody>
                {#each data.routes as route (route.slug)}
                    <tr>
                        <th scope="row">
                            <a href={resolve('/dev/routes/[slug]', { slug: route.slug })}>
                                {named(route)}
                            </a>
                        </th>
                        <td>{through(route.towns)}</td>
                        <td>{inMiles(route.metres)}{route.drawn === 'part' ? ' or more' : ''}</td>
                        <td>{ran(route.span)}</td>
                    </tr>
                {/each}
            </tbody>
        </table>
        <p><small>A length marked &ldquo;or more&rdquo; is of a route not yet drawn to its end.</small></p>
    </section>
</main>

<style>
    /* The map runs wider than the text. */
    .map {
        max-width: var(--measure-wide);
        margin-top: var(--space-xl);
    }
</style>
