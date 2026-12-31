<!--
@component
The ground of a map, inside its SVG: built ground, green, water, piers and streets, as `groundLayers()` of ground.ts
gives them with `cssColor`. It has no styles of its own. Each layer carries its color as an inline style, because the
order and the strengths are described once in ground.ts, for the share pictures too, and an SVG attribute cannot read a
CSS variable.
-->
<script lang="ts">
    import type { GroundLayer } from './ground.ts';

    interface Props {
        /** The layers, the lowest first. */
        layers: GroundLayer[];
    }

    let { layers }: Props = $props();
</script>

<!-- eslint-disable svelte/no-inline-styles -- a color is a CSS variable, which only a style can read, and ground.ts says which -->
{#each layers as layer (layer.shape)}
    <path
        d={layer.d}
        fill-rule={layer.evenodd === true ? 'evenodd' : undefined}
        stroke-width={layer.width}
        stroke-opacity={layer.opacity}
        stroke-linejoin="round"
        stroke-linecap="round"
        style:fill={layer.fill ?? 'none'}
        style:stroke={layer.stroke}
    />
{/each}
