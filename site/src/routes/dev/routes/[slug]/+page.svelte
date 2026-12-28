<!--
@component
The page of one old tram route, tram line or train line: where it ran, lit up on the map of the whole network, the
streets it used, its story, the buses on those streets now, the routes it met and its sources. Everything on it comes from data, and a
section with no data is left off. A development page for now: the build leaves it out. docs/history-pages.md plans
it, under "Route pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import CellNote from '#lib/blocks/CellNote.svelte';
    import DateInWords from '#lib/blocks/DateInWords.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { inMiles, inWords, wasCalled } from '#lib/routes/routes.ts';
    import { kindOf } from '#lib/routes/sources.ts';
    import type { BusNow, RouteMet } from '#lib/routes/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const route = $derived(data.page);
    /** The photographs, with the one picked to lead the page first. */
    const photos = $derived([...(data.photos.lead === undefined ? [] : [data.photos.lead]), ...data.photos.rest]);

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    const percent = (share: number): string => `${String(Math.round(share * 100))}%`;

    /** "Route 24" at the head of a sentence, and "This line" for a route with no number. */
    const named = $derived(/^\d+$/v.test(route.route) ? `Route ${route.route}` : 'This line');

    /** What the page is about, in a sentence: a numbered route, or a line that had no number. */
    const thing = $derived(route.kind === 'route' ? 'route' : 'line');
    const shared = $derived(route.met.filter((other) => other.how === 'shared'));
    const crossed = $derived(route.met.filter((other) => other.how === 'crossed'));
    const train = $derived(route.kind === 'train');
    /** Who the description says ran: a numbered route, a train line by its heading, or a line with no number. */
    const subject = $derived.by(() => {
        if (route.kind === 'route') return `${named} of the Key System`;
        return train ? `The trains of ${route.heading.replace(/^The/v, 'the')}` : named;
    });
    const description = $derived(
        `${subject} ran along ${list.format(route.streets.map((street) => street.name))}` +
            `${route.towns.length > 0 ? ` in ${list.format(route.towns)}` : ''}. Its map, its streets and the bus there now.`,
    );
    /** What the key under the map calls the page's own line. */
    const inKey = $derived(train ? 'This line' : named);

    /** The years it ran, for the line under the title. The days are in the table lower down, with their sources. */
    const years = $derived.by(() => {
        const [from, to] = route.span.map((fact) => fact.date.slice(0, 4));
        if (from === undefined) return undefined;
        if (to !== undefined) return `${from} \u{2013} ${to}`;
        return `${route.span[0]?.label.includes('losed') === true ? 'Until' : 'From'} ${from}`;
    });
    /** The page's name as the subject of its opening sentence: one with a comma in it closes with another. */
    const opening = $derived(route.heading.includes(',') ? `${route.heading},` : route.heading);
    /** Where it ran from and to. A route can branch or be drawn in part, so it may have one end or three. */
    const between = $derived.by(() => {
        if (route.ends.length === 2) return ` between ${list.format(route.ends)}`;
        return route.ends.length > 0 ? ` to ${list.format(route.ends)}` : '';
    });
    /** Only a train's running along streets is drawn: not its piers or its own right of way. */
    const length = $derived(
        route.metres > 0
            ? ` for ${inMiles(route.metres)} miles${route.drawn === 'part' || train ? ', as far as it is drawn,' : ''}`
            : '',
    );
    /** The company in the middle of a sentence, and the year it is the company of, where the data gives one. */
    const company = $derived(route.company.replace(/^The /v, 'the ').replace(/, in \d{4}$/v, ''));
    const companyYear = $derived(/, (?<year>in \d{4})$/v.exec(route.company)?.groups?.['year']);
    /** What follows a town in the opening sentence: a comma, "and", or the full stop. */
    function after(at: number): string {
        const left = route.towns.length - 1 - at;
        if (left === 0) return '.';
        if (left > 1) return ', ';
        return route.towns.length > 2 ? ', and ' : ' and ';
    }

    const names = $derived(
        list.format(
            route.otherNames.map(({ name, from }) => (from === undefined ? name : `${name}, from ${inWords(from)}`)),
        ),
    );

    /** The numbered routes on a street, in words: none of them shared a train's rails. */
    function sharing(routes: string[]): string {
        if (routes.length > 0) return `${routes.length > 1 ? 'Routes' : 'Route'} ${list.format(routes)}`;
        return train ? 'None' : 'No other route';
    }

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
    <PageTitle
        title={route.heading}
        under={years}
        above={{ href: resolve('/dev/routes'), text: 'The tram and train lines' }}
    >
        <p class="lead">
            {opening} was a {train ? 'train' : 'tram'}
            {thing} that ran{length}{between}{route.towns.length > 0 ? ' through' : '.'}
            {#each route.towns as town, at (town)}
                {#if data.cities[town] === undefined}{town}{:else}<a
                        href={resolve('/dev/cities/[slug]', { slug: data.cities[town] })}
                    >
                        {town}
                    </a>{/if}{after(at)}
            {/each}
            It was run by
            {#if data.system === undefined}{company}{:else}<a
                    href={resolve('/dev/systems/[slug]', { slug: data.system })}
                >
                    {company}
                </a>{/if}{companyYear === undefined ? '' : ` ${companyYear}`}.
            {#if route.otherNames.length > 0}Also known as {names}.{/if}
        </p>
    </PageTitle>

    {#if data.map}
        <MapFigure>
            <PickMap
                map={data.map}
                strong
                lit={route.lit}
                subject={inKey}
                alt="{route.heading}, lit up on a map of the old tram and train lines around it."
            />
        </MapFigure>
    {/if}

    {#if photos.length > 0}
        <section class="photographs" aria-label="Photographs">
            <Photographs {photos} />
        </section>
    {/if}

    {#if route.history.length > 0}
        <section>
            <h2>Its story</h2>
            {#each route.history as paragraph (paragraph)}<p>{paragraph}</p>{/each}
        </section>
    {/if}

    {#if route.events.length > 0}
        <section>
            <h2>Opened and closed</h2>
            <table>
                <thead>
                    <tr><th scope="col">Date</th><th scope="col">What</th><th scope="col">Where</th></tr>
                </thead>
                <tbody>
                    {#each route.events as event (event.what + event.date + event.part)}
                        <tr>
                            <th scope="row"><DateInWords date={event.date} words={event.when} /></th>
                            <td>{event.did}</td>
                            <td>
                                {event.part.charAt(0).toUpperCase() + event.part.slice(1)}
                                {#if event.cited !== undefined && event.link !== undefined}
                                    <CellNote><a href={event.link}>{event.cited}</a></CellNote>
                                {/if}
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </section>
    {/if}

    {#if route.streets.length > 0}
        <section>
            <h2>Along the line</h2>
            <table>
                <thead>
                    <tr>
                        <th scope="col">Street</th><th scope="col">Miles</th><th scope="col">
                            {train ? 'Tram routes on the street' : 'Shared with'}
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {#each route.streets as street (street.name)}
                        <tr>
                            <th scope="row">{street.name}</th>
                            <td>{inMiles(street.metres)}</td>
                            <td>
                                {sharing(street.shared)}
                            </td>
                        </tr>
                        {#each street.formerly as old (old.name + old.town + old.where)}
                            <tr class="formerly">
                                <td colspan="3">{wasCalled(old)}</td>
                            </tr>
                        {/each}
                    {/each}
                </tbody>
            </table>
            <p><small>Streets are given their names of today.</small></p>
        </section>
    {/if}

    {#if route.covered !== undefined}
        <section>
            <h2>Buses on these streets now</h2>
            {#if route.buses.length > 0}
                <ul class="buses" role="list">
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
                    {#each shared as met (met.slug)}<li>{@render other(met)}</li>{/each}
                </ul>
            {/if}
            {#if crossed.length > 0}
                <h3>{shared.length > 0 ? 'Crossed or met' : 'Crossed or met, sharing no street'}</h3>
                <ul>
                    {#each crossed as met (met.slug)}<li>{@render other(met)}</li>{/each}
                </ul>
            {/if}
        </section>
    {/if}

    <section>
        <h2>One line of many</h2>
        <p>No one line made the East Bay tram territory. The network did.</p>
        <p><a href={resolve('/')}>East Bay Trams</a> is a campaign to bring that network back.</p>
    </section>

    {#if route.sources.length > 0 || route.storySources.length > 0}
        <section>
            <h2>Sources</h2>
            <ul>
                {#each route.storySources as source (source.url)}
                    <li><a href={source.url}>{source.title}</a></li>
                {/each}
                {#each route.sources as source (source.url)}
                    <li>
                        <a href={source.url}>{source.title}</a>, {source.creator}{#if source.isPartOf !== undefined}, in {source.isPartOf}{/if}.
                        {kindOf(source)}
                        {#if source.temporal !== undefined}Shows the lines of <DateInWords
                                date={source.temporal}
                            />.{/if}
                    </li>
                {/each}
            </ul>
        </section>
    {/if}
</main>

<style>
    /* The photographs run wider than the text. */
    .photographs {
        max-width: 48rem;
        margin-top: var(--space-xl);
    }

    /* The page's opening sentence, larger than the text under it. */
    .lead {
        font-size: var(--size-lead);
        line-height: var(--leading-display);
    }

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
