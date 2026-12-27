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
    }

    p {
        max-width: var(--measure);
        margin: 0 auto var(--space-xs);
    }
</style>
