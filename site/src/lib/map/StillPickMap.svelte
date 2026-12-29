<!--
@component
The network map as PickMap.svelte shows it, drawn once at build time: the page holds the drawing as finished markup
and none of the data it was drawn from. The pointer highlights a service by the drawing's own styles, and a click
lays a card of its facts on the map. With scripts off a click on a service leads straight to its page.

`stillMap()` of still-map.ts makes what this takes, in a page's +page.server.ts.
-->
<script lang="ts">
    import { on } from 'svelte/events';
    import { browser } from '$app/env';
    import { cardShare, cornerClearOf, partOnScreen, roomFor, WHOLE } from './drawing.ts';
    import MapKey from './MapKey.svelte';
    // The drawing's styles: the component itself draws only at build time.
    import './NetworkMap.svelte';
    import ServiceCard from './ServiceCard.svelte';
    import { kept } from './still.ts';
    import type { StillMap } from './still-map.ts';
    import type { Card, Pixel } from './types.ts';

    interface Props {
        map: StillMap;
    }

    let { map }: Props = $props();

    // In the browser the drawing is already in the page, and Svelte keeps what the build wrote there whatever this
    // says, so long as it says something.
    const markup = $derived(browser ? '<!-- drawn at build time -->' : (kept(map.key) ?? ''));

    let box = $state<HTMLElement>();
    // The service the reader clicked, whose card is on the map.
    let picked = $state<Card | undefined>();
    let wide = $state(0);
    let tall = $state(0);
    // The card's own height, which is 220 px until the browser has laid it out.
    let high = $state(0);
    const share = $derived(cardShare(wide, tall, high));
    // The part of the map that was on screen at the click: the card lies in a corner of that.
    let seen = $state(WHOLE);
    const part = $derived(roomFor(seen, wide, tall, high));

    /** Spots every 10 px along some of the drawing's paths, in the px of a drawing 1000 wide. */
    function spotsOn(paths: Iterable<SVGPathElement>, scale: number): Pixel[] {
        const spots: Pixel[] = [];
        for (const path of paths) {
            const length = path.getTotalLength();
            for (let along = 0; along <= length; along += 10 / scale) {
                const { x, y } = path.getPointAtLength(along);
                spots.push([x * scale, y * scale]);
            }
        }
        return spots;
    }

    // Where the picked service runs on the drawing, and the page's own lines, read from the drawing itself.
    const lines = $derived.by(() => {
        const svg = box?.querySelector('svg');
        if (!svg || !picked) return undefined;
        const { width, height } = svg.viewBox.baseVal;
        const scale = 1000 / width;
        const way = svg.querySelector<SVGPathElement>(`a[data-id="${CSS.escape(picked.id)}"] path`);
        return {
            own: way ? spotsOn([way], scale) : [],
            others: map.strong ? spotsOn(svg.querySelectorAll<SVGPathElement>('path.line.strong'), scale) : [],
            size: [1000, height * scale] as [number, number],
        };
    });
    const corner = $derived(lines ? cornerClearOf(lines.own, lines.others, lines.size, share, part) : undefined);

    // The picked service's band and line, which the drawing holds empty.
    $effect(() => {
        const svg = box?.querySelector('svg');
        if (!svg) return;
        const link = picked ? svg.querySelector<SVGAElement>(`a[data-id="${CSS.escape(picked.id)}"]`) : null;
        const d = link?.querySelector('path')?.getAttribute('d') ?? '';
        svg.querySelector('[data-pick="glow"]')?.setAttribute('d', d);
        const line = svg.querySelector('[data-pick="line"]');
        // A fresh element, so that the line is drawn in again from its first end.
        const fresh = line?.cloneNode(false);
        if (!line || !(fresh instanceof SVGPathElement)) return;
        fresh.classList.remove('tram', 'key', 'sp');
        const kind = link?.dataset['kind'];
        if (kind !== undefined) fresh.classList.add(kind);
        fresh.setAttribute('d', d);
        line.replaceWith(fresh);
    });

    // The drawing's links are not Svelte's to listen on, so the map listens for them all. Enter on a link is a click.
    $effect(() => {
        if (box) return on(box, 'click', pick);
        return undefined;
    });

    function pick(event: MouseEvent): void {
        // A click that asks for a new tab or window is left to the browser.
        if (event.metaKey || event.ctrlKey || event.shiftKey) return;
        const link = event.target instanceof Element ? event.target.closest<SVGAElement>('a[data-id]') : null;
        if (!link) return;
        const id = link.dataset['id'];
        const card = map.cards.find((candidate) => candidate.id === id);
        if (!card) return;
        event.preventDefault();
        // A second click on a service puts its card away.
        picked = picked?.id === card.id ? undefined : card;
        high = 0;
        const { clientWidth, clientHeight } = document.documentElement;
        if (box) seen = partOnScreen(box.getBoundingClientRect(), [clientWidth, clientHeight]);
    }
</script>

<div class="room">
    <div class="over">
        <div class="map" bind:this={box} bind:clientWidth={wide} bind:clientHeight={tall}>
            <!-- eslint-disable-next-line svelte/no-at-html-tags -- the site's own drawing, made by NetworkMap.svelte at build time -->
            <div>{@html markup}</div>
            {#if picked && corner}
                <ServiceCard
                    bind:tall={high}
                    card={picked}
                    {corner}
                    {part}
                    onclose={() => {
                        picked = undefined;
                    }}
                />
            {/if}
        </div>
        <MapKey entries={map.entries} />
    </div>
</div>

<style>
    .room {
        container-type: inline-size;
    }

    .over {
        width: fit-content;
        margin-inline: auto;
    }

    .map {
        position: relative;
    }
</style>
