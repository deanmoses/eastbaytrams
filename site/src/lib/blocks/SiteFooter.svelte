<!--
@component
The foot of a page: a link to each section, once the site is launched, what the campaign is, and that its work is
free to use.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import { launched } from '#lib/launch.ts';
    import { SECTIONS } from '#lib/sections.ts';
    import Squares from './Squares.svelte';
</script>

<footer>
    <Squares />
    {#if launched}
        <nav aria-label="Sections, again">
            <ul role="list">
                {#each SECTIONS as section (section.route)}
                    <li><a href={resolve(section.route)}>{section.name}</a></li>
                {/each}
            </ul>
        </nav>
    {/if}
    <p>East Bay Trams is a public campaign to bring trams back to San Francisco&rsquo;s East Bay.</p>
    <p>The drawings, colors and writing on this site are in the public domain. Use them for anything.</p>
</footer>

<style>
    footer {
        margin-top: var(--space-xl);
        padding: var(--space-m) var(--gutter) var(--space-2xl);
        text-align: center;
        font-size: var(--size-small);
        break-inside: avoid;
    }

    /* On paper nothing follows the footer, so it needs no space under it, and less above it keeps it off a sheet
	   of its own. */
    @media print {
        footer {
            margin-top: 0;
            padding-bottom: 0;
        }
    }

    ul {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2xs) var(--space-l);
        justify-content: center;
        max-width: var(--measure-wide);
        margin: 0 auto var(--space-m);
        padding: 0;
        list-style: none;
        font-family: var(--display);
        font-weight: 700;
        letter-spacing: var(--tracking-display);
    }

    @media print {
        nav {
            display: none;
        }
    }

    p {
        max-width: var(--measure);
        margin: 0 auto var(--space-xs);
    }
</style>
