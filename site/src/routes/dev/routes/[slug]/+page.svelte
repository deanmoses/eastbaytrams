<!--
@component
The page of one old tram route: where it ran, lit up on the map of the whole network, the streets it used, its
story, the buses on those streets now, the routes it met and its sources. Everything on it comes from data, and a
section with no data is left off. A development page for now: the build leaves it out. docs/history-pages.md plans
it, under "Route pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import { inMiles, inWords } from '#lib/routes/routes.ts';
    import type { BusNow, RouteMet } from '#lib/routes/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const route = $derived(data.page);

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    const percent = (share: number): string => `${String(Math.round(share * 100))}%`;

    /** "Route 24" at the head of a sentence, and "This line" for a route with no number. */
    const named = $derived(/^\d+$/v.test(route.route) ? `Route ${route.route}` : 'This line');
    const kinds = { period: 'A record of the time.', secondary: 'A later history.', web: 'A website.' };

    /** What the page is about, in a sentence: a numbered route, or a line that had no number. */
    const thing = $derived(route.kind === 'route' ? 'route' : 'line');
    const shared = $derived(route.met.filter((other) => other.how === 'shared'));
    const crossed = $derived(route.met.filter((other) => other.how === 'crossed'));
    const description = $derived(
        `${named}${route.kind === 'route' ? ' of the Key System' : ''} ran along ${list.format(route.streets.map((street) => street.name))}` +
            `${route.towns.length > 0 ? ` in ${list.format(route.towns)}` : ''}. Its map, its streets and the bus there now.`,
    );

    /** Where a bus runs along the route: "Dwight Way from 7th Street to Shattuck Avenue". */
    function along(bus: BusNow): string {
        return list.format(
            bus.stretches.map(({ street, from, to }) =>
                from === undefined || to === undefined || from === to ? street : `${street} from ${from} to ${to}`,
            ),
        );
    }
</script>

<svelte:head>
    <title>{route.heading} · East Bay Trams</title>
    <meta name="description" content={description} />
</svelte:head>

