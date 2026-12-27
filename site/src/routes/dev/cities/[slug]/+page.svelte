<!--
@component
The page of one city: whether trams ran there and when, its lines lit up on the map of the whole network, the routes
and trains that ran there, its streets that carried rails, its story, what is left to see, the cities next to it and
its sources. Everything on it comes from data, and a section with no data is left off. A development page for now: the
build leaves it out. docs/history-pages.md plans it, under "City pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import { inMiles } from '#lib/routes/routes.ts';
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
            ? `Yes. Trams ran along ${inMiles(city.metres.tram)} miles of ${city.name}\u{2019}s streets.`
            : `No tram line is drawn inside ${city.name}\u{2019}s limits of today.`,
    );
    const description = $derived(
        `Were there trams in ${city.name}? ${answer} The map, the routes, the streets and what is left to see.`,
    );
</script>

<svelte:head>
    <title>{city.heading} · East Bay Trams</title>
    <meta name="description" content={description} />
</svelte:head>

<main>
    <PageTitle title={city.heading} above={{ href: resolve('/dev/cities'), text: 'The tram towns' }}>
        <p>{answer}</p>
        <dl>
            {#if city.first}
                <div>
                    <dt>First tram</dt>
                    <dd>{city.first.when}</dd>
                </div>
            {/if}
            {#if city.last}
                <div>
                    <dt>Last tram</dt>
                    <dd>{city.last.when}</dd>
                </div>
            {/if}
            {#if numbered.length > 0}
                <div>
                    <dt>Routes in 1932</dt>
                    <dd>{numbered.length}</dd>
                </div>
            {/if}
            {#if city.metres.tram > 0}
                <div>
                    <dt>Tram streets</dt>
                    <dd>{inMiles(city.metres.tram)} miles</dd>
                </div>
            {/if}
            {#if city.metres.train > 0}
                <div>
                    <dt>Train streets</dt>
                    <dd>{inMiles(city.metres.train)} miles</dd>
                </div>
            {/if}
        </dl>
    </PageTitle>

    {#if city.frame}
        <figure class="map">
            <NetworkMap
                network={data.network}
                water={data.water}
                frame={city.frame}
                lit={city.lit}
                labels={[...data.towns, ...city.labels]}
                alt="The old tram and train lines of {city.name}, lit up on a map of the lines around them."
            />
            <figcaption>
                The lines inside {city.name}&rsquo;s limits of today: trams in red and trains in green. The paler lines
                are the rest of the East Bay&rsquo;s network.
            </figcaption>
        </figure>
    {/if}

    {#if city.first !== undefined || city.last !== undefined}
        <section>
            <h2>First and last</h2>
            <table>
                <thead>
                    <tr><th>Date</th><th>What</th></tr>
                </thead>
                <tbody>
                    {#each [city.first, city.last] as event (event?.date)}
                        {#if event}
                            <tr>
                                <th scope="row">{event.when.charAt(0).toUpperCase() + event.when.slice(1)}</th>
                                <td>
                                    {event.what}
                                    <small><a href={event.source.url}>{event.source.title}</a></small>
                                </td>
                            </tr>
                        {/if}
                    {/each}
                </tbody>
            </table>
        </section>
    {/if}

    {#if city.routes.length > 0 || city.trains.length > 0}
        <section>
            <h2>The lines that ran here</h2>
            {#if numbered.length > 0}
                <h3>Tram routes of 1932</h3>
                <table>
                    <thead>
                        <tr><th>Route</th><th>Miles in {city.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each numbered as route (route.heading)}
                            <tr>
                                <th scope="row">
                                    <a href={resolve('/dev/routes/[slug]', { slug: route.slug ?? '' })}>
                                        {route.heading}
                                    </a>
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
                        <tr><th>Line</th><th>Miles in {city.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each others as route (route.heading)}
                            <tr>
                                <th scope="row">
                                    {#if route.slug === undefined}
                                        {route.heading}
                                    {:else}
                                        <a href={resolve('/dev/routes/[slug]', { slug: route.slug })}>
                                            {route.heading}
                                        </a>
                                    {/if}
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
                        <tr><th>Line</th><th>Miles in {city.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each city.trains as train (train.name)}
                            <tr>
                                <th scope="row">{train.name}</th>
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
                    <tr><th>Street</th><th>Miles</th><th>What ran</th></tr>
                </thead>
                <tbody>
                    {#each city.streets as street (street.name)}
                        <tr>
                            <th scope="row">
                                {street.name}
                                {#each street.formerly as old (old.name + old.where)}
                                    <small>
                                        Was {old.name}{old.until === undefined ? '' : ` ${old.until}`}{old.where ===
                                        'not stated'
                                            ? ''
                                            : `: ${old.where}`}.
                                    </small>
                                {/each}
                            </th>
                            <td>{miles(street.metres)}</td>
                            <td>{list.format(street.kinds.map((kind) => ran[kind]))}</td>
                        </tr>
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
</style>
