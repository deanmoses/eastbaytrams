<!--
@component
The head of a plain page: a small trail of links to where the page belongs, its title, the row of squares, and whatever
the page puts under them, such as a line of introduction or a list of facts.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';
    import Squares from './Squares.svelte';

    interface Props {
        /** The page's title, as its one `h1`. */
        title: string;
        /** The links above the title, the widest first: each an address made with `resolve()`, and its words. A front
            door has none, nor has the page the footer links to. */
        above?: { href: string; text: string }[];
        /** A line under the title, such as the years a line ran. */
        under?: string | undefined;
        /** What goes under the squares. */
        children?: Snippet;
    }

    let { title, above = [], under, children }: Props = $props();
</script>

<header>
    {#if above.length > 0}
        <nav class="above" aria-label="Breadcrumb">
            <ol role="list">
                {#each above as { href, text } (href)}
                    <li><a {href}>{text}</a></li>
                {/each}
            </ol>
        </nav>
    {/if}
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
        margin-bottom: var(--space-xs);
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-credit);
        letter-spacing: var(--tracking-lettering);
        line-height: var(--leading-display);
        text-transform: uppercase;
    }

    /* A trail too long for a phone breaks between its links and not inside one. */
    ol {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        margin: 0;
        padding: 0;
        list-style: none;
    }

    li:not(:last-child)::after {
        content: '\203A' / '';
        margin-inline: 0.5em;
        color: var(--green);
    }

    /* Quieter than the title it stands over: small, and underlined only under the pointer. The padding gives a
       thumb more to hit. */
    .above a {
        display: inline-block;
        padding-block: var(--space-2xs);
        text-decoration: none;
    }

    @media (hover: hover) {
        .above a:hover {
            text-decoration: underline;
            text-underline-offset: 0.35em;
        }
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
