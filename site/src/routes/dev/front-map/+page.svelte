<!--
@component
The candidate picture for the front page: the old network of Berkeley and Oakland, one line at a time. A development
page: the build leaves it out.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import ServiceShow from '#lib/map/ServiceShow.svelte';
    import type { Label, MapLink } from '#lib/map/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const alt =
        'Map of the tram lines, Key Route trains and Southern Pacific trains in Berkeley and Oakland about 1916.';

    // The lines the show stops at: stand-ins until the owner picks.
    const SHOWN = ['key-5', 'key-6', 'key-4', 'key-1', 'key-24'];

    const cards = $derived(data.cards);
    const links: MapLink[] = $derived(cards.map(({ id, href, heading }) => ({ id, href, label: heading })));
    const stops = $derived(SHOWN.flatMap((id) => cards.filter((card) => card.id === id)));
    const others = $derived(cards.filter((card) => !SHOWN.includes(card.id)));
    // The town names of the show lead to each town's page.
    const linkedTowns: Label[] = $derived(
        data.towns.map((town) => {
            const slug = Object.entries(data.cities).find(([name]) => name.toUpperCase() === town.text)?.[1];
            return slug === undefined ? town : { ...town, href: resolve('/dev/cities/[slug]', { slug }) };
        }),
    );
</script>

<svelte:head>
    <title>Front page map · Development</title>
</svelte:head>

<main class="dev">
    <h1>Front page map</h1>
    <p>
        The whole network faint, over today's shore, and one line at a time drawn in with its facts. Every line and
        every town name is a link. The five lines are stand-ins.
    </p>
    <ServiceShow
        network={data.network}
        water={data.water}
        frame={data.showFrame}
        width={1250}
        {alt}
        base={data.base}
        labels={linkedTowns}
        {stops}
        {others}
        {links}
    />
</main>

<style>
    /* Everything on this page runs wide, the text too. */
    .dev {
        --measure: 76rem;
    }
</style>
