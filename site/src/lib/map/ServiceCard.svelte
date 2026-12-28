<!--
@component
The card of facts about one service, laid over the map in a corner. The whole card is a link to the service's page.

It goes inside a box that holds the map and is `position: relative`, within a container whose width the card asks:
on one too narrow to hold it, the card goes under the map.
-->
<script lang="ts">
    import type { Corner } from './drawing.ts';
    import type { Card } from './types.ts';

    interface Props {
        card: Card;
        /** The corner of the map it lies in. */
        corner: Corner;
        /** Whether a screen reader reads a new card out. */
        live?: 'off' | 'polite';
        /** Given, the card has a button that puts it away. */
        /** The card's height on the page, in px, for the map to find it a corner by. */
        tall?: number;
        onclose?: (() => void) | undefined;
    }

    let { card, corner, live = 'polite', onclose, tall = $bindable(0) }: Props = $props();
</script>

<div class={['card', { closes: onclose !== undefined }]} data-corner={corner} aria-live={live} bind:offsetHeight={tall}>
    <h3><a href={card.href}>{card.heading}</a></h3>
    {#if card.years !== undefined}
        <p class="years">{card.years}</p>
    {/if}
    <p class="ran">{card.ran}</p>
    <dl>
        {#each card.facts as fact (fact.label)}
            <div>
                <dt>{fact.label}</dt>
                <dd>{fact.text}</dd>
            </div>
        {/each}
    </dl>
    <!-- The heading's link covers the whole card, so a click anywhere on it leads to the page. -->
    <p class="more">The story of this line</p>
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
    }

    .card[data-corner^='top'] {
        top: 3.5%;
    }

    .card[data-corner^='bottom'] {
        bottom: 3.5%;
    }

    .card[data-corner$='left'] {
        left: 3.5%;
    }

    .card[data-corner$='right'] {
        right: 3.5%;
    }

    .card h3 a::after {
        position: absolute;
        inset: 0;
        content: '';
    }

    /* The years read as part of the heading, in the labels' lettering. */
    .years {
        margin: 0 0 var(--space-xs);
        font-family: var(--display);
        color: var(--green);
    }

    .ran {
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

    h3:has(+ .years) {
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
        .card[data-corner] {
            position: relative;
            inset: auto;
            width: auto;
            margin-top: var(--space-s);
        }
    }

    /* Each fact runs on as a line of text, its label first, so a long one wraps as a sentence does. */
    dl {
        margin: 0 0 var(--space-xs);
    }

    dl div {
        margin-bottom: var(--space-2xs);
    }

    dt {
        display: inline;
        margin-right: var(--space-2xs);
        font-family: var(--display);
        color: var(--green);
    }

    dd {
        display: inline;
        margin: 0;
    }
</style>
