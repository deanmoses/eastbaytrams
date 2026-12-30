<!--
@component
The key under a map: a sample of each kind of line the map draws, with its name, and of its dots where it has them.
The samples are drawn as NetworkMap.svelte draws them.
-->
<script lang="ts">
    import type { Entry } from './key.ts';

    interface Props {
        /** What the key names, as `entries()` in key.ts makes it. */
        entries: Entry[];
    }

    let { entries }: Props = $props();
</script>

{#if entries.length > 0}
    <ul aria-label="Key to the map">
        {#each entries as { name, kinds, faint, dot } (name)}
            <li>
                {#if dot}<svg class="dot" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" /></svg>{/if}
                {#each kinds as kind (kind)}
                    <svg class={{ faint }} viewBox="0 0 36 8" aria-hidden="true"><path class={kind} d="M2 4h32" /></svg>
                {/each}
                {name}
            </li>
        {/each}
    </ul>
{/if}

<style>
    ul {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2xs) var(--space-m);
        padding: 0;
        margin: var(--space-xs) 0 0;
        font-size: var(--size-small);
        list-style: none;
    }

    li {
        display: inline-flex;
        gap: var(--space-2xs);
        align-items: center;
        white-space: nowrap;
    }

    svg {
        width: 2.25em;
        height: 0.5em;
        print-color-adjust: exact;
    }

    svg.dot {
        width: 0.6em;
        height: 0.6em;
    }

    circle {
        fill: var(--green);
    }

    path {
        fill: none;
        stroke-width: 4;
        stroke-linecap: round;
    }

    .tram {
        stroke: var(--brick);
    }

    .sp,
    .key {
        stroke: var(--color-landscape-bay-blue);
    }

    .key {
        stroke-linecap: butt;
        stroke-dasharray: 9 5;
    }

    .faint {
        opacity: 0.28;
    }
</style>
