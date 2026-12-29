<!--
@component
What is said under a historic photograph: its title, its date and place, and where it comes from. A photograph under a
license shows its credit and names the license, which the license asks for.
-->
<script lang="ts">
    import DateInWords from '#lib/blocks/DateInWords.svelte';
    import type { Photo } from '#lib/photos/types.ts';

    interface Props {
        photo: Photo;
    }

    let { photo }: Props = $props();

    /** The place as a sentence of its own: a record may begin one in lower case, as "below North Cragmont". */
    const place = $derived(
        photo.where === undefined ? '' : `. ${photo.where.charAt(0).toUpperCase()}${photo.where.slice(1)}`,
    );
</script>

<b>{photo.title}</b>
<span>
    <DateInWords date={photo.date} words={photo.when} capital />{place}.
</span>
<small>
    {#if photo.license === undefined}
        Public domain.
    {:else}
        Photo: {photo.license.credit},
        {#if photo.license.url === undefined}{photo.license.name}{:else}<a href={photo.license.url}>
                {photo.license.name}
            </a>{/if}.
    {/if}
    <a href={photo.source}>Source</a>
</small>

<style>
    b,
    span,
    small {
        display: block;
    }

    b {
        font-family: var(--display);
        letter-spacing: var(--tracking-display);
    }
</style>
