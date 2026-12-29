<!--
@component
The head of every page: the site's name, which links home, and a link to each section. It is plain links in a row
that wraps onto a second line on a phone, so it needs no script and no menu to open. The section the page is in is
marked as the current one.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import { page } from '$app/state';
    import { SITE_NAME } from '#lib/site.ts';
    import { SECTIONS, sectionOf } from '#lib/sections.ts';

    const current = $derived(sectionOf(page.route.id));
</script>

<header>
    <a class="name" href={resolve('/')}>{SITE_NAME}</a>
    <nav aria-label="Sections">
        <ul role="list">
            {#each SECTIONS.filter((section) => section.short !== undefined) as section (section.route)}
                <li>
                    <a href={resolve(section.route)} aria-current={current === section.route ? 'page' : undefined}>
                        {section.short}
                    </a>
                </li>
            {/each}
        </ul>
    </nav>
</header>

<style>
    header {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2xs) var(--space-l);
        align-items: baseline;
        justify-content: space-between;
        max-width: var(--measure-wide);
        margin-inline: auto;
        padding: var(--space-s) var(--gutter);
        border-bottom: 2px solid var(--green);
        font-family: var(--display);
        font-weight: 700;
    }

    a {
        text-decoration: none;
    }

    .name {
        font-size: var(--size-lead);
        letter-spacing: var(--tracking-display);
        color: var(--green);
    }

    ul {
        display: flex;
        flex-wrap: wrap;
        gap: 0 var(--space-l);
        margin: 0;
        padding: 0;
        list-style: none;
        font-size: var(--size-small);
        letter-spacing: var(--tracking-lettering);
        text-transform: uppercase;
    }

    /* Tall enough for a thumb: the links sit in a row with little between them. */
    li a {
        display: block;
        padding-block: var(--space-xs);
    }

    [aria-current] {
        color: var(--green);
        text-decoration: underline;
        text-decoration-thickness: 2px;
        text-underline-offset: 0.35em;
    }

    @media (hover: hover) {
        a:hover {
            text-decoration: underline;
            text-underline-offset: 0.35em;
        }
    }

    /* Paper has no links to follow. */
    @media print {
        header {
            display: none;
        }
    }
</style>
