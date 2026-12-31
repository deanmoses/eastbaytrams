<!--
@component
One source, cited the way a reader expects: who, the title as a link to the page it was read on, what it appeared in,
and when. It is a run of words with no element round it, so the place that uses it says what it sits in: a quotation's
`<footer>`, a list item.
-->
<script lang="ts">
    import { stopAfter } from '#lib/sources/sources.ts';
    import type { Citation } from '#lib/sources/sources.ts';
    import DateInWords from './DateInWords.svelte';

    interface Props {
        /** The citation's parts, from `citationOf()`. */
        citation: Citation;
    }

    let { citation }: Props = $props();

    const author = $derived(citation.author === undefined ? '' : `${citation.author}, `);
    const dated = $derived(citation.publication !== undefined || citation.issued !== undefined);
    const gap = ' ';
    const stop = $derived(stopAfter(citation.title, dated || citation.headline !== undefined));
    /** The headline's mark goes inside its quotation marks. */
    const headed = $derived(stopAfter(citation.headline ?? '', dated));
</script>

{author}{#if citation.piece}&ldquo;<a href={citation.url}>{citation.title}</a>{stop}&rdquo;{:else}<cite>
        <a href={citation.url}>{citation.title}</a>
    </cite>{stop}{/if}{#if citation.headline !== undefined}{gap}&ldquo;{citation.headline}{headed}&rdquo;{/if}{#if citation.publication !== undefined}{gap}<cite>
        {citation.publication}
    </cite>{citation.issued === undefined ? '.' : ','}{/if}{#if citation.issued !== undefined}{gap}<DateInWords
        date={citation.issued}
    />.{/if}
