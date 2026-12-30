<!--
@component
The card of facts about one service, or one place the map dots, laid over the map in a corner of the part of it
that is on screen. The whole card is a link to its page. Where the card is not all on screen, the page scrolls just far enough to show it.

It goes inside a box that holds the map and is `position: relative`, within a container whose width the card asks:
on one too narrow to hold it, the card goes under the map.
-->
<script lang="ts">
    import { WHOLE, type Corner, type Part } from './drawing.ts';
    import type { Card } from './types.ts';

    interface Props {
        card: Card;
        /** The corner it lies in. */
        corner: Corner;
        /** The part of the map whose corner that is, where it is not the whole map. */
        part?: Part;
        /** The card's height on the page, in px, for the map to find it a corner by. */
        tall?: number;
        /** Given, the card has a button that puts it away. */
        onclose?: (() => void) | undefined;
        /** The card lies on the map however narrow that is: for a map that fills the window. */
        over?: boolean;
    }

    let { card, corner, part = WHOLE, onclose, over = false, tall = $bindable(0) }: Props = $props();

    let box = $state<HTMLElement>();
    let shown: string | undefined;
    $effect(() => {
        if (!box) return;
        // The part's edges, for the styles to lay the card in from. Set from here, since the lint allows no style
        // attribute.
        for (const edge of ['top', 'right', 'bottom', 'left'] as const) {
            box.style.setProperty(`--${edge}`, `${part[edge] * 100}%`);
        }
        // Each new card is then scrolled to once, where it is not all on screen, as one under a narrow map can be.
        if (card.id === shown) return;
        shown = card.id;
        box.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
</script>

<div
    class={['card', { closes: onclose !== undefined, over }]}
    data-corner={corner}
    aria-live="polite"
    bind:this={box}
    bind:offsetHeight={tall}
>
    <h3><a href={card.href}>{card.heading}</a></h3>
    {#if card.under !== undefined}
        <p class="under">{card.under}</p>
    {/if}
    <p class="text">{card.text}</p>
    <!-- The heading's link covers the whole card, so a click anywhere on it leads to the page. -->
    <p class="more">{card.more ?? 'The story of this line'}</p>
    {#if onclose}
        <button type="button" aria-label="Close" onclick={onclose}>
            <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" /></svg>
        </button>
    {/if}
</div>

<style>
    .card {
        position: absolute;
        box-sizing: border-box;
        width: max(30%, 15rem);
        padding: var(--space-xs) var(--space-s);
        font-size: var(--size-small);
        line-height: var(--leading-display);
        background: var(--paper);
        border: 2px solid var(--green);
        border-radius: 4px;
        scroll-margin: var(--space-s);
    }

    /* The margin is MARGIN of drawing.ts. */
    .card[data-corner^='top'] {
        top: calc(var(--top, 0%) + 3.5%);
    }

    .card[data-corner^='bottom'] {
        bottom: calc(var(--bottom, 0%) + 3.5%);
    }

    .card[data-corner$='left'] {
        left: calc(var(--left, 0%) + 3.5%);
    }

    .card[data-corner$='right'] {
        right: calc(var(--right, 0%) + 3.5%);
    }

    .card h3 a::after {
        position: absolute;
        inset: 0;
        content: '';
    }

    /* The line under the heading reads as part of it, in the labels' lettering. */
    .under {
        margin: 0 0 var(--space-xs);
        font-family: var(--display);
        color: var(--green);
    }

    .text {
        margin: 0 0 var(--space-xs);
    }

    .more {
        margin: 0;
        color: var(--brick);
        text-decoration: underline;
    }

    h3 {
        margin: 0 0 var(--space-xs);
        font-size: var(--size-body);
        line-height: var(--leading-heading);
    }

    h3:has(+ .under) {
        margin-bottom: 0;
    }

    /* The button lies over the link that covers the card, in the corner the heading keeps clear of. */
    .closes h3 {
        padding-right: var(--space-l);
    }

    button {
        position: absolute;
        top: var(--space-2xs);
        right: var(--space-2xs);
        z-index: 1;
        display: grid;
        place-items: center;
        width: 1.75rem;
        height: 1.75rem;
        padding: 0;
        color: var(--green);
        cursor: pointer;
        background: none;
        border: 0;
        border-radius: 4px;
    }

    button svg {
        width: 0.75rem;
        height: 0.75rem;
    }

    button path {
        fill: none;
        stroke: currentcolor;
        stroke-width: 2;
        stroke-linecap: round;
    }

    @media (hover: hover) {
        .card:hover {
            border-color: var(--brick);
        }

        button:hover {
            color: var(--brick);
        }
    }

    /* On a map too narrow to hold it, the card goes under the map. */
    @container (width <= 30rem) {
        .card[data-corner]:not(.over) {
            position: relative;
            inset: auto;
            width: auto;
            margin-top: var(--space-s);
        }
    }
</style>
