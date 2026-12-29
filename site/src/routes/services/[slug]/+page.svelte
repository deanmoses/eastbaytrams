<!--
@component
The page of one old service, a tram or a train: where it ran, lit up on the map of the whole network, the
streets it used, its story, the buses on those streets now, the services it met and its sources. Everything on it comes from data, and a
section with no data is left off. docs/history-pages.md plans
it, under "Service pages".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import CellNote from '#lib/blocks/CellNote.svelte';
    import DateInWords from '#lib/blocks/DateInWords.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import Notice from '#lib/blocks/Notice.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import PickMap from '#lib/map/PickMap.svelte';
    import { described, listed } from '#lib/head.ts';
    import { inMiles, inWords, wasCalled } from '#lib/words.ts';
    import { kindOf } from '#lib/sources/sources.ts';
    import type { BusNow, ServiceMet } from '#lib/services/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const service = $derived(data.page);
    /** Whether it is a tram with a number: a reader calls that a route, and any other a line. */
    const numbered = $derived(service.type === 'tram' && service.number !== undefined);

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    const percent = (share: number): string => `${String(Math.round(share * 100))}%`;

    /** "Route 24" at the head of a sentence, and "This line" for a service with no number. */
    const named = $derived(/^\d+$/v.test(service.number ?? '') ? `Route ${service.number ?? ''}` : 'This line');

    /** What a reader calls the service, in a sentence. */
    const thing = $derived(numbered ? 'route' : 'line');
    const shared = $derived(service.met.filter((other) => other.how === 'shared'));
    const crossed = $derived(service.met.filter((other) => other.how === 'crossed'));
    const train = $derived(service.type === 'train');
    /** Who the description says ran: a numbered tram, a train by its heading, or a tram with no number. */
    const subject = $derived.by(() => {
        if (numbered) return `${named} of the Key System`;
        return train ? `The trains of ${service.heading.replace(/^The/v, 'the')}` : named;
    });
    /** The towns in a few words: "Richmond to Hayward" for a service through many. */
    const where = $derived(
        service.towns.length > 3
            ? `from ${service.towns[0] ?? ''} to ${service.towns.at(-1) ?? ''}`
            : `in ${list.format(service.towns)}`,
    );
    /** What a search result says: who ran where, with as many of the streets as fit, and what the page holds. */
    const description = $derived.by(() => {
        const start = `${subject} ran${service.towns.length > 0 ? ` ${where}` : ''}`;
        const streets = service.streets.map((street) => street.name);
        const last = 'Its map, streets, dates and the buses there now.';
        // What is left for the streets of the 160 characters a search result shows, with ", along " and the stops.
        const room = 160 - start.length - last.length - 10;
        const ran = streets.length > 0 ? `${start}, along ${listed(streets, room, 'streets')}.` : `${start}.`;
        return described([ran, last]);
    });
    /** What the key under the map calls the page's own service. */
    const inKey = $derived(train ? 'This line' : named);

    /** The years it ran, for the line under the title. The days are in the table lower down, with their sources. */
    const years = $derived.by(() => {
        const [from, to] = service.span.map((fact) => fact.date.slice(0, 4));
        if (from === undefined) return undefined;
        if (to !== undefined) return `${from} \u{2013} ${to}`;
        return `${service.span[0]?.label.includes('losed') === true ? 'Until' : 'From'} ${from}`;
    });
    /** The page's name as the subject of its opening sentence: one with a comma in it closes with another. */
    const opening = $derived(service.heading.includes(',') ? `${service.heading},` : service.heading);
    /** Where it ran from and to. A service can branch or be drawn in part, so it may have one end or three. */
    const between = $derived.by(() => {
        if (service.ends.length === 2) return ` between ${list.format(service.ends)}`;
        return service.ends.length > 0 ? ` to ${list.format(service.ends)}` : '';
    });
    /** Only a train's running along streets is drawn: not its piers or its own right of way. */
    const length = $derived(
        service.metres > 0
            ? ` for ${inMiles(service.metres)} miles${service.drawn === 'part' || train ? ', as far as it is drawn,' : ''}`
            : '',
    );
    /** The company in the middle of a sentence, and the year it is the company of, where the data gives one. */
    const company = $derived(service.company.replace(/^The /v, 'the ').replace(/, in \d{4}$/v, ''));
    const companyYear = $derived(/, (?<year>in \d{4})$/v.exec(service.company)?.groups?.['year']);
    /** What follows a town in the opening sentence: a comma, "and", or the full stop. */
    function after(at: number): string {
        const left = service.towns.length - 1 - at;
        if (left === 0) return '.';
        if (left > 1) return ', ';
        return service.towns.length > 2 ? ', and ' : ' and ';
    }

    const names = $derived(
        list.format(
            service.otherNames.map(({ name, from }) => (from === undefined ? name : `${name}, from ${inWords(from)}`)),
        ),
    );

    /** The numbered trams on a street, in words: none of them shared a train's rails. */
    function sharing(numbers: string[]): string {
        if (numbers.length > 0) return `${numbers.length > 1 ? 'Routes' : 'Route'} ${list.format(numbers)}`;
        return train ? 'None' : 'No other route';
    }

    /** Where a bus runs along the service: "Dwight Way from 7th Street to Shattuck Avenue". */
    function along(bus: BusNow): string {
        return list.format(
            bus.stretches.map(({ street, from, to }) =>
                from === undefined || to === undefined || from === to ? street : `${street} from ${from} to ${to}`,
            ),
        );
    }
