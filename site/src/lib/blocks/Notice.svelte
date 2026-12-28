<!--
@component
A tablet at the head of a page that says the page is not like the others of its kind, and why: a short label in the
title's lettering between two brick squares, and a sentence or two under it. It goes under the page's opening words, above its map.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        /** What kind of page this is, in a few words: `Known only from its track`. */
        label: string;
        /** What that means for a reader, in a sentence or two. */
        children: Snippet;
    }

    let { label, children }: Props = $props();
</script>

<aside aria-label="About this page">
    <p class="label">
        <span class="square" aria-hidden="true"></span>{label}<span class="square" aria-hidden="true"></span>
    </p>
    <p class="words">{@render children()}</p>
</aside>

<style>
    aside {
        /* The tablet stands a little off the page, on a khaki shadow with square corners, as a block print does. */
        --lift: 5px;

        margin-block: var(--space-l);
        padding: var(--space-s) var(--space-l) var(--space-m);
        border: 2px solid var(--green);
        box-shadow: var(--lift) var(--lift) 0 var(--khaki);
        text-align: center;

        /* The shadow is a background to a printer, which would leave it out. */
        print-color-adjust: exact;
        break-inside: avoid;
    }

    .label {
        display: flex;
        gap: var(--space-s);
        align-items: center;
        justify-content: center;
        margin: 0;
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-small);
        line-height: var(--leading-display);
        letter-spacing: var(--tracking-lettering);
        text-transform: uppercase;
        color: var(--brick);
    }

    .square {
        flex: none;
        width: 0.6em;
        height: 0.6em;
        background: var(--brick);
        print-color-adjust: exact;
    }

    .words {
        margin: var(--space-2xs) 0 0;
        font-size: var(--size-small);
        color: var(--ink);
    }
</style>
