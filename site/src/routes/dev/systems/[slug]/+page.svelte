<!--
@component
The page of one old system, a company's trams or trains: what it was and when, its lines lit up on the map of the
whole network, the lines themselves, the cities it ran in, its story, what is not certain and its sources. Everything
on it comes from data, and a section with no data is left off. A development page for now: the build leaves it out.
docs/history-pages.md plans it, under "System pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import CellNote from '#lib/blocks/CellNote.svelte';
    import DateInWords from '#lib/blocks/DateInWords.svelte';
    import Facts, { type Fact } from '#lib/blocks/Facts.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import { inMiles } from '#lib/routes/routes.ts';
    import type { SystemLine } from '#lib/systems/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const system = $derived(data.page);

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    /** A length for a table: one too short to show as a tenth of a mile says so. */
    const miles = (metres: number): string => (metres < 80 ? 'under 0.1' : inMiles(metres));
    /** The years a line ran, as far as the data has them: "1905 to 1933", "from 1905" or "until 1931". */
    const ran = (line: SystemLine): string => {
        if (line.opened !== undefined && line.closed !== undefined) return `${line.opened} to ${line.closed}`;
        if (line.opened !== undefined) return `from ${line.opened}`;
        return line.closed === undefined ? '' : `until ${line.closed}`;
    };
    // The lines in the groups the page lists them in. One with no line is left off.
    const groups = $derived(
        [
            { group: 'route', title: 'Numbered tram routes', column: 'Route' },
            { group: 'tram', title: 'Tram lines', column: 'Line' },
            { group: 'train', title: 'Train lines', column: 'Line' },
        ]
            .map((each) => ({ ...each, lines: system.lines.filter((line) => line.group === each.group) }))
            .filter((each) => each.lines.length > 0),
    );
    const kinds = $derived(new Set(system.lines.map((line) => line.kind)));
    /** What the map shows, for its caption. */
    const caption = $derived(
        [
            `The lines of the ${system.name}: ${list.format([
                ...(kinds.has('tram') ? ['trams in red'] : []),
                ...(kinds.has('key') ? ['Key Route trains in dashed green'] : []),
                ...(kinds.has('sp') ? ['trains in green'] : []),
            ])}.`,
            ...(system.alsoLit.length > 0
                ? [
                      `The tram lines of the ${list.format(system.alsoLit)} are lit too: the map cannot yet tell one company\u{2019}s trams from another\u{2019}s.`,
                  ]
                : []),
            'The paler lines are the rest of the East Bay\u{2019}s network.',
        ].join(' '),
    );
    /** The facts at the head of the page. One with nothing to say is left out. */
    const facts: Fact[] = $derived([
        ...system.events.flatMap((event) =>
            event.label === undefined ? [] : [{ label: event.label, text: event.when, date: event.date }],
        ),
        ...(system.metres.tram > 0 ? [{ label: 'Tram streets', text: `${inMiles(system.metres.tram)} miles` }] : []),
        ...(system.metres.train > 0 ? [{ label: 'Train streets', text: `${inMiles(system.metres.train)} miles` }] : []),
        ...(system.cities.length > 0
            ? [
                  {
                      label: 'Ran in',
                      links: system.cities.map((city) => ({
                          text: city.name,
                          href: resolve('/dev/cities/[slug]', { slug: city.slug }),
                      })),
                  },
              ]
            : []),
        ...(system.into === undefined
            ? []
            : [
                  {
                      label: 'Became part of',
                      links: [
                          {
                              text: system.into.title,
                              href: resolve('/dev/systems/[slug]', { slug: system.into.slug }),
                          },
                      ],
                  },
              ]),
        ...(system.tookIn.length > 0
            ? [
                  {
                      label: 'Took in',
                      links: system.tookIn.map((other) => ({
                          text: other.title,
                          href: resolve('/dev/systems/[slug]', { slug: other.slug }),
                      })),
                  },
              ]
            : []),
    ]);
</script>

<svelte:head>
    <title>{system.title} · East Bay Trams</title>
    <meta name="description" content="{system.summary} The map, the lines, the cities and the dates." />
</svelte:head>

<main>
    <PageTitle title={system.title} above={{ href: resolve('/dev/systems'), text: 'The old systems' }}>
        <p>{system.summary}</p>
        <Facts {facts} />
    </PageTitle>

    {#if system.frame}
        <MapFigure {caption}>
            <NetworkMap
                network={data.network}
                water={data.water}
                frame={system.frame}
                lit={system.lit}
                labels={[...data.towns, ...system.labels]}
                alt="The lines of the {system.name}, lit up on a map of the East Bay's old tram and train lines."
            />
        </MapFigure>
    {/if}

    {#if system.lines.length > 0}
        <section>
            <h2>Its lines</h2>
            {#each groups as each (each.group)}
                <h3>{each.title}</h3>
                <table>
                    <thead>
                        <tr>
                            <th scope="col">{each.column}</th><th scope="col">Miles</th><th scope="col">Ran</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each each.lines as line (line.id)}
                            <tr>
                                <th scope="row">
                                    {#if line.slug === undefined}
                                        {line.heading}
                                    {:else}
                                        <a href={resolve('/dev/routes/[slug]', { slug: line.slug })}>{line.heading}</a>
                                    {/if}
                                </th>
                                <td>{miles(line.metres)}</td>
                                <td>
                                    {ran(line)}
                                    {#if line.told.length > 0}
                                        <CellNote>
                                            Its rails later carried
                                            {#each line.told as route, index (route.slug)}
                                                {#if index > 0}{index === line.told.length - 1 ? ' and ' : ', '}{/if}
                                                <a href={resolve('/dev/routes/[slug]', { slug: route.slug })}>
                                                    {route.heading}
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
                    its last closing, whoever ran it then.
                </small>
            </p>
        </section>
    {/if}

    {#if system.cities.length > 0}
        <section>
            <h2>Its cities</h2>
            <table>
                <thead>
                    <tr><th scope="col">City</th><th scope="col">Miles of streets</th></tr>
                </thead>
                <tbody>
                    {#each system.cities as city (city.slug)}
                        <tr>
                            <th scope="row">
                                <a href={resolve('/dev/cities/[slug]', { slug: city.slug })}>{city.name}</a>
                            </th>
                            <td>{miles(city.metres)}</td>
                        </tr>
                    {/each}
                </tbody>
            </table>
            <p><small>A city is the ground inside its limits of today.</small></p>
        </section>
    {/if}

    {#if system.events.length > 0 || system.history.length > 0}
        <section>
            <h2>Its story</h2>
            {#each system.history as paragraph (paragraph)}<p>{paragraph}</p>{/each}
            {#if system.events.length > 0}
                <table>
                    <thead>
                        <tr><th scope="col">Date</th><th scope="col">What</th></tr>
                    </thead>
                    <tbody>
                        {#each system.events as event (event.date + event.what)}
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

    {#if system.uncertain.length > 0}
        <section>
            <h2>What is not certain</h2>
            <ul>
                {#each system.uncertain as doubt (doubt)}<li>{doubt}</li>{/each}
            </ul>
        </section>
    {/if}

    <section>
        <h2>One network</h2>
        <p>No one company made the East Bay tram territory. The network did, from Richmond to Hayward.</p>
        <p><a href={resolve('/')}>East Bay Trams</a> is a campaign to bring that network back.</p>
    </section>

    {#if system.sources.length > 0}
        <section>
            <h2>Sources</h2>
            <ul>
                {#each system.sources as source (source.url)}
                    <li><a href={source.url}>{source.title}</a></li>
                {/each}
            </ul>
        </section>
    {/if}
</main>