</script>

<PageHead
    kind="article"
    title={service.heading}
    {description}
    trail={[
        { name: 'East Bay Historic Rail Network', path: resolve('/history') },
        { name: 'Tram and train lines', path: resolve('/services') },
    ]}
    photo={data.photos[0]}
/>

{#snippet other(met: ServiceMet)}
    <a href={resolve('/services/[slug]', { slug: met.slug })}>{met.heading}</a>
{/snippet}

<main>
    <PageTitle
        title={service.heading}
        under={years}
        above={[
            { href: resolve('/history'), text: 'East Bay Historic Rail Network' },
            { href: resolve('/services'), text: 'Tram and train lines' },
        ]}
    >
        <p class="lead">
            {#if service.stub}Rails lay here{:else}{opening} was a {train ? 'train' : 'tram'}
                {thing} that ran{/if}{length}{between}{service.towns.length > 0 ? ' through' : '.'}
            {#each service.towns as town, at (town)}
                {#if data.towns[town] === undefined}{town}{:else}<a
                        href={resolve('/towns/[slug]', { slug: data.towns[town] })}
                    >
                        {town}
                    </a>{/if}{after(at)}
            {/each}
            {service.stub ? 'The rails were owned by' : 'It was run by'}
            {#if data.companyPage === undefined}{company}{:else}<a
                    href={resolve('/companies/[slug]', { slug: data.companyPage })}
                >
                    {company}
                </a>{/if}{companyYear === undefined ? '' : ` ${companyYear}`}.
            {#if service.otherNames.length > 0}Also known as {names}.{/if}
        </p>
    </PageTitle>

    {#if service.stub}
        <Notice label="Provisional article">
            We know rails lay here, but not what service ran on them. No route number or name nor service dates have
            been found yet.
        </Notice>
    {/if}

    {#if data.map}
        <MapFigure>
            <PickMap
                map={data.map}
                strong
                lit={service.lit}
                subject={inKey}
                alt="{service.heading}, lit up on a map of the historic tram and train lines around it."
            />
        </MapFigure>
    {/if}

    <Photographs photos={data.photos} />

    {#if service.history.length > 0}
        <section>
            <h2>Its story</h2>
            {#each service.history as paragraph (paragraph)}<p>{paragraph}</p>{/each}
        </section>
    {/if}

    {#if service.events.length > 0}
        <section>
            <h2>Opened and closed</h2>
            <table>
                <thead>
                    <tr><th scope="col">Date</th><th scope="col">What</th><th scope="col">Where</th></tr>
                </thead>
                <tbody>
                    {#each service.events as event (event.what + event.date + event.part)}
                        <tr>
                            <th scope="row"><DateInWords date={event.date} words={event.when} /></th>
                            <td>
                                {event.did}{event.earlier ? `, before this ${thing}` : ''}
                            </td>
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

    {#if service.streets.length > 0}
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
                    {#each service.streets as street (street.name)}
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

    {#if service.covered !== undefined}
        <section>
            <h2>Buses on these streets now</h2>
            {#if service.buses.length > 0}
                <ul class="buses" role="list">
                    {#each service.buses as bus (bus.route)}
                        <li>
                            <b>{bus.operator} {bus.route}</b>{bus.name === '' || bus.name === bus.route
                                ? ''
                                : `, ${bus.name}`}. It runs along {along(bus)}:
                            {percent(bus.share)} of the old {thing}.
                        </li>
                    {/each}
                </ul>
                {#if service.covered < 0.995}
                    <p>
                        An all-day bus runs along {percent(service.covered)} of the old {thing}. The rest has none.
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

    {#if service.caveat !== undefined}
        <section>
            <h2>What is not certain</h2>
            <p>{service.caveat}</p>
        </section>
    {/if}

    {#if service.met.length > 0}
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

    {#if service.sources.length > 0 || service.storySources.length > 0}
        <section>
            <h2>Sources</h2>
            <ul>
                {#each service.storySources as source (source.url)}
                    <li><a href={source.url}>{source.title}</a></li>
                {/each}
                {#each service.sources as source (source.url)}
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
