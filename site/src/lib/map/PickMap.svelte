<!--
@component
The network map with every line that has a page made a link: the pointer highlights a line, and a click lays a card
of its facts on the map, which leads to the line's page. With scripts off a click on a line leads straight there.
-->
<script lang="ts">
    import { clearCorner, kindsIn } from './drawing.ts';
    import MapKey from './MapKey.svelte';
    import LineCard from './LineCard.svelte';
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
        /** What the faint lines are in the key, the trams and then the trains, where a plain “Trams” and “Trains” would not do. */
        rest?: [string, string];
    }

    let { map, lit, strong = false, alt, marks = [], subject, rest }: Props = $props();
    const { network, water, frame, base, labels, cards } = $derived(map);

    const kinds = $derived(kindsIn(network, lit));
    const links = $derived(cards.map(({ id, href, heading }) => ({ id, href, label: heading })));
    // The line the reader clicked, whose card is on the map.
    let picked = $state<Card | undefined>();
    // The map's size on the page, in px, once the browser has laid it out.
    let wide = $state(0);
    let tall = $state(0);
    // The card's own height, which is 220 px until the browser has laid it out.
    let high = $state(0);
    // The card lies in the corner its line keeps farthest from. It is 30% of the map wide and no less than 240 px,
    // with a margin: so on a small map it takes more of it.
    const share = $derived<[number, number]>(
        wide > 0 && tall > 0
            ? [
                  Math.min(0.6, (Math.max(0.3 * wide, 240) + 24) / wide),
                  Math.min(0.6, ((high > 0 ? high : 220) + 24) / tall),
              ]
            : [0.36, 0.36],
    );
    // On a page with one subject the card keeps off that too. Where it would lie on a line in every corner, it goes
    // under the map.
    const corner = $derived(
        picked ? clearCorner(network, picked.id, frame, share, strong ? lit : undefined, true) : undefined,
    );
    const onclose = (): void => {
        picked = undefined;
    };
</script>

<!-- The outer box is what the card asks the width of. -->
<div class="room">
    <div class="over">
        <div class="map" bind:clientWidth={wide} bind:clientHeight={tall}>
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
                    // A second click on a line puts its card away.
                    picked = picked?.id === link.id ? undefined : cards.find((card) => card.id === link.id);
                    high = 0;
                }}
            />
            {#if picked && corner}
                <LineCard bind:tall={high} card={picked} {corner} {onclose} />
            {/if}
        </div>
        {#if picked && !corner}
            <LineCard card={picked} {onclose} />
        {/if}
        <MapKey {kinds} {subject} faint={lit !== undefined} {rest} />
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
