<!--
@component
The page of one city: whether trams ran there and when, its lines lit up on the map of the whole network, the routes
and trains that ran there, its streets that carried rails, its story, what is left to see, the cities next to it and
its sources. Everything on it comes from data, and a section with no data is left off. A development page for now: the
build leaves it out. docs/history-pages.md plans it, under "City pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import CellNote from '#lib/blocks/CellNote.svelte';
    import DateInWords from '#lib/blocks/DateInWords.svelte';
    import Facts, { type Fact } from '#lib/blocks/Facts.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import type { RouteHere } from '#lib/cities/types.ts';
    import PickMap from '#lib/map/PickMap.svelte';
    import { inMiles, wasCalled } from '#lib/routes/routes.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const city = $derived(data.page);

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    const ran = { tram: 'Trams', key: 'Key Route trains', sp: 'Southern Pacific trains' };
    /** A length for a table: one too short to show as a tenth of a mile says so. */
    const miles = (metres: number): string => (metres < 80 ? 'under 0.1' : inMiles(metres));
    const numbered = $derived(city.routes.filter((route) => route.kind === 'route'));
    const others = $derived(city.routes.filter((route) => route.kind === 'line'));
    /** The answer to "were there trams here?", in a sentence. */
    const answer = $derived(
        city.metres.tram > 0
            ? `Trams ran along ${inMiles(city.metres.tram)} miles of ${city.name}\u{2019}s streets.`
            : `No tram line is drawn inside ${city.name}\u{2019}s limits of today.`,
    );
    /** The first and the last tram, where a source gives them. */
    const events = $derived([
        ...(city.first === undefined ? [] : [{ label: 'First tram', ...city.first }]),
        ...(city.last === undefined ? [] : [{ label: 'Last tram', ...city.last }]),
    ]);
    /** The facts at the head of the page. One with nothing to say is left out. */
    const facts: Fact[] = $derived([
        ...events.map((event) => ({ label: event.label, text: event.when, date: event.date })),
        ...(city.routes.length > 0 ? [{ label: 'Tram lines', text: String(city.routes.length) }] : []),
        ...(city.metres.tram > 0 ? [{ label: 'Tram streets', text: `${inMiles(city.metres.tram)} miles` }] : []),
        ...(city.metres.train > 0 ? [{ label: 'Train streets', text: `${inMiles(city.metres.train)} miles` }] : []),
        ...(data.systems.length > 0
            ? [
                  {
                      label: 'Run by',
                      links: data.systems.map((system) => ({
                          text: system.name,
                          href: resolve('/dev/systems/[slug]', { slug: system.slug }),
                      })),
                  },
              ]
            : []),
    ]);
    const description = $derived(
        `Were there trams in ${city.name}? ${answer} The map, the routes, the streets and what is left to see.`,
    );
</script>

<svelte:head>
    <title>{city.heading} · East Bay Trams</title>
    <meta name="description" content={description} />
</svelte:head>

