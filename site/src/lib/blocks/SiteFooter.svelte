<!--
@component
The foot of a page: what the campaign is, and that its work is free to use.
-->
<script lang="ts">
    import Squares from './Squares.svelte';
</script>

<footer>
    <Squares />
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

    p {
        max-width: var(--measure);
        margin: 0 auto var(--space-xs);
    }
</style>
