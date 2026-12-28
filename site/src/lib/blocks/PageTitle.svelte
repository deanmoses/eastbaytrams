<!--
@component
The head of a plain page: a small link to where the page belongs, marked up as its breadcrumb trail, its title, the row of squares, and whatever the
page puts under them, such as a line of introduction or a list of facts.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';
    import Squares from './Squares.svelte';

    interface Props {
        /** The page's title, as its one `h1`. */
        title: string;
        /** The link above the title: an address made with `resolve()`, and its words. */
        above: { href: string; text: string };
        /** A line under the title, such as the years a line ran. */
        under?: string | undefined;
        /** What goes under the squares. */
        children?: Snippet;
    }

    let { title, above, under, children }: Props = $props();
</script>

<header>
    <nav class="above" aria-label="Breadcrumb"><a href={above.href}>{above.text}</a></nav>
    <h1>{title}</h1>
    {#if under !== undefined}<p class="under">{under}</p>{/if}
    <Squares />
    {@render children?.()}
</header>

<style>
    header {
        --squares-margin: var(--space-m);

        margin-top: var(--space-l);
        text-align: center;
    }

    .above {
        margin-bottom: var(--space-s);
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-small);
        letter-spacing: var(--tracking-lettering);
        text-transform: uppercase;
        color: var(--brick);
    }

    .under {
        margin-block: var(--space-xs) 0;
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-lead);
        letter-spacing: var(--tracking-display);
        color: var(--green);
    }
</style>