{#snippet other(met: RouteMet)}
    <a href={resolve('/dev/routes/[slug]', { slug: met.slug })}>{met.heading}</a>
{/snippet}

<main>
    <PageTitle title={route.heading} above={{ href: resolve('/dev/routes'), text: 'The tram routes' }}>
        <dl>
            {#if route.ends.length > 0}
                <div>
                    <dt>{route.ends.length === 2 ? 'Ran between' : 'Ended at'}</dt>
                    <dd>{list.format(route.ends)}</dd>
                </div>
            {/if}
            {#if route.towns.length > 0}
                <div>
                    <dt>Through</dt>
                    <dd>
                        {#each route.towns as town, index (town)}
                            {index === 0 ? '' : ', '}
                            {#if data.cities[town] === undefined}
                                {town}
                            {:else}
                                <a href={resolve('/dev/cities/[slug]', { slug: data.cities[town] })}>{town}</a>
                            {/if}
                        {/each}
                    </dd>
                </div>
            {/if}
            {#if route.metres > 0}
                <div>
                    <dt>Length</dt>
                    <dd>{inMiles(route.metres)} miles{route.drawn === 'part' ? ', as far as it is drawn' : ''}</dd>
                </div>
            {/if}
            <div>
                <dt>Run by</dt>
                <dd>{route.company}</dd>
            </div>
            {#each route.span as fact (fact.label)}
                <div>
                    <dt>{fact.label}</dt>
                    <dd>{fact.when}</dd>
                </div>
            {/each}
            {#if route.otherNames.length > 0}
                <div>
                    <dt>Also known as</dt>
                    <dd>
                        {list.format(
                            route.otherNames.map(({ name, from }) =>
                                from === undefined ? name : `${name}, from ${inWords(from)}`,
                            ),
                        )}
                    </dd>
                </div>
            {/if}
        </dl>
    </PageTitle>

    {#if route.frame}
        <figure class="map">
            <NetworkMap
                network={data.network}
                water={data.water}
                frame={route.frame}
                lit={route.lit}
                labels={[...data.towns, ...route.labels]}
                alt="{route.heading}, lit up on a map of the old tram and train lines around it."
            />
            <figcaption>
                {named} in red. The paler lines are the East Bay&rsquo;s other trams and, in green, its trains.
            </figcaption>
        </figure>
    {/if}

    {#if route.streets.length > 0}
        <section>
            <h2>Along the line</h2>
            <table>
                <thead>
                    <tr><th>Street</th><th>Miles</th><th>Shared with</th></tr>
                </thead>
                <tbody>
                    {#each route.streets as street (street.name)}
                        <tr>
                            <th scope="row">
                                {street.name}
                                {#each street.formerly as old (old.name + old.town + old.where)}
                                    <small>
                                        Was {old.name}{old.until === undefined ? '' : ` ${old.until}`}{old.where ===
                                        'not stated'
                                            ? ''
                                            : `: ${old.where}`}.
                                    </small>
                                {/each}
                            </th>
                            <td>{inMiles(street.metres)}</td>
                            <td>
                                {street.shared.length > 0
                                    ? `${street.shared.length > 1 ? 'Routes' : 'Route'} ${list.format(street.shared)}`
                                    : 'No other route'}
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
            <p><small>Streets are given their names of today.</small></p>
        </section>
    {/if}

    {#if route.events.length > 0}
        <section>
            <h2>Opened and closed</h2>
            <table>
                <thead>
                    <tr><th>Date</th><th>What</th><th>Where</th></tr>
                </thead>
                <tbody>
                    {#each route.events as event (event.what + event.date + event.part)}
                        <tr>
                            <th scope="row">{event.when}</th>
                            <td>{event.did}</td>
                            <td>
                                {event.part.charAt(0).toUpperCase() + event.part.slice(1)}
                                {#if event.cited !== undefined && event.link !== undefined}
                                    <small><a href={event.link}>{event.cited}</a></small>
                                {/if}
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </section>
    {/if}

    {#if route.history.length > 0}
        <section>
            <h2>Its story</h2>
            {#each route.history as paragraph (paragraph)}<p>{paragraph}</p>{/each}
        </section>
    {/if}

    {#if route.covered !== undefined}
        <section>
            <h2>The bus on these streets now</h2>
            {#if route.buses.length > 0}
                <ul class="buses">
                    {#each route.buses as bus (bus.route)}
                        <li>
                            <b>{bus.operator} {bus.route}</b>{bus.name === '' || bus.name === bus.route
                                ? ''
                                : `, ${bus.name}`}. It runs along {along(bus)}:
                            {percent(bus.share)} of the old {thing}.
                        </li>
                    {/each}
                </ul>
                {#if route.covered < 0.995}
                    <p>
                        An all-day bus runs along {percent(route.covered)} of the old {thing}. The rest has none.
                    </p>
                {:else}
                    <p>An all-day bus runs along the whole of the old {thing}.</p>
                {/if}
            {:else}
                <p>No all-day bus follows these streets today.</p>
            {/if}
            <p><small>{data.credit} Buses of other operators are not counted.</small></p>
        </section>
    {/if}

    {#if route.caveat !== undefined}
        <section>
            <h2>What is not certain</h2>
            <p>{route.caveat}</p>
        </section>
    {/if}

    {#if route.met.length > 0}
        <section>
            <h2>The lines it met</h2>
            {#if shared.length > 0}
                <h3>Shared a street with</h3>
                <ul>
                    {#each shared as met (met.route)}<li>{@render other(met)}</li>{/each}
                </ul>
            {/if}
            {#if crossed.length > 0}
                <h3>{shared.length > 0 ? 'Crossed or met' : 'Crossed or met, sharing no street'}</h3>
                <ul>
                    {#each crossed as met (met.route)}<li>{@render other(met)}</li>{/each}
                </ul>
            {/if}
        </section>
    {/if}

    <section>
        <h2>One line of many</h2>
        <p>No one line made the East Bay tram territory. The network did.</p>
        <p><a href={resolve('/')}>East Bay Trams</a> is a campaign to bring that network back.</p>
    </section>

    {#if route.sources.length > 0}
        <section>
            <h2>Sources</h2>
            <ul>
                {#each route.sources as source (source.url)}
                    <li>
                        <a href={source.url}>{source.title}</a>, {source.maker}.
                        {kinds[source.strength]}
                        {#if source.shows !== undefined}Shows the lines of {inWords(source.shows)}.{/if}
                    </li>
                {/each}
            </ul>
        </section>
    {/if}
</main>

<style>
    /* The facts at a glance: a ruled list, the name of each fact beside it. */
    dl {
        margin: var(--space-l) 0 0;
        border-top: 2px solid var(--green);
        text-align: start;
    }

    dl div {
        display: flex;
        flex-wrap: wrap;
        gap: 0 var(--space-m);
        padding: var(--space-xs) 0;
        border-bottom: 1px solid var(--khaki);
    }

    dt {
        flex: 0 0 9rem;
        font-family: var(--display);
        font-weight: 700;
        letter-spacing: var(--tracking-display);
        color: var(--brick);
    }

    dd {
        flex: 1 1 12rem;
        margin: 0;
    }

    /* The map runs wider than the text. */
    .map {
        max-width: var(--measure-wide);
        margin-top: var(--space-xl);
    }

    .map figcaption {
        max-width: var(--measure);
        margin-inline: auto;
    }

    /* A note under a table cell's own words: an old street name, or where a date was read. */
    td small,
    th small {
        display: block;
        font-weight: 400;
    }

    .buses {
        padding: 0;
        list-style: none;
    }

    .buses b {
        font-family: var(--display);
        letter-spacing: var(--tracking-display);
        color: var(--brick);
    }
</style>
