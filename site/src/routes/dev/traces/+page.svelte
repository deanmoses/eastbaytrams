<!--
@component
The index of the trace pages: the map of the whole old network with each placed trace ringed, and the traces city by
city, each by the question its page answers. A development page for now: the build leaves it out.
docs/history-pages.md plans it, under "Traces pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    /** The cities that have a trace, in the order of the traces: north to south. */
    const towns = $derived([...new Set(data.traces.map((trace) => trace.town))]);
</script>

<svelte:head>
    <title>Traces of the trams · East Bay Trams</title>
    <meta
        name="description"
        content="What the East Bay's trams and trains left behind that you can still walk to: a wide street, a tunnel, a plaque, a name."
    />
</svelte:head>

<main>
    <PageTitle title="Traces of the trams" above={{ href: resolve('/'), text: 'East Bay Trams' }}>
        <p>The trams are gone. What they built is still here, and you can walk to it.</p>
    </PageTitle>

    <MapFigure>
        <PickMap
            map={data.map}
            marks={data.marks}
            alt="Map of the East Bay's historic tram and train lines, with a ring at each trace that has a known place."
        />
    </MapFigure>

    {#each towns as town (town)}
        <section>
            <h2>{town}</h2>
            <ul>
                {#each data.traces.filter((trace) => trace.town === town) as trace (trace.slug)}
                    <li>
                        <a href={resolve('/dev/traces/[slug]', { slug: trace.slug })}>{trace.title}</a>
                        {#if trace.hearsay}<small>Not confirmed</small>{/if}
                    </li>
                {/each}
            </ul>
        </section>
    {/each}
</main>
