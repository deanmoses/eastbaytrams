<!--
@component
The index of the route pages: the map of every tram route of the 1932 list, and a row for each with a link to its
page. A development page for now: the build leaves it out. docs/history-pages.md plans it, under "Route pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import Squares from '#lib/blocks/Squares.svelte';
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
    /** The years a route ran: "1909 to 1938". */
    const years = (span: { when: string }[]): string =>
        span.map(({ when }) => /\d{4}/v.exec(when)?.[0] ?? '').join(' to ');
</script>

<svelte:head>
    <title>The tram routes · East Bay Trams</title>
    <meta
        name="description"
        content="The {count} tram routes the Key System ran in 1932, from Richmond to Hayward: a page for each."
    />
</svelte:head>

<main>
    <header>
        <p class="kicker"><a href={resolve('/')}>East Bay Trams</a></p>
        <h1>The tram routes</h1>
        <Squares />
        {#if data.date !== undefined}
            <p>
                On {inWords(data.date)}, the Key System ran {count} tram routes, from Richmond to Hayward. Each has a page.
            </p>
        {/if}
    </header>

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
                        <td>{years(route.span)}</td>
                    </tr>
                {/each}
            </tbody>
        </table>
        <p><small>A length marked &ldquo;or more&rdquo; is of a route not yet drawn to its end.</small></p>
    </section>
</main>

<style>
    header {
        --squares-margin: var(--space-m);

        margin-top: var(--space-l);
        text-align: center;
    }

    .kicker {
        margin-bottom: var(--space-s);
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-small);
        letter-spacing: var(--tracking-lettering);
        text-transform: uppercase;
        color: var(--brick);
    }

    /* The map runs wider than the text. */
    .map {
        max-width: var(--measure-wide);
        margin-top: var(--space-xl);
    }
</style>
