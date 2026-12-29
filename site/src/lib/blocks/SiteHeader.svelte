<!--
@component
The head of every page: the campaign's badge, which links to the front page, and a button that opens the list of what is
on the site. On the front page, whose poster gives the name, it is the button alone, in the poster's corner. The list is the browser's own popover, so it opens, and
closes on Escape or a click elsewhere, with no script.
-->
<script lang="ts">
    import { afterNavigate } from '$app/navigation';
    import { resolve } from '$app/paths';
    import { page } from '$app/state';
    import { SECTIONS } from '#lib/sections.ts';
    import { SITE_NAME } from '#lib/site.ts';
    import TramFront from './TramFront.svelte';

    interface Props {
        /** Leaves out the badge and lays the button over the poster under it. */
        onPoster?: boolean;
    }

    let { onPoster = false }: Props = $props();

    /** The two halves of the site, each with its front door first. A half's name is a label, not a link. */
    const HALVES = [
        {
            id: 'menu-campaign',
            name: 'Bring trams back to the East Bay',
            pages: [
                { route: '/', name: 'Why trams' },
                { route: '/tram', name: 'A new kind of tram' },
            ],
        },
        // The no-break spaces leave one place to break on a phone: "The East Bay", "Historic Rail Network".
        { id: 'menu-history', name: 'The East\u{A0}Bay Historic\u{A0}Rail\u{A0}Network', pages: SECTIONS },
    ] as const;

    let menu: HTMLElement | undefined = $state();

    // The header stays in place from page to page, so a menu a visitor chose from would stay open over the next one.
    afterNavigate(() => {
        menu?.hidePopover();
    });
</script>

<header class={{ 'on-poster': onPoster }}>
    {#if !onPoster}
        <a class="badge" href={resolve('/')}>
            <TramFront />
            {SITE_NAME}
        </a>
    {/if}
    <button type="button" popovertarget="site-menu" aria-label="Menu"><span></span></button>
    <nav bind:this={menu} id="site-menu" popover aria-label="Site">
        {#each HALVES as half (half.id)}
            <p id={half.id}>{half.name}</p>
            <ul role="list" aria-labelledby={half.id}>
                {#each half.pages as { route, name } (route)}
                    <li>
                        <a href={resolve(route)} aria-current={page.route.id === route ? 'page' : undefined}>{name}</a>
                    </li>
                {/each}
            </ul>
        {/each}
    </nav>
</header>

<style>
    header {
        /* Where the open list goes: its distance from the top of the page and from the window's right side. */
        --menu-top: calc(var(--space-s) + 3.25rem);
        --menu-side: max(var(--gutter), (100vw - var(--measure-wide)) / 2 + var(--gutter));

        position: relative;
        display: flex;
        align-items: center;
        justify-content: space-between;
        max-width: var(--measure-wide);
        margin-inline: auto;
        padding: var(--space-s) var(--gutter) 0;
        font-family: var(--display);
        font-weight: 700;
        letter-spacing: var(--tracking-display);
    }

    a {
        text-decoration: none;
    }

    .badge {
        display: flex;
        gap: var(--space-xs);
        align-items: center;
        font-size: var(--size-lead);
        line-height: var(--leading-heading);
        color: var(--green);
    }

    /* Big enough for a thumb. The bars sit at its right side, so they end where the page's text does. */
    button {
        display: grid;
        place-items: center end;
        width: 2.75rem;
        height: 2.75rem;
        padding: 0;
        border: 0;
        background: none;
        color: var(--green);
        cursor: pointer;
    }

    /* Over the poster: no height of its own, so the poster stays at the top of the page, and the button in the corner of
       the thin green line. The corner is Frame.svelte's own sizes: its margin, its gold band, and 8px to the line's inner
       edge. The header is as wide as the frame and its widest margins. */
    .on-poster {
        --corner: calc(clamp(0.75rem, 3vw, 2rem) + clamp(8px, 1.6vw, 16px) + 8px);
        --wide: calc(var(--measure-wide) + 4rem);
        --menu-top: calc(var(--corner) + 2.75rem);
        --menu-side: calc(max(0px, (100vw - var(--wide)) / 2) + var(--corner) + var(--space-s));

        z-index: 1;
        max-width: var(--wide);
        height: 0;
        padding: 0;
    }

    .on-poster button {
        position: absolute;
        top: var(--corner);
        right: calc(var(--corner) + var(--space-s));
    }

    /* Three bars. */
    span {
        width: 1.75rem;
        height: 1.25rem;
        border-block: 3px solid;
        background: linear-gradient(currentcolor, currentcolor) center / 100% 3px no-repeat;
    }

    /* A popover is laid out against the window, not the header, so its place is worked out to meet the button's. */
    nav {
        inset: var(--menu-top) var(--menu-side) auto auto;
        position: absolute;
        max-width: calc(100vw - 2 * var(--menu-side));
        margin: 0;
        padding: var(--space-xs) var(--space-m);
        border: 2px solid var(--green);
        background: var(--paper);
    }

    p {
        margin: var(--space-xs) 0 var(--space-2xs);
        line-height: var(--leading-display);
        text-wrap: balance;
        color: var(--green);
    }

    ul + p {
        padding-top: var(--space-s);
        border-top: 1px solid var(--khaki);
    }

    /* The pages are in the text face and set in, so the two labels stand out from the links. */
    ul {
        margin: 0;
        padding: 0 0 var(--space-xs) var(--space-m);
        list-style: none;
        font-family: var(--text);
        font-weight: 400;
        letter-spacing: normal;
    }

    li a {
        display: block;
        padding-block: var(--space-xs);
    }

    [aria-current] {
        text-decoration: underline;
        text-decoration-thickness: 2px;
        text-underline-offset: 0.35em;
    }

    @media (hover: hover) {
        li a:hover {
            text-decoration: underline;
            text-underline-offset: 0.35em;
        }
    }

    /* Paper has no links to follow. */
    @media print {
        button {
            display: none;
        }
    }
</style>
