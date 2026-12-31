<!--
@component
One source, cited the way a reader expects: who, the title as a link to the page it was read on, what it appeared in,
and when. It is a run of words with no element round it, so the place that uses it says what it sits in: a quotation's
`<footer>`, a list item.
-->
<script lang="ts">
    import type { Citation } from '#lib/sources/sources.ts';
    import DateInWords from './DateInWords.svelte';

    interface Props {
        /** The citation's parts, from `citationOf()`. */
        citation: Citation;
    }

    let { citation }: Props = $props();

    const author = $derived(citation.author === undefined ? '' : `${citation.author}, `);
    const later = $derived(
        citation.headline !== undefined || citation.publication !== undefined || citation.issued !== undefined,
    );
    const dated = $derived(citation.publication !== undefined || citation.issued !== undefined);
    /** What ends the headline, inside its quotation marks: nothing where it ends in a mark of its own. */
    const own = $derived(/[?!]$/v.test(citation.headline ?? ''));
    const close = $derived(dated ? ',' : '.');
    const headed = $derived(own ? '' : close);
    const gap = ' ';
    /** What ends the title: nothing where it ends in a stop of its own. */
    const ended = $derived(/[.?!]$/v.test(citation.title));
    const mark = $derived(later ? ',' : '.');
    const stop = $derived(ended ? '' : mark);
</script>

{author}{#if citation.piece}&ldquo;<a href={citation.url}>{citation.title}</a>{stop}&rdquo;{:else}<cite>
        <a href={citation.url}>{citation.title}</a>
    </cite>{stop}{/if}{#if citation.headline !== undefined}{gap}&ldquo;{citation.headline}{headed}&rdquo;{/if}{#if citation.publication !== undefined}{gap}<cite>
        {citation.publication}
    </cite>{citation.issued === undefined ? '.' : ','}{/if}{#if citation.issued !== undefined}{gap}<DateInWords
        date={citation.issued}
    />.{/if}
