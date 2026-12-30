<!--
@component
The page of one historic company: what it was and when, its services lit up on the map of the
whole network, the services themselves, the towns it ran in, its story, what is not certain and its sources. Everything
on it comes from data, and a section with no data is left off. docs/history-pages.md plans it, under "Company pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import CellNote from '#lib/blocks/CellNote.svelte';
    import DateInWords from '#lib/blocks/DateInWords.svelte';
    import Facts, { type Fact } from '#lib/blocks/Facts.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { described } from '#lib/head.ts';
    import { inMiles } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const company = $derived(data.page);

    /** A length for a table: one too short to show as a tenth of a mile says so. */
    const miles = (metres: number): string => (metres < 80 ? 'under 0.1' : inMiles(metres));
    // The services in the groups the page lists them in. A group with none is left off.
    const groups = $derived(
        [
            { group: 'numbered', title: 'Numbered tram routes', column: 'Route' },
            { group: 'tram', title: 'Tram lines', column: 'Line' },
            { group: 'train', title: 'Train lines', column: 'Line' },
        ]
            .map((each) => ({ ...each, services: company.services.filter((service) => service.group === each.group) }))
            .filter((each) => each.services.length > 0),
    );
    /** The facts at the head of the page. One with nothing to say is left out. */
    const facts: Fact[] = $derived([
        ...company.events.flatMap((event) =>
            event.label === undefined ? [] : [{ label: event.label, text: event.when, date: event.date }],
        ),
        ...(company.metres.tram > 0 ? [{ label: 'Tram streets', text: `${inMiles(company.metres.tram)} miles` }] : []),
        ...(company.metres.train > 0
            ? [{ label: 'Train streets', text: `${inMiles(company.metres.train)} miles` }]
            : []),
        ...(company.towns.length > 0
            ? [
                  {
                      label: 'Ran in',
                      links: company.towns.map((town) => ({
                          text: town.name,
                          href: resolve('/towns/[slug]', { slug: town.slug }),
                      })),
                  },
              ]
            : []),
        ...(company.into === undefined
            ? []
            : [
                  {
                      label: 'Became part of',
                      links: [
                          {
                              text: company.into.title,
                              href: resolve('/companies/[slug]', { slug: company.into.slug }),
                          },
                      ],
                  },
              ]),
        ...(company.tookIn.length > 0
            ? [
                  {
                      label: 'Took in',
                      links: company.tookIn.map((other) => ({
                          text: other.title,
                          href: resolve('/companies/[slug]', { slug: other.slug }),
                      })),
                  },
              ]
            : []),
    ]);
</script>

<PageHead
    kind="article"
    title={company.title}
    trail={[
        { name: 'East Bay Historic Rail Network', path: resolve('/history') },
        { name: 'Tram companies', path: resolve('/companies') },
    ]}
    about={{ kind: 'company', name: company.name }}
    photo={data.photos[0]}
    description={described([...company.summary.split(/(?<=\.) /v), 'The map, the lines, the towns and the dates.'])}
/>

<main>
    <PageTitle
        title={company.title}
        above={[
            { href: resolve('/history'), text: 'East Bay Historic Rail Network' },
            { href: resolve('/companies'), text: 'Tram companies' },
        ]}
    >
        <p>{company.summary}</p>
        <Facts {facts} />
    </PageTitle>

    {#if data.map}
        <MapFigure>
            <StillPickMap map={data.map} />
        </MapFigure>
    {/if}

    <Photographs photos={data.photos} />

    {#if company.services.length > 0}
        <section>
            <h2>Its lines</h2>
            {#each groups as each (each.group)}
                <h3>{each.title}</h3>
                <table>
                    <thead>
                        <tr>
                            <th scope="col">{each.column}</th><th scope="col">Miles</th><th scope="col">
                                First opened
                            </th><th scope="col">Last closed</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each each.services as service (service.id)}
                            <tr>
                                <th scope="row">
                                    {#if service.slug === undefined}
                                        {service.heading}
                                    {:else}
                                        <a href={resolve('/services/[slug]', { slug: service.slug })}>
                                            {service.heading}
                                        </a>
                                    {/if}
                                </th>
                                <td>{miles(service.metres)}</td>
                                <td>{service.opened}</td>
                                <td>
                                    {service.closed}
                                    {#if service.later !== undefined}
                                        <CellNote>
                                            Later run by
                                            <a href={resolve('/companies/[slug]', { slug: service.later.slug })}>
                                                {service.later.title.replace(/^The /v, 'the ')}
                                            </a>.
                                        </CellNote>
                                    {/if}
                                    {#if service.told.length > 0}
                                        <CellNote>
                                            Its rails later carried
                                            {#each service.told as other, index (other.slug)}
                                                {#if index > 0}{index === service.told.length - 1 ? ' and ' : ', '}{/if}
                                                <a href={resolve('/services/[slug]', { slug: other.slug })}>
                                                    {other.heading}
                                                </a>{/each}.
                                        </CellNote>
                                    {/if}
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/each}
            <p>
                <small>
                    Lengths are of the lines as far as they are drawn. The years are of a line&rsquo;s first opening and
                    its last closing, whoever ran it then: the parts of a long line opened and closed at other times,
                    which its page tells. A blank is a date not found.
                </small>
            </p>
        </section>
    {/if}

    {#if company.towns.length > 0}
        <section>
            <h2>Its towns</h2>
            <table>
                <thead>
                    <tr><th scope="col">Town</th><th scope="col">Miles of streets</th></tr>
                </thead>
                <tbody>
                    {#each company.towns as town (town.slug)}
                        <tr>
                            <th scope="row">
                                <a href={resolve('/towns/[slug]', { slug: town.slug })}>{town.name}</a>
                            </th>
                            <td>{miles(town.metres)}</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
            <p><small>A town is the ground inside its limits of today.</small></p>
        </section>
    {/if}

    {#if company.events.length > 0 || company.history.length > 0}
        <section>
            <h2>Its story</h2>
            {#each company.history as paragraph (paragraph)}<p>{paragraph}</p>{/each}
            {#if company.events.length > 0}
                <table>
                    <thead>
                        <tr><th scope="col">Date</th><th scope="col">What</th></tr>
                    </thead>
                    <tbody>
                        {#each company.events as event (event.date + event.what)}
                            <tr>
                                <th scope="row"><DateInWords date={event.date} words={event.when} capital /></th>
                                <td>
                                    {event.what}
                                    <CellNote><a href={event.source.url}>{event.source.title}</a></CellNote>
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
        </section>
    {/if}

    {#if company.uncertain.length > 0}
        <section>
            <h2>What is not certain</h2>
            <ul>
                {#each company.uncertain as doubt (doubt)}<li>{doubt}</li>{/each}
            </ul>
        </section>
    {/if}

    <section>
        <h2>One network</h2>
        <p>No one company made the East Bay tram territory. The network did, from Richmond to Hayward.</p>
        <p><a href={resolve('/')}>East Bay Trams</a> is a campaign to bring that network back.</p>
    </section>

    {#if company.sources.length > 0}
        <section>
            <h2>Sources</h2>
            <ul>
                {#each company.sources as source (source.url)}
                    <li><a href={source.url}>{source.title}</a></li>
                {/each}
            </ul>
        </section>
    {/if}
</main>
