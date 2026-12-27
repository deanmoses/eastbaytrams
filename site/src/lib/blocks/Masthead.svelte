<!--
@component
A page's title on a plate, inside the double-bordered frame.
-->
<script lang="ts">
    import Frame from './Frame.svelte';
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

<header>
    <Frame>
        <div class="plate">
            <TitleLettering {kicker} {title} {motto} />
        </div>
    </Frame>
</header>

<style>
    .plate {
        padding: clamp(2.25rem, 7vw, 5rem) var(--gutter) clamp(2rem, 6vw, 4rem);
        text-align: center;
    }
</style>
