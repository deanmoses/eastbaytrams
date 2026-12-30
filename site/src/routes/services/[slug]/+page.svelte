<!--
@component
The page of one historic service, a tram or a train: where it ran, lit up on the map of the whole network, the
streets it used with the buses on them now, its story and its sources. Everything on it comes from data, and a
section with no data is left off.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import DateInWords from '#lib/blocks/DateInWords.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import NoteMarks from '#lib/blocks/NoteMarks.svelte';
    import Notes from '#lib/blocks/Notes.svelte';
    import Notice from '#lib/blocks/Notice.svelte';
    import Passages from '#lib/blocks/Passages.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import SmallPrint from '#lib/blocks/SmallPrint.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { described, listed } from '#lib/head.ts';
    import { inMiles, inWords, routeNamed, wasCalled } from '#lib/words.ts';
    import { busesInWords } from '#lib/services/buses.ts';
    import type { StreetRidden } from '#lib/services/types.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const service = $derived(data.page);
    /** Whether it is a tram with a number: a reader calls that a route, and any other a line. */
    const numbered = $derived(service.type === 'tram' && service.number !== undefined);

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });

    const named = $derived(routeNamed(service.number));

    /** What a reader calls the service, in a sentence. */
    const thing = $derived(numbered ? 'route' : 'line');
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
    /** What follows a town in the opening sentence: a comma, "and", or the full stop. */
    function after(at: number): string {
        const left = service.towns.length - 1 - at;
        if (left === 0) return '.';
        if (left > 1) return ', ';
        return service.towns.length > 2 ? ', and ' : ' and ';
    }

    const names = $derived(
        list.format(
            service.otherNames.map(({ name, from }) => (from === undefined ? name : `${name} (from ${inWords(from)})`)),
        ),
    );

    /** The page of each numbered tram this one met, by its number. */
    const pageOf = $derived(
        new Map(service.met.flatMap((other) => (other.number === undefined ? [] : [[other.number, other.slug]]))),
    );
    /** The numbered trams on a street, each with its page and what follows it in a list: a comma, "and", or nothing. */
    function sharing(numbers: string[]): { number: string; slug: string | undefined; joiner: string }[] {
        const and = numbers.length > 2 ? ', and ' : ' and ';
        return numbers.map((number, at) => {
            const left = numbers.length - 1 - at;
            const inside = left > 1 ? ', ' : and;
            return { number, slug: pageOf.get(number), joiner: left === 0 ? '' : inside };
        });
    }
    /**
     * What is not read outright from a source that names the street: the rails in it, or that the service rode
     * them. Nothing where both are.
     */
    function unsure(street: StreetRidden): string {
        const how = { guessed: 'a guess', inferred: 'inferred' };
        if (street.rails !== undefined) return `Rails ${how[street.rails]}`;
        return street.rode === undefined ? '' : `${thing.charAt(0).toUpperCase()}${thing.slice(1)} ${how[street.rode]}`;
    }
    /** Whether any street was shared: the column is left off where none was. */
    const anyShared = $derived(service.streets.some((street) => street.shared.length > 0));

    const busWords = $derived(busesInWords(service.buses, service.streets));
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
            {#each data.ranBy as ran, at (ran.company)}
                {at > 0 ? ' and ' : ''}
                {#if ran.slug === undefined}{ran.name}{:else}<a href={resolve('/companies/[slug]', { slug: ran.slug })}>
                        {ran.name}
                    </a>{/if}{ran.when === undefined ? '' : ` ${ran.when}`}{at === data.ranBy.length - 1 ? '.' : ''}
            {/each}
            {#if service.otherNames.length > 0}Also known as {names}.{/if}
        </p>
    </PageTitle>

    {#if service.stub}
        <Notice label="Provisional article">
            We know rails lay here, but not yet which route ran on them.
            {#if years !== undefined}The dates on this page are those of the rails.{/if}
        </Notice>
    {/if}

    {#if data.map}
        <MapFigure>
            <StillPickMap map={data.map} />
        </MapFigure>
    {/if}

    <Photographs photos={data.photos} />

    {#if service.history.length > 0}
        <section>
            <h2>Its story</h2>
            {#each service.history as paragraph, at (at)}<p><Passages passages={paragraph} /></p>{/each}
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
                                {event.part.charAt(0).toUpperCase() + event.part.slice(1)}<NoteMarks
                                    marks={event.marks}
                                />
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
            {#if service.covered !== undefined}
                <p class="buses">
                    {#if busWords === undefined}
                        No all-day bus follows these streets today.
                    {:else}
                        {busWords}
                    {/if}
                </p>
                <SmallPrint>{data.credit}</SmallPrint>
            {/if}
            <table>
                <thead>
                    <tr>
                        <th scope="col">Street</th>
                        {#if anyShared}
                            <th scope="col">{train ? 'Tram routes on the street' : 'Shared with'}</th>
                        {/if}
                        <th scope="col">Known from</th>
                    </tr>
                </thead>
                <tbody>
                    {#each service.streets as street (street.name)}
                        <tr>
                            <th scope="row">{street.name}</th>
                            {#if anyShared}
                                <td>
                                    {#if street.shared.length > 0}
                                        {street.shared.length > 1 ? 'Routes' : 'Route'}
                                        {#each sharing(street.shared) as { number, slug, joiner } (number)}
                                            {#if slug === undefined}{number}{:else}<a
                                                    href={resolve('/services/[slug]', { slug })}
                                                >
                                                    {number}
                                                </a>{/if}{joiner}
                                        {/each}
                                    {/if}
                                </td>
                            {/if}
                            <td>
                                {unsure(street)}<NoteMarks marks={street.marks} />
                            </td>
                        </tr>
                        {#each street.formerly as old (old.name + old.town + old.where)}
                            <tr class="formerly">
                                <td colspan={anyShared ? 3 : 2}>{wasCalled(old)}</td>
                            </tr>
                        {/each}
                    {/each}
                </tbody>
            </table>
        </section>
    {/if}

    {#if service.caveat !== undefined}
        <section>
            <h2>What is not certain</h2>
            <p><Passages passages={service.caveat} /></p>
        </section>
    {/if}

    {#if service.notes.length > 0 || service.storySources.length > 0}
        <section>
            <h2>Sources</h2>
            {#if service.notes.length > 0}<Notes notes={service.notes} />{/if}
            {#if service.storySources.length > 0}
                <p>Its story also rests on:</p>
                <ul>
                    {#each service.storySources as source (source.url)}
                        <li><a href={source.url}>{source.title}</a></li>
                    {/each}
                </ul>
            {/if}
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

    /* The credit of the bus data sits close under the sentence it is for. */
    .buses {
        margin-bottom: 0;
    }

    section {
        --small-print-top: 0;
    }
</style>
