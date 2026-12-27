<!--
@component
The network map showing one line at a time, with a card of facts about it beside the map. It steps on by itself, and
a reader can stop it, step it, or pick a line. Every line on the map is a link to its page.

Before the browser starts it, and with scripts off, it is the whole network with the list of lines beside it, so
nothing is lost.
-->
<script lang="ts">
    import NetworkMap from './NetworkMap.svelte';
    import type { Base, Frame, Label, MapLink, Network, Selection, Water } from './types.ts';

    /** A line the show stops at. */
    interface Stop {
        /** The id of the route or line of track, such as `key-6`. */
        id: string;
        /** Its page's address. */
        href: string;
        /** What it is called: "Route 6, the College line". */
        heading: string;
        /** A few short facts about it, each a label and what it holds. */
        facts: { label: string; text: string }[];
    }

    interface Props {
        network: Network;
        water: Water[];
        frame: Frame;
        width?: number;
        show?: Selection | undefined;
        labels?: Label[];
        /** Today's streets and landmarks, to draw under the lines. */
        base?: Base | undefined;
        alt: string;
        /** The lines to stop at, in order. */
        stops: Stop[];
        /** Every line of the map that has a page, to make a link of. */
        links?: MapLink[];
        /** How long each line stays, in seconds. */
        seconds?: number;
    }

    let {
        network,
        water,
        frame,
        width = 800,
        show,
        labels = [],
        base,
        alt,
        stops,
        links = [],
        seconds = 7,
    }: Props = $props();

    // Nothing is picked until the browser starts the show.
    let at = $state<number | undefined>();
    let isPlaying = $state(true);
    let isHeld = $state(false);
    let pointed = $state<MapLink | undefined>();
    const stop = $derived(at === undefined ? undefined : stops[at]);

    const step = (by: number): void => {
        at = ((at ?? -1) + by + stops.length) % stops.length;
    };

    $effect(() => {
        // A reader who has asked for less motion steps it themself.
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) isPlaying = false;
        at = 0;
    });

    $effect(() => {
        const timer =
            isPlaying && !isHeld
                ? setInterval(() => {
                      step(1);
                  }, seconds * 1000)
                : undefined;
        return () => {
            clearInterval(timer);
        };
    });
</script>

<!-- The outer box is what the layout asks the width of: a box cannot ask its own. -->
<div class="room">
    <div class="show">
        <!-- The show waits while the pointer is on the map, so a line does not change under a reader about to click. -->
        <div
            class="map"
            role="presentation"
            onpointerenter={() => (isHeld = true)}
            onpointerleave={() => (isHeld = false)}
        >
            <NetworkMap
                {network}
                {water}
                {frame}
                {width}
                {show}
                {labels}
                {base}
                {alt}
                {links}
                solo={stop?.id}
                onpoint={(link: MapLink | undefined) => {
                    pointed = link;
                }}
            />
            {#if stop}
                <p class="pointed">{pointed ? pointed.label : 'Every line on the map is a link to its story.'}</p>
            {/if}
        </div>

        <div>
            {#if stop}
                <!-- Read out only when the reader steps it: a show that plays would never stop talking. -->
                <div aria-live={isPlaying ? 'off' : 'polite'}>
                    <h3><a href={stop.href}>{stop.heading}</a></h3>
                    <dl>
                        {#each stop.facts as fact (fact.label)}
                            <dt>{fact.label}</dt>
                            <dd>{fact.text}</dd>
                        {/each}
                    </dl>
                    <p><a href={stop.href}>The whole story of this line</a></p>
                </div>
                <div class="controls">
                    <button
                        type="button"
                        onclick={() => {
                            step(-1);
                        }}
                    >
                        Back
                    </button>
                    <button type="button" onclick={() => (isPlaying = !isPlaying)}>
                        {isPlaying ? 'Pause' : 'Play'}
                    </button>
                    <button
                        type="button"
                        onclick={() => {
                            step(1);
                        }}
                    >
                        Next
                    </button>
                </div>
            {/if}
            <ol class={{ picking: stop !== undefined }}>
                {#each stops as each, index (each.id)}
                    <li>
                        {#if stop}
                            <button
                                type="button"
                                aria-current={index === at ? 'true' : undefined}
                                onclick={() => {
                                    at = index;
                                    isPlaying = false;
                                }}
                            >
                                {each.heading}
                            </button>
                        {:else}
                            <a href={each.href}>{each.heading}</a>
                        {/if}
                    </li>
                {/each}
            </ol>
        </div>
    </div>
</div>

<style>
    .show {
        display: grid;
        grid-template-columns: minmax(0, auto) minmax(16rem, 24rem);
        gap: var(--space-l) var(--space-xl);
        align-items: start;
        justify-content: start;
    }

    .room {
        container-type: inline-size;
    }

    /* The whole map shows in the window, however tall the window is. */
    .map {
        --map-max-height: 88vh;
    }

    .pointed {
        margin: var(--space-xs) 0 0;
        font-family: var(--display);
        font-size: var(--size-small);
        color: var(--green);
    }

    @container (width <= 44rem) {
        .show {
            grid-template-columns: minmax(0, 1fr);
        }
    }

    h3 {
        margin-top: 0;
    }

    dl {
        display: grid;
        grid-template-columns: auto 1fr;
        gap: var(--space-2xs) var(--space-m);
        margin: 0 0 var(--space-m);
    }

    dt {
        font-family: var(--display);
        color: var(--green);
    }

    dd {
        margin: 0;
    }

    .controls {
        display: flex;
        gap: var(--space-xs);
        margin-block: var(--space-m);
    }

    button {
        padding: var(--space-2xs) var(--space-s);
        font: inherit;
        font-family: var(--display);
        color: var(--green);
        cursor: pointer;
        background: none;
        border: 2px solid var(--green);
        border-radius: 4px;
    }

    ol {
        padding-left: 0;
        margin: 0;
        list-style: none;
    }

    .picking button {
        padding: 0;
        font-family: var(--text);
        font-size: var(--size-small);
        text-align: left;
        border: 0;
    }

    .picking button[aria-current] {
        font-weight: 700;
        color: var(--brick);
    }
</style>
