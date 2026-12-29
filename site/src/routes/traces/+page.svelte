<!--
@component
The index of the trace pages: the map of the whole old network with each placed trace ringed, and the traces town by
town, each by the question its page answers. docs/history-pages.md plans it, under "Traces pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    /** The towns that have a trace, in the order of the traces: north to south. */
    const towns = $derived([...new Set(data.traces.map((trace) => trace.town))]);
</script>

<PageHead
    trail={[{ name: 'East Bay Historic Rail Network', path: resolve('/history') }]}
    kind="collection"
    items={data.traces.map((trace) => ({ name: trace.title, path: resolve('/traces/[slug]', { slug: trace.slug }) }))}
    title="What the East Bay’s trams left behind"
    description="What the East Bay’s trams and trains left that you can still walk to: a wide street, a tunnel, a flight of stairs, a name. {data
        .traces.length} of them, town by town."
/>

<main>
    <PageTitle
        title="Traces of the trams"
        above={[{ href: resolve('/history'), text: 'East Bay Historic Rail Network' }]}
    >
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
            <h2>
                {#if data.towns[town] === undefined}{town}{:else}<a
                        href={resolve('/towns/[slug]', { slug: data.towns[town] })}
                    >
                        {town}
                    </a>{/if}
            </h2>
            <ul>
                {#each data.traces.filter((trace) => trace.town === town) as trace (trace.slug)}
                    <li>
                        <a href={resolve('/traces/[slug]', { slug: trace.slug })}>{trace.title}</a>
                        {#if trace.hearsay}<small>Not confirmed</small>{/if}
                    </li>
                {/each}
            </ul>
        </section>
    {/each}
</main>
