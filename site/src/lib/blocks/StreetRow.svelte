<!--
@component
A street's row in a table, with what it was called in the trams' time under it. An old name has a row of its own, so
that it is no part of the street's name as a screen reader says it with each cell. No rule is drawn between the rows,
and the old name sits close under the street.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';
    import { wasCalled } from '#lib/words.ts';

    interface Props {
        /** Today's name. */
        name: string;
        /** What it was called, each in words. */
        formerly: Parameters<typeof wasCalled>[0][];
        /** How many columns the table has, the street's own among them. */
        columns: number;
        /** The `<td>` cells that follow the name. */
        children: Snippet;
    }

    let { name, formerly, columns, children }: Props = $props();
</script>

<tr>
    <th scope="row">{name}</th>
    {@render children()}
</tr>
{#each formerly as old, at (at)}
    <tr class="formerly">
        <td colspan={columns}>{wasCalled(old)}</td>
    </tr>
{/each}

<style>
    tr:has(+ .formerly) {
        --row-rule: 0;
        --row-foot: 0;
    }

    .formerly td {
        padding-top: 0;
    }
</style>
