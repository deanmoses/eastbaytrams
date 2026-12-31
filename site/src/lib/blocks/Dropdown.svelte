<!--
@component
A dropdown in the page's own look. The browser's arrow is thin and hard against the border, so this one is the page's:
a solid triangle in the ink, set in from the edge. It fills the width it is given. One that cannot be used yet stays
in its place and looks set aside.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';
    import type { HTMLSelectAttributes } from 'svelte/elements';

    interface Props extends HTMLSelectAttributes {
        /**
         * What is chosen: the `value` of one of the options. Left out, the browser keeps it, with what a visitor chose
         * before the page's script ran.
         */
        value?: string;
        /** The `<option>` elements. */
        children: Snippet;
    }

    let { value = $bindable(), children, ...rest }: Props = $props();
</script>

<span>
    <select {...rest} bind:value>
        {@render children()}
    </select>
</span>

<style>
    span {
        position: relative;
        display: block;
    }

    span::after {
        content: '';
        position: absolute;
        top: 50%;
        right: var(--space-s);
        width: 0.7em;
        height: 0.45em;
        background: var(--green);
        translate: 0 -50%;
        clip-path: polygon(0 0, 100% 0, 50% 100%);
        pointer-events: none;
        print-color-adjust: exact;
    }

    select {
        width: 100%;
        padding: var(--space-xs);
        padding-right: calc(var(--space-s) * 2 + 0.7em);
        border: 1px solid var(--green);
        border-radius: 0;
        background: var(--paper);
        appearance: none;
    }

    select:disabled {
        border-style: dashed;
        opacity: 0.65;
        font-style: italic;
        cursor: not-allowed;
    }

    span:has(select:disabled)::after {
        opacity: 0.45;
    }
</style>
