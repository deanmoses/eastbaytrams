<!--
@component
A page's title on a plate, inside the double-bordered frame. It goes first inside the page's `<main>`, so that the
title is part of what the page is about, and runs the whole width of the page.
-->
<script lang="ts">
    import Frame from './Frame.svelte';
    import TitleLettering from './TitleLettering.svelte';

    interface Props {
        /** The small line above the title. */
        kicker: string;
        /** The page's one <h1>. */
        title: string;
        /** The line under the squares. */
        motto: string;
    }

    let { kicker, title, motto }: Props = $props();
</script>

<header>
    <Frame>
        <div class="plate">
            <TitleLettering {kicker} {title} {motto} />
        </div>
    </Frame>
</header>

<style>
    header {
        /* The masthead is a child of main, which holds its children to a column of text inside a gutter. It runs the whole
           width of the page instead, from the top, and leaves main's space under itself. A box of its own keeps
           the frame's margins inside it. */
        display: flow-root;
        max-width: none;
        margin: calc(-1 * var(--space-m)) calc(-1 * var(--gutter)) 0;
        padding-bottom: var(--space-m);
    }

    .plate {
        padding: clamp(2.25rem, 7vw, 5rem) var(--gutter) clamp(2rem, 6vw, 4rem);
        text-align: center;
    }
</style>
