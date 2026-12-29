<!--
@component
The map of the whole historic network, with a line on its top edge that says its lines can be clicked. The front page and
/history show it, with what `whole()` of src/lib/map/whole.ts returns.
-->
<script lang="ts">
    import PickMap from '../map/PickMap.svelte';
    import type { MapData } from '../map/types.ts';

    interface Props {
        map: MapData;
    }

    let { map }: Props = $props();
</script>

<p>Click a historic rail line to learn more about it</p>
<PickMap
    {map}
    alt="Map of the East Bay's old tram and train lines, from Richmond through Berkeley and Oakland to Hayward."
/>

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
