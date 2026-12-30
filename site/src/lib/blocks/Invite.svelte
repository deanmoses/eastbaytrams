<!--
@component
A band across the top of a history page that sends its reader to the front door: one line, all of it a link. A reader
who arrives from a search has no other sign that the history belongs to a campaign.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
</script>

<aside aria-label="Bring trams back to the East Bay">
    <a href={resolve('/')}>
        The East&nbsp;Bay is tram&nbsp;territory. <span>It&rsquo;s time to bring trams&nbsp;back&nbsp;&rarr;</span>
    </a>
</aside>

<style>
    aside {
        background: var(--green);
        text-align: center;

        /* The band is a background to a printer, which would leave it out. */
        print-color-adjust: exact;
    }

    a {
        display: block;
        padding: var(--space-xs) var(--gutter);
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-small);
        line-height: var(--leading-display);
        letter-spacing: var(--tracking-display);
        text-decoration: none;
        color: var(--paper);
    }

    span {
        color: var(--gold);
        white-space: nowrap;
    }

    @media (hover: hover) {
        a:hover span {
            text-decoration: underline;
        }
    }
</style>
