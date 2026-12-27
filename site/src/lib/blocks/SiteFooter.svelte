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
        margin-top: 2rem;
        padding: 1rem 1.25rem 3rem;
        text-align: center;
        font-size: 1rem;
    }

    p {
        max-width: var(--measure);
        margin: 0 auto 0.5em;
    }
</style>
