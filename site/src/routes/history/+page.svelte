<!--
@component
The history's front door: the map of the whole network, the street lookup, and then a way in for each other question a
reader might come with.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import StreetForm from '#lib/blocks/StreetForm.svelte';
    import WholeMap from '#lib/blocks/WholeMap.svelte';
    import type { PageProps } from './$types';

    import { counted } from '#lib/words.ts';

    let { data }: PageProps = $props();
    const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);
</script>

<PageHead
    title="The East Bay Historic Rail Network"
    description="Trams ran in {counted(
        data.towns.length,
        'East Bay town',
    )}, from Richmond to Hayward. Look up your street, your town or a historic line, and see what the trams left behind."
/>

<main>
    <!-- The no-break spaces leave one place to break: "The East Bay", "Historic Rail Network". -->
    <PageTitle title="The East&nbsp;Bay Historic&nbsp;Rail&nbsp;Network">
        <p>
            {#if data.years.from !== undefined && data.years.to !== undefined}
                For {Number(data.years.to) - Number(data.years.from)} years, from {data.years.from} to {data.years.to},
                the East Bay was a land of trams.
            {/if}
            At its peak in the 1920s, the network carried more than 100 million passengers a year.
            {capital(counted(data.trams, 'tram line', 'tram lines', true))} and {counted(data.trains, 'train line')} ran through
            {counted(data.towns.length, 'town')}.
        </p>
    </PageTitle>

    <MapFigure>
        <WholeMap map={data.map} />
    </MapFigure>

    <section>
        <h2>Were there trams near&nbsp;you?</h2>
        <p>Give your street and see which lines ran within a ten-minute walk.</p>
        <StreetForm places={data.places} />
    </section>

    <section>
        <h2><a href={resolve('/towns')}>Was yours a tram town?</a></h2>
        <ul class="towns" role="list">
            {#each data.towns as town (town.slug)}
                <li><a href={resolve('/towns/[slug]', { slug: town.slug })}>{town.name}</a></li>
            {/each}
        </ul>
    </section>

    {#if data.neighborhoods.length > 0}
        <section>
            <h2><a href={resolve('/neighborhoods')}>Which neighborhoods did the trams make?</a></h2>
            <ul class="towns" role="list">
                {#each data.neighborhoods as place (place.slug)}
                    <li><a href={resolve('/neighborhoods/[slug]', { slug: place.slug })}>{place.name}</a></li>
                {/each}
            </ul>
        </section>
    {/if}

    <section>
        <h2><a href={resolve('/traces')}>What can you still see?</a></h2>
        <p>Wide medians, stairs, a tunnel: {data.traces} things the trams and trains left behind.</p>
    </section>

    <section>
        <h2><a href={resolve('/services')}>Where did each line go?</a></h2>
        <p>All {data.services} tram and train lines on one map, with the streets each one ran along.</p>
    </section>

    <section>
        <h2><a href={resolve('/companies')}>Who ran them?</a></h2>
        <p>{new Intl.ListFormat('en-US').format(data.companies)}.</p>
    </section>
</main>

<style>
    section {
        margin-top: var(--space-l);
        padding-top: var(--space-l);
        border-top: 1px solid var(--khaki);
    }

    h2 {
        margin-bottom: var(--space-xs);
    }

    .towns {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2xs) var(--space-m);
        padding: 0;
        list-style: none;
    }
</style>