{#snippet named(route: RouteHere)}
    {#if route.slug === undefined}
        {route.heading}
    {:else}
        <a href={resolve('/dev/routes/[slug]', { slug: route.slug })}>{route.heading}</a>
    {/if}
{/snippet}

<main>
    <PageTitle title={city.heading} above={{ href: resolve('/dev/cities'), text: 'The tram towns' }}>
        <p>{answer}</p>
        <Facts {facts} />
    </PageTitle>

    {#if data.map}
        <MapFigure>
            <PickMap
                map={data.map}
                lit={city.lit}
                rest={[`Trams outside ${city.name}`, `Trains outside ${city.name}`]}
                alt="The old tram and train lines of {city.name}, lit up on a map of the lines around them."
            />
        </MapFigure>
    {/if}

    <Photographs photos={data.photos} />

    {#if events.length > 0}
        <section>
            <h2>First and last</h2>
            <table>
                <thead>
                    <tr><th scope="col">Date</th><th scope="col">What</th></tr>
                </thead>
                <tbody>
                    {#each events as event (event.label)}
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
        </section>
    {/if}

    {#if city.routes.length > 0 || city.trains.length > 0}
        <section>
            <h2>The lines that ran here</h2>
            {#if numbered.length > 0}
                <h3>Numbered tram routes</h3>
                <table>
                    <thead>
                        <tr><th scope="col">Route</th><th scope="col">Miles in {city.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each numbered as route (route.heading)}
                            <tr>
                                <th scope="row">
                                    {@render named(route)}
                                </th>
                                <td>{miles(route.metres)}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
            {#if others.length > 0}
                <h3>{numbered.length > 0 ? 'Other tram lines' : 'Tram lines'}</h3>
                <table>
                    <thead>
                        <tr><th scope="col">Line</th><th scope="col">Miles in {city.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each others as route (route.heading)}
                            <tr>
                                <th scope="row">
                                    {@render named(route)}
                                </th>
                                <td>{miles(route.metres)}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
            {#if city.trains.length > 0}
                <h3>Trains</h3>
                <table>
                    <thead>
                        <tr><th scope="col">Line</th><th scope="col">Miles in {city.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each city.trains as train (train.name)}
                            <tr>
                                <th scope="row">
                                    {#if train.slug === undefined}
                                        {train.name}
                                    {:else}
                                        <a href={resolve('/dev/routes/[slug]', { slug: train.slug })}>{train.name}</a>
                                    {/if}
                                </th>
                                <td>{miles(train.metres)}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
        </section>
    {/if}

    {#if city.streets.length > 0}
        <section>
            <h2>The streets that carried rails</h2>
            <table>
                <thead>
                    <tr><th scope="col">Street</th><th scope="col">Miles</th><th scope="col">What ran</th></tr>
                </thead>
                <tbody>
                    {#each city.streets as street (street.name)}
                        <tr>
                            <th scope="row">{street.name}</th>
                            <td>{miles(street.metres)}</td>
                            <td>{list.format(street.kinds.map((kind) => ran[kind]))}</td>
                        </tr>
                        {#each street.formerly as old (old.name + old.where)}
                            <tr class="formerly">
                                <td colspan="3">{wasCalled(old)}</td>
                            </tr>
                        {/each}
                    {/each}
                </tbody>
            </table>
            <p>
                <small>
                    Streets are given their names of today, and {city.name} is the ground inside its limits of today. Lengths
                    are of the lines as far as they are drawn.
                </small>
            </p>
        </section>
    {/if}

    {#if city.history.length > 0}
        <section>
            <h2>Its story</h2>
            {#each city.history as paragraph (paragraph)}<p>{paragraph}</p>{/each}
        </section>
    {/if}

    {#if city.remnants.length > 0}
        <section>
            <h2>What is left to see</h2>
            {#each city.remnants as remnant (remnant.id)}
                <h3>{remnant.name}</h3>
                {#if remnant.where ?? remnant.at}
                    <p><small>{remnant.where ?? `At the ${remnant.at ?? ''}`}</small></p>
                {/if}
                {#each remnant.text as paragraph (paragraph)}<p>{paragraph}</p>{/each}
            {/each}
        </section>
    {/if}

    {#if city.neighbors.length > 0}
        <section>
            <h2>Where the lines went on to</h2>
            <ul>
                {#each city.neighbors as other (other.slug)}
                    <li><a href={resolve('/dev/cities/[slug]', { slug: other.slug })}>{other.name}</a></li>
                {/each}
            </ul>
        </section>
    {/if}

    <section>
        <h2>One town of many</h2>
        <p>No one town made the East Bay tram territory. The network did, from Richmond to Hayward.</p>
        <p><a href={resolve('/')}>East Bay Trams</a> is a campaign to bring that network back.</p>
    </section>

    {#if city.sources.length > 0}
        <section>
            <h2>Sources</h2>
            <ul>
                {#each city.sources as source (source.url)}
                    <li><a href={source.url}>{source.title}</a></li>
                {/each}
            </ul>
        </section>
    {/if}
</main>

<style>
    /* A street's old name has a row of its own under the street's, so that it is no part of the street's name as a
       screen reader says it with each cell. No rule is drawn between the two rows, and the note sits close under the
       street. */
    tr:has(+ .formerly) > * {
        border-bottom: 0;
        padding-bottom: 0;
    }

    .formerly td {
        padding-top: 0;
    }
</style>
