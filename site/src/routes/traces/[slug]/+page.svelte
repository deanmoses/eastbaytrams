<!--
@component
The page of one trace: the question a neighbor might ask of it and the answer, what and where it is, a label where it is
hearsay, its historic photographs, its place marked on the map with the lines it belonged to lit, its story, the wider
trace it is one of or the traces that are part of it, and its sources, in their words. Everything on it comes from data,
and a section with no data is left off.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import Facts, { type Fact } from '#lib/blocks/Facts.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import Notice from '#lib/blocks/Notice.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import Notes from '#lib/blocks/Notes.svelte';
    import Passages from '#lib/blocks/Passages.svelte';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { described } from '#lib/head.ts';
    import { wordsOf } from '#lib/sources/prose.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const trace = $derived(data.page);

    const facts: Fact[] = $derived([
        // What it is ends with the wider trace it is one of, where there is one: "Rose Walk, one of Berkeley's paths
        // and stairs".
        trace.partOf === undefined
            ? { label: 'What', text: trace.name }
            : {
                  label: 'What',
                  text: `${trace.name}, one of`,
                  links: [{ text: trace.partOf.name, href: resolve('/traces/[slug]', { slug: trace.partOf.slug }) }],
              },
        // Where it is ends with its town, which is a link where the town has a page.
        {
            label: 'Where',
            ...(trace.where === undefined ? {} : { text: `${trace.where},` }),
            links: [
                {
                    text: trace.town,
                    href: data.town === undefined ? undefined : resolve('/towns/[slug]', { slug: data.town }),
                },
            ],
        },
    ]);
</script>

<!-- The answer first, then as much of the story as a search result has room for. -->
<PageHead
    kind="article"
    title={trace.title}
    description={described(
        [trace.summary, ...trace.story.map((paragraph) => wordsOf(paragraph))].flatMap((paragraph) =>
            paragraph.split(/(?<=\.) /v),
        ),
    )}
    trail={[
        { name: 'East Bay Historic Rail Network', path: resolve('/history') },
        { name: 'Traces of the trams', path: resolve('/traces') },
    ]}
    about={{ kind: 'place', name: trace.name, town: trace.town, point: trace.point }}
    photo={data.photos[0]}
/>

<main>
    <PageTitle
        title={trace.title}
        above={[
            { href: resolve('/history'), text: 'East Bay Historic Rail Network' },
            { href: resolve('/traces'), text: 'Traces of the trams' },
        ]}
    >
        <p>{trace.summary}</p>
        <Facts {facts} />
    </PageTitle>

    {#if trace.hearsay !== undefined}
        <Notice label="Not confirmed">{trace.hearsay}</Notice>
    {/if}

    <Photographs photos={data.photos} />

    {#if data.map}
        <MapFigure>
            <StillPickMap map={data.map} />
        </MapFigure>
    {/if}

    {#if trace.story.length > 0}
        <section>
            <h2>The story</h2>
            {#each trace.story as paragraph, at (at)}<p><Passages passages={paragraph} /></p>{/each}
        </section>
    {/if}

    {#if trace.parts.length > 0}
        <section>
            <h2>Ones with a page of their own</h2>
            <ul>
                {#each trace.parts as part (part.slug)}
                    <li><a href={resolve('/traces/[slug]', { slug: part.slug })}>{part.name}</a></li>
                {/each}
            </ul>
        </section>
    {/if}

    <section>
        <h2>Sources</h2>
        {#if trace.single}
            <p>This article relies on a single source.</p>
        {/if}
        <Notes notes={trace.notes} numbered={trace.notes.some((note) => note.marked)} />
    </section>
</main>
