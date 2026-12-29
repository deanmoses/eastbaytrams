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

    let { data }: PageProps = $props();
</script>

<PageHead
    title="The East Bay Historic Rail Network"
    description="Trams ran in eleven East Bay towns, from Richmond to Hayward. Look up your street, your town or an old line, and see what the trams left behind."
/>

<main>
    <!-- The no-break spaces leave one place to break: "The East Bay", "Historic Rail Network". -->
    <PageTitle title="The East&nbsp;Bay Historic&nbsp;Rail&nbsp;Network">
        <p>In the 1920s, trams carried more than 100 million passengers a year through the East Bay.</p>
        <p class="call"><a href={resolve('/')}>It&rsquo;s time to bring trams&nbsp;back.</a></p>
    </PageTitle>

    <MapFigure>
        <WholeMap map={data.map} />
    </MapFigure>
    <p><small>{data.credit}</small></p>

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
    /* The campaign's call, set as the tram page sets its own line. */
    .call {
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-lead);
        line-height: var(--leading-display);
        letter-spacing: var(--tracking-display);
        text-wrap: balance;
    }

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
