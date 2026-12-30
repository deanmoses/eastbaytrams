<!--
@component
What happened and when, as a table with no row of column headers: a date and what happened on it, with its notes.
A town's first and last tram and a company's dates are shown with it.
-->
<script lang="ts">
    import type { DatedFact } from '#lib/sources/prose.ts';
    import { yearWords } from '#lib/words.ts';
    import DateInWords from './DateInWords.svelte';
    import NoteMarks from './NoteMarks.svelte';

    interface Props {
        /** The events, in the order to show them. */
        events: DatedFact[];
        /** Shows each date as its year alone, with the words that go with it, as "by 1908". */
        years?: boolean;
    }

    let { events, years = false }: Props = $props();
</script>

<table>
    <tbody>
        {#each events as event (event.date + event.what)}
            <tr>
                <th scope="row">
                    {#if years}
                        <DateInWords date={event.date.slice(0, 4)} words={yearWords(event)} capital />
                    {:else}
                        <DateInWords date={event.date} words={event.when} capital />
                    {/if}
                </th>
                <td>{event.what}<NoteMarks marks={event.marks} /></td>
            </tr>
        {/each}
    </tbody>
</table>
