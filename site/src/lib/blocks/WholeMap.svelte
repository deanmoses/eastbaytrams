<!--
@component
The map of the whole historic network, with a line on its top edge that says its lines can be clicked. The front page and
/history show it, with what `whole()` of src/lib/map/whole.ts returns.
-->
<script lang="ts">
    import StillPickMap from '../map/StillPickMap.svelte';
    import type { StillMap } from '../map/still-map.ts';

    interface Props {
        map: StillMap;
    }

    let { map }: Props = $props();
</script>

<p>Click a historic rail line to learn more about it</p>
<StillPickMap {map} />

<style>
    /* It sits on the map's top edge, as a label of the map and not a line of the page. */
    p {
        max-width: none;
        margin: 0 0 var(--space-2xs);
        font-size: var(--size-small);
        font-style: italic;
        text-align: center;
    }
</style>
