<!--
@component
The candidate picture for the front page: a tight map of the track of Berkeley and Oakland about 1916, twice, alike
but for the town names. A development page: the build leaves it out.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import RouteShow from '#lib/map/RouteShow.svelte';
    import { inMiles } from '#lib/routes/routes.ts';
    import type { Label, MapLink, Point } from '#lib/map/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    // Berkeley from Solano Avenue down, Emeryville, and Oakland as far as the foot of Broadway and the east side of
    // Lake Merritt. The hills and all but a strip of the bay are left out, so the lines fill the picture.
    const frame = $derived(data.frame);
    // Drawn narrow, so the lines stay heavy when a phone shrinks the picture to half.
    const width = 800;
    const alt =
        'Map of the tram lines, Key Route trains and Southern Pacific trains in Berkeley and Oakland about 1916.';

    // Every town's name is set alike within a picture: one size, one weight.
    interface Town {
        text: string;
        at: Point;
        angle?: number;
    }
    const namesUnder: Town[] = [
        { text: 'ALBANY', at: [-122.2925, 37.8855] },
        { text: 'BERKELEY', at: [-122.2715, 37.8665] },
        { text: 'EMERYVILLE', at: [-122.2925, 37.838], angle: 76 },
        { text: 'PIEDMONT', at: [-122.2465, 37.8215] },
        { text: 'OAKLAND', at: [-122.266, 37.8135] },
    ];
    const under: Label[] = namesUnder.map((town) => ({ ...town, size: 40, style: 'Bold', spacing: 0.25, under: true }));
    const namesBeside: Town[] = [
        { text: 'ALBANY', at: [-122.2925, 37.8875] },
        { text: 'BERKELEY', at: [-122.2861, 37.8654] },
        { text: 'EMERYVILLE', at: [-122.2845, 37.8417] },
        { text: 'PIEDMONT', at: [-122.2405, 37.8275] },
        { text: 'OAKLAND', at: [-122.267, 37.8141] },
    ];
    const beside: Label[] = namesBeside.map((town) => ({
        ...town,
        size: 23,
        style: 'Bold',
        spacing: 0.12,
        halo: true,
    }));

    // The lines the show stops at: stand-ins until the owner picks.
    const SHOWN = ['key-5', 'key-6', 'key-4', 'key-1', 'key-24'];

    const address = (slug: string): string => resolve('/dev/routes/[slug]', { slug });
    const links: MapLink[] = $derived(
        data.pages.map((page) => ({ id: page.id, href: address(page.slug), label: page.heading })),
    );
    const stops = $derived(
        SHOWN.flatMap((id) => {
            const page = data.pages.find((candidate) => candidate.id === id);
            if (!page) return [];
            return [
                {
                    id,
                    href: address(page.slug),
                    heading: page.heading,
                    facts: [
                        { label: 'Ran through', text: page.towns.join(', ') },
                        ...page.span.map((event) => ({ label: event.label, text: event.when })),
                        { label: 'Length', text: `${inMiles(page.metres)} miles` },
                        ...(page.buses.length > 0 ? [{ label: 'Today', text: `Bus ${page.buses.join(', ')}` }] : []),
                    ],
                },
            ];
        }),
    );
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
        A candidate for the front page: the track of about 1916 in Berkeley and Oakland, with the bay shore of 1920. The
        two pictures differ only in the town names.
    </p>

    <h2>One line at a time</h2>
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
        {links}
    />

    <h2>Town names under the lines</h2>
    <figure>
        <NetworkMap
            network={data.network}
            water={data.shore}
            {frame}
            {width}
            show={{ layers: ['track'] }}
            {alt}
            labels={under}
        />
        <figcaption>{@render key()}</figcaption>
    </figure>

    <h2>Town names beside the lines</h2>
    <figure>
        <NetworkMap
            network={data.network}
            water={data.shore}
            {frame}
            {width}
            show={{ layers: ['track'] }}
            {alt}
            labels={beside}
        />
        <figcaption>{@render key()}</figcaption>
    </figure>
</main>

{#snippet key()}
    <span class="where">Berkeley and Oakland, about 1916</span>
    <span class="kind"><svg viewBox="0 0 36 8" aria-hidden="true"><path class="tram" d="M2 4h32" /></svg>Trams</span>
    <span class="kind">
        <svg viewBox="0 0 36 8" aria-hidden="true"><path class="key" d="M2 4h32" /></svg>Key Route trains
    </span>
    <span class="kind">
        <svg viewBox="0 0 36 8" aria-hidden="true"><path d="M2 4h32" /></svg>Southern Pacific trains
    </span>
{/snippet}

<style>
    /* Everything on this page runs wide, the text too. */
    .dev {
        --measure: 76rem;
    }

    .dev h2 {
        margin-top: var(--space-2xl);
    }

    figure {
        margin: 0;
    }

    figcaption {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2xs) var(--space-m);
        margin-top: var(--space-xs);
        font-size: var(--size-small);
    }

    .where {
        flex-basis: 100%;
        font-family: var(--display);
        font-size: var(--size-body);
        color: var(--green);
    }

    .kind {
        display: inline-flex;
        gap: var(--space-2xs);
        align-items: center;
        white-space: nowrap;
    }

    /* A sample of each kind of line, as NetworkMap.svelte draws it. */
    .kind svg {
        width: 2.25em;
        height: 0.5em;
    }

    .kind path {
        fill: none;
        stroke: var(--green);
        stroke-width: 4;
        stroke-linecap: round;
    }

    .kind .tram {
        stroke: var(--brick);
    }

    .kind .key {
        stroke-linecap: butt;
        stroke-dasharray: 9 5;
    }
</style>
