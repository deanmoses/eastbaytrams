<!--
@component
The foot of a page: whose site it is, where to write, and the way to the terms and the privacy note.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import { launched } from '#lib/launch.ts';
    import { MAIL, SITE_NAME } from '#lib/site.ts';
    import Squares from './Squares.svelte';
</script>

<footer>
    <Squares />
    <p class="name">{SITE_NAME}</p>
    <p>The campaign to bring trams back to the&nbsp;East&nbsp;Bay.</p>
    <!-- Before the launch neither page is published, so the address and the terms are here. -->
    {#if launched}
        <p>
            <a href={resolve('/about')}>About</a>
            <span aria-hidden="true">&middot;</span>
            <a href={resolve('/contact')}>Contact</a>
            <span aria-hidden="true">&middot;</span>
            <a href={resolve('/reuse')}>Reuse &amp; privacy</a>
        </p>
    {:else}
        <p>Write to us: <a href="mailto:{MAIL.hello}">{MAIL.hello}</a></p>
        <p>The campaign&rsquo;s drawings and writing are in the public domain: use them for anything.</p>
    {/if}
</footer>

<style>
    footer {
        margin-top: var(--space-xl);
        padding: var(--space-m) var(--gutter) var(--space-2xl);
        font-size: var(--size-small);
        break-inside: avoid;
    }

    p {
        max-width: var(--measure);
        margin: 0 auto var(--space-s);
        text-align: center;
        text-wrap: balance;
    }

    .name {
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-lead);
        line-height: var(--leading-display);
        letter-spacing: var(--tracking-display);
        color: var(--green);
    }

    /* On paper nothing follows the footer, so it needs no space under it, and less above it keeps it off a sheet of
       its own. */
    @media print {
        footer {
            margin-top: 0;
            padding-bottom: 0;
        }
    }
</style>
