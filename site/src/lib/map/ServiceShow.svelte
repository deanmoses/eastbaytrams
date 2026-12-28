<!--
@component
The network map showing one service at a time, with a card of facts about it beside the map. It steps on by itself, and
a reader can stop it, step it, or pick a service. Every service on the map is a link to its page.

Before the browser starts it, and with scripts off, it is the whole network with the list of services beside it, so
nothing is lost.
-->
<script lang="ts">
    import { clearCorner } from './drawing.ts';
    import ServiceCard from './ServiceCard.svelte';
    import NetworkMap from './NetworkMap.svelte';
    import type { Base, Card, Frame, Label, MapLink, Network, Selection, Water } from './types.ts';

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
        /** The services to stop at, in order. */
        stops: Card[];
        /** The other services of the map, whose card shows when a reader clicks one. */
        others?: Card[];
        /** Every service of the map that has a page, to make a link of. */
        links?: MapLink[];
        /** How long each service stays, in seconds. */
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
        others = [],
        links = [],
        seconds = 7,
    }: Props = $props();

    // Nothing is picked until the browser starts the show.
    let at = $state<number | undefined>();
    let isPlaying = $state(true);
    let isHeld = $state(false);
    // A service the reader clicked on the map, shown in place of the show's own until the reader steps on.
    let picked = $state<Card | undefined>();
    const stop = $derived(picked ?? (at === undefined ? undefined : stops[at]));
    // The card lies on the map in the corner the service keeps most clear of. It takes this much of the map each way.
    const corner = $derived(stop ? clearCorner(network, stop.id, frame, [0.36, 0.36]) : undefined);
    let pointed = $state<MapLink | undefined>();

    const step = (by: number): void => {
        picked = undefined;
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
            <!-- The card of facts lies over the map where there is room for it, and under the map where there is not. -->
            <div class="over">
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
                    onpick={(link: MapLink) => {
                        picked = [...stops, ...others].find((each) => each.id === link.id);
                        isPlaying = false;
                    }}
                />
                {#if stop && corner}
                    <!-- Read out only when the reader steps it: a show that plays would never stop talking. -->
                    <ServiceCard card={stop} {corner} live={isPlaying ? 'off' : 'polite'} />
                {/if}
            </div>
            {#if stop}
                <p class="pointed">{pointed ? pointed.label : 'Click any line to see its story.'}</p>
            {/if}
        </div>

        <div>
            {#if stop}
                <div class="controls">
                    <button
                        type="button"
                        onclick={() => {
                            step(-1);
                        }}
                    >
                        Back
                    </button>
                    <button
                        type="button"
                        onclick={() => {
                            isPlaying = !isPlaying;
                            if (isPlaying) picked = undefined;
                        }}
                    >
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
                                aria-current={!picked && index === at ? 'true' : undefined}
                                onclick={() => {
                                    at = index;
                                    picked = undefined;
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

    .over {
        position: relative;
        width: fit-content;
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
