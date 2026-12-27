<!--
@component
A page's title on a plate with the double border: a wide gold band outside a thin green line.
-->
<script lang="ts">
    import TitleLettering from './TitleLettering.svelte';

    interface Props {
        /** The small line above the title. */
        kicker: string;
        /** The page's one <h1>. */
        title: string;
        /** The line under the squares. */
        motto: string;
    }

    let { kicker, title, motto }: Props = $props();
</script>

<header class="masthead">
    <div class="plate">
        <TitleLettering {kicker} {title} {motto} />
    </div>
</header>

<style>
    .masthead {
        padding: clamp(0.75rem, 3vw, 2rem);
    }

    .plate {
        border: clamp(8px, 1.6vw, 16px) solid var(--gold);
        border-radius: 10px;
        outline: 2px solid var(--green);
        outline-offset: calc(-1 * clamp(8px, 1.6vw, 16px) - 8px);
        padding: clamp(2.25rem, 7vw, 5rem) 1.25rem clamp(2rem, 6vw, 4rem);
        text-align: center;
    }
</style>
