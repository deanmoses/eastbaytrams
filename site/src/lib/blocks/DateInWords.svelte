<!--
@component
A date in words, marked up as a `<time>` so that a search engine or a screen reader can tell which day, month or year
it is. Words that are not the date itself, such as the "after" of "after October 11, 1937", stay outside the element.
-->
<script lang="ts">
    import { inWords } from '#lib/routes/routes.ts';

    interface Props {
        /** The date as the data has it: `1938-02-01`, `1911-07` or `1916`. */
        date: string;
        /** The words to show, where they say more than the date: `about 1905`. They must hold the date in words. */
        words?: string | undefined;
        /** Begins the words with a capital, for the head of a table cell. */
        capital?: boolean;
    }

    let { date, words, capital = false }: Props = $props();

    const plain = $derived(inWords(date));
    const shown = $derived(words ?? plain);
    const at = $derived(shown.lastIndexOf(plain));
    const lead = $derived(shown.slice(0, Math.max(at, 0)));
    const before = $derived(capital ? lead.charAt(0).toUpperCase() + lead.slice(1) : lead);
</script>

{#if at === -1}{shown}{:else}{before}<time datetime={date}>{plain}</time>{shown.slice(at + plain.length)}{/if}
