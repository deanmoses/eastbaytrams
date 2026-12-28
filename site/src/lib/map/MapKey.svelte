<!--
@component
The key under a map: a sample of each kind of line the map draws, with its name. The samples are drawn as
NetworkMap.svelte draws the lines.
-->
<script lang="ts">
    import type { Kind } from './types.ts';

    interface Props {
        /** The kinds of line at full strength. */
        kinds: Kind[];
        /** What the lines at full strength are, where they are one thing, such as "Route 6". */
        subject?: string | undefined;
        /** Whether the map has faint lines too. */
        faint?: boolean;
        /** What the faint lines are, the trams and then the trains, where a plain “Trams” and “Trains” would not do. */
        rest?: [string, string] | undefined;
    }

    let { kinds, subject, faint = false, rest = ['Trams', 'Trains'] }: Props = $props();

    const NAMES: Record<Kind, string> = {
        tram: 'Trams',
        key: 'Key Route trains',
        sp: 'Southern Pacific trains',
    };
    // Trams first, as a reader thinks of them.
    const ORDER: Kind[] = ['tram', 'key', 'sp'];
    const shown = $derived(ORDER.filter((kind) => kinds.includes(kind)));
</script>

<ul aria-label="Key to the map">
    {#each shown as kind (kind)}
        <li>
            <svg viewBox="0 0 36 8" aria-hidden="true"><path class={kind} d="M2 4h32" /></svg>
            {shown.length === 1 && subject !== undefined ? subject : NAMES[kind]}
        </li>
    {/each}
    {#if faint}
        <li>
            <svg class="faint" viewBox="0 0 36 8" aria-hidden="true"><path class="tram" d="M2 4h32" /></svg>
            {rest[0]}
        </li>
        <li>
            <svg class="faint" viewBox="0 0 36 8" aria-hidden="true"><path class="sp" d="M2 4h32" /></svg>
            {rest[1]}
        </li>
    {/if}
</ul>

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
