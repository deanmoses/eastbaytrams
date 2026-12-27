<!--
@component
The network map with every line that has a page made a link: the pointer highlights a line, and a click lays a card
of its facts on the map, which leads to the line's page. With scripts off a click on a line leads straight there.
-->
<script lang="ts">
    import { clearCorner } from './drawing.ts';
    import LineCard from './LineCard.svelte';
    import NetworkMap from './NetworkMap.svelte';
    import type { Base, Card, Frame, Label, MapLink, Network, Selection, Water } from './types.ts';

    interface Props {
        network: Network;
        water: Water[];
        frame: Frame;
        lit?: Selection | undefined;
        /** The lit lines are the page's subject, drawn heavier. */
        strong?: boolean;
        labels?: Label[];
        /** Today's streets and landmarks, to draw under the lines. */
        base?: Base | undefined;
        alt: string;
        /** A card for every line the map makes a link of. */
        cards: Card[];
    }

    let { network, water, frame, lit, strong = false, labels = [], base, alt, cards }: Props = $props();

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
    // On a page with one subject the card keeps off that too.
    const corner = $derived(
        picked ? clearCorner(network, picked.id, frame, share, strong ? lit : undefined) : undefined,
    );
</script>

<!-- The outer box is what the card asks the width of. -->
<div class="room">
    <div class="over" bind:clientWidth={wide} bind:clientHeight={tall}>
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
            picked={picked?.id}
            onpick={(link: MapLink) => {
                // A second click on a line puts its card away.
                picked = picked?.id === link.id ? undefined : cards.find((card) => card.id === link.id);
            }}
        />
        {#if picked && corner}
            <LineCard
                bind:tall={high}
                card={picked}
                {corner}
                onclose={() => {
                    picked = undefined;
                }}
            />
        {/if}
    </div>
</div>

<style>
    .room {
        container-type: inline-size;
    }

    .over {
        position: relative;
        width: fit-content;
        margin-inline: auto;
    }
</style>
