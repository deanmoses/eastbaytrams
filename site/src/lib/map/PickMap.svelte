<!--
@component
The network map with every service that has a page made a link: the pointer highlights a service, and a click lays a card
of its facts on the map, which leads to the service's page. With scripts off a click on a service leads straight there.
-->
<script lang="ts">
    import { cardShare, clearCorner, partOnScreen, roomFor, WHOLE } from './drawing.ts';
    import { entries, kindsInView } from './key.ts';
    import MapKey from './MapKey.svelte';
    import ServiceCard from './ServiceCard.svelte';
    import NetworkMap from './NetworkMap.svelte';
    import type { Card, MapData, MapLink, Point, Selection } from './types.ts';

    interface Props {
        map: MapData;
        lit?: Selection | undefined;
        /** The lit lines are the page's subject, drawn heavier. */
        strong?: boolean;
        alt: string;
        /** Places to ring, for a page that points something out. */
        marks?: Point[];
        /** What the lit lines are in the key, where they are of one kind, such as "Route 6". */
        subject?: string;
        /** The place the lit lines are in, where the page is about one: the key calls the faint lines those outside it. */
        outside?: string;
    }

    let { map, lit, strong = false, alt, marks = [], subject, outside }: Props = $props();
    const { network, water, frame, base, labels, cards } = $derived(map);

    const key = $derived(entries(kindsInView(network, frame, lit), { subject, outside }));
    const links = $derived(cards.map(({ id, href, heading }) => ({ id, href, label: heading })));
    // The service the reader clicked, whose card is on the map.
    let picked = $state<Card | undefined>();
    // The map's size on the page, in px, once the browser has laid it out.
    let wide = $state(0);
    let tall = $state(0);
    // The card's own height, which is 220 px until the browser has laid it out.
    let high = $state(0);
    // The card lies in the corner its service keeps farthest from.
    const share = $derived(cardShare(wide, tall, high));
    let box = $state<HTMLElement>();
    // The part of the map that was on screen at the click: the card lies in a corner of that.
    let seen = $state(WHOLE);
    const part = $derived(roomFor(seen, wide, tall, high));
    // On a page with one subject the card keeps off that too, where it can.
    const corner = $derived(
        picked ? clearCorner(network, picked.id, frame, share, strong ? lit : undefined, part) : undefined,
    );
    const onclose = (): void => {
        picked = undefined;
    };
</script>

<!-- The outer box is what the card asks the width of. -->
<div class="room">
    <div class="over">
        <div class="map" bind:this={box} bind:clientWidth={wide} bind:clientHeight={tall}>
            <NetworkMap
                {network}
                {water}
                {frame}
                {lit}
                {strong}
                {labels}
                {base}
                {alt}
                {links}
                {marks}
                picked={picked?.id}
                onpick={(link: MapLink) => {
                    // A second click on a service puts its card away.
                    picked = picked?.id === link.id ? undefined : cards.find((card) => card.id === link.id);
                    high = 0;
                    const { clientWidth, clientHeight } = document.documentElement;
                    if (box) seen = partOnScreen(box.getBoundingClientRect(), [clientWidth, clientHeight]);
                }}
            />
            {#if picked && corner}
                <ServiceCard bind:tall={high} card={picked} {corner} {part} {onclose} />
            {/if}
        </div>
        <MapKey entries={key} />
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
