<!--
@component
The page of one trace: the question a neighbor might ask of it and the answer, a label where it is hearsay, its old
photographs, its place ringed on the map with the lines it belonged to lit, its story, the lines and the town it
belongs to, the wider trace it is one of or the traces that are part of it, and who says so, in their words. Everything on it comes from data, and a section with no data is left
off. docs/history-pages.md plans it, under "Traces pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import Facts, { type Fact } from '#lib/blocks/Facts.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import Notice from '#lib/blocks/Notice.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { described } from '#lib/head.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const trace = $derived(data.page);

    const facts: Fact[] = $derived([
        { label: 'What', text: trace.name },
        ...(trace.where === undefined ? [] : [{ label: 'Where', text: trace.where }]),
        {
            label: 'Town',
            links: [
                {
                    text: trace.town,
                    href: data.town === undefined ? undefined : resolve('/towns/[slug]', { slug: data.town }),
                },
            ],
        },
        ...(trace.partOf === undefined
            ? []
            : [
                  {
                      label: 'One of',
                      links: [
                          {
                              text: trace.partOf.name,
                              href: resolve('/traces/[slug]', { slug: trace.partOf.slug }),
                          },
                      ],
                  },
              ]),
        ...(trace.services.length > 0
            ? [
                  {
                      label: 'Belonged to',
                      links: trace.services.map((service) => ({
                          text: service.heading,
                          href:
                              service.slug === undefined
                                  ? undefined
                                  : resolve('/services/[slug]', { slug: service.slug }),
                      })),
                  },
              ]
            : []),
    ]);
</script>

<!-- The answer first, then as much of the story as a search result has room for. -->
<PageHead
    kind="article"
    title={trace.title}
    description={described([trace.summary, ...trace.text].flatMap((paragraph) => paragraph.split(/(?<=\.) /v)))}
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

    {#if data.map && trace.point}
        <MapFigure>
            <PickMap
                map={data.map}
                lit={trace.services.length > 0 ? { ids: trace.services.map((service) => service.id) } : undefined}
                marks={[trace.point]}
                alt="{trace.name}, ringed on a map of the historic tram and train lines around it."
            />
        </MapFigure>
    {/if}

    {#if trace.text.length > 0}
        <section>
            <h2>The story</h2>
            {#each trace.text as paragraph (paragraph)}<p>{paragraph}</p>{/each}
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
        <h2>Who says so</h2>
        {#if trace.single}
            <p>One source alone says this. Nothing else read so far confirms it.</p>
        {/if}
        {#each trace.sources as source (source.url)}
            <h3><a href={source.url}>{source.title}</a></h3>
            <p>
                <small>{source.kind}{source.reliability === undefined ? '' : ` ${source.reliability}`}</small>
            </p>
            <ul>
                {#each source.says as said (said.words)}
                    <li>
                        {#if said.quoted}<q>{said.words}</q>{:else}{said.words}{/if}
                    </li>
                {/each}
            </ul>
        {/each}
    </section>

    <section>
        <h2>One trace of many</h2>
        <p>Trams built this place, and the signs of it are all over the East Bay.</p>
        <p><a href={resolve('/')}>East Bay Trams</a> is a campaign to bring the network back.</p>
    </section>
</main>
