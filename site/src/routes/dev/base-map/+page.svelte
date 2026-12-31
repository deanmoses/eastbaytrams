<!--
@component
Today's streets and landmarks from maps/base/, drawn plainly and at full strength to check the data by eye: which
streets are classed as freeway, major or minor, and where each landmark is. The site's maps draw the same data faintly
under the historic lines. A development page: the build leaves it out.
-->
<script lang="ts">
    import Ground from '#lib/map/Ground.svelte';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
</script>

<svelte:head>
    <title>Base map · Development</title>
</svelte:head>

<main class="dev">
    <h1>Base map</h1>
    <p>
        Today's East Bay as <code>maps/base/</code> builds it, for checking that data after a change to it:
        {data.counts.map((count) => `${count.lines} ${count.kind} lines`).join(', ')}
        and {data.landmarks} landmarks. Khaki is a freeway, dark a major street and pale a minor one. Green is a landmark:
        an area, a line or a point, or one of the {data.green} pieces of open land, which have no name. Pale khaki is built
        ground, such as a campus. Teal is today's water, from <code>maps/network/</code>.
    </p>

    {#each data.drawings as drawing (drawing.title)}
        <h2>{drawing.title}</h2>
        <svg
            class="base-map"
            viewBox="0 0 {drawing.width} {drawing.height}"
            width={drawing.width}
            height={drawing.height}
            role="img"
            aria-label="Today's streets and landmarks: {drawing.title}"
        >
            <rect class="paper" width={drawing.width} height={drawing.height} />
            <Ground layers={drawing.ground} />
            {#each drawing.spans as span (span)}<path class="span" d={span} />{/each}
            {#each drawing.dots as [x, y] (`${x} ${y}`)}<circle class="dot" cx={x} cy={y} r="4" />{/each}
            <!-- eslint-disable-next-line svelte/require-each-key -- two streets may share a name, and none moves -->
            {#each drawing.letters as letters}
                <text
                    class="name"
                    x={letters.at[0]}
                    y={letters.at[1]}
                    text-anchor={letters.anchor}
                    font-size={letters.size}
                >
                    {letters.text}
                </text>
            {/each}
        </svg>
    {/each}
</main>

<style>
    /* Everything on this page runs wide, the text too. */
    .dev {
        --measure: 90rem;
    }

    .base-map {
        display: block;
        width: auto;
        max-width: 100%;
        height: auto;
    }

    .paper {
        fill: var(--paper);
    }

    .span {
        fill: none;
        stroke: var(--green);
        stroke-width: 3;
    }

    .dot {
        fill: var(--green);
    }

    /* An edge of paper round each name keeps it clear of the streets under it. */
    .name {
        font-family: var(--display);
        fill: var(--green);
        stroke: var(--paper);
        stroke-width: 2.5;
        stroke-linejoin: round;
        paint-order: stroke;
    }
</style>
