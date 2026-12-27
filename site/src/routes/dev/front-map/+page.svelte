<!--
@component
The candidate picture for the front page: the old network of Berkeley and Oakland, one line at a time. A development
page: the build leaves it out.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import RouteShow from '#lib/map/RouteShow.svelte';
    import type { Label, MapLink, Point } from '#lib/map/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const alt =
        'Map of the tram lines, Key Route trains and Southern Pacific trains in Berkeley and Oakland about 1916.';

    interface Town {
        text: string;
        at: Point;
    }
    const namesBeside: Town[] = [
        { text: 'ALBANY', at: [-122.2925, 37.8875] },
        { text: 'BERKELEY', at: [-122.2861, 37.8654] },
        { text: 'EMERYVILLE', at: [-122.2845, 37.8417] },
        { text: 'PIEDMONT', at: [-122.2405, 37.8275] },
        { text: 'OAKLAND', at: [-122.267, 37.8141] },
    ];
    // The lines the show stops at: stand-ins until the owner picks.
    const SHOWN = ['key-5', 'key-6', 'key-4', 'key-1', 'key-24'];

    const cards = $derived(data.cards);
    const links: MapLink[] = $derived(cards.map(({ id, href, heading }) => ({ id, href, label: heading })));
    const stops = $derived(SHOWN.flatMap((id) => cards.filter((card) => card.id === id)));
    const others = $derived(cards.filter((card) => !SHOWN.includes(card.id)));
    // The town names of the show lead to each town's page.
    const linkedTowns: Label[] = $derived(
        namesBeside.map((town) => {
            const name = town.text.charAt(0) + town.text.slice(1).toLowerCase();
            const slug = data.cities[name];
            return {
                ...town,
                size: 23,
                style: 'Bold',
                spacing: 0.12,
                halo: true,
                ...(slug === undefined ? {} : { href: resolve('/dev/cities/[slug]', { slug }) }),
            };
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
    <RouteShow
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
