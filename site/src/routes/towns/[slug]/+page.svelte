<!--
@component
The page of one town: whether trams ran there and when, its lines lit up on the map of the whole network, the services
and trains that ran there, its streets that carried rails, its story, the towns next to it and
its sources. Everything on it comes from data, and a section with no data is left off.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import DateInWords from '#lib/blocks/DateInWords.svelte';
    import Facts, { type Fact } from '#lib/blocks/Facts.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import SmallPrint from '#lib/blocks/SmallPrint.svelte';
    import Notes from '#lib/blocks/Notes.svelte';
    import NoteMarks from '#lib/blocks/NoteMarks.svelte';
    import Passages from '#lib/blocks/Passages.svelte';
    import Works from '#lib/blocks/Works.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import type { TramHere } from '#lib/towns/types.ts';
    import StillPickMap from '#lib/map/StillPickMap.svelte';
    import { described, townTitle } from '#lib/head.ts';
    import { inMiles, wasCalled } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    const town = $derived(data.page);

    const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
    /** What follows an item of a list in words: a comma, "and", or nothing after the last. */
    function joiner(length: number, at: number): string {
        const left = length - 1 - at;
        if (left === 0) return '';
        if (left > 1) return ', ';
        return length > 2 ? ', and ' : ' and ';
    }
    const ran = { tram: 'Trams', key: 'Key Route trains', sp: 'Southern Pacific trains' };
    /** A length for a table: one too short to show as a tenth of a mile says so. */
    const miles = (metres: number): string => (metres < 80 ? 'under 0.1' : inMiles(metres));
    const numbered = $derived(town.trams.filter((tram) => tram.numbered));
    const others = $derived(town.trams.filter((tram) => !tram.numbered));
    /** The answer to "were there trams here?", in a sentence. */
    const answer = $derived(
        town.metres.tram > 0
            ? `Trams ran along ${inMiles(town.metres.tram)} miles of ${town.name}\u{2019}s streets.`
            : `No tram line is drawn inside ${town.name}\u{2019}s limits of today.`,
    );
    /** The first and the last tram, where a source gives them. */
    const events = $derived([
        ...(town.first === undefined ? [] : [{ ...town.first, label: 'First tram' }]),
        ...(town.last === undefined ? [] : [{ ...town.last, label: 'Last tram' }]),
    ]);
    /** The facts at the head of the page. One with nothing to say is left out. */
    const facts: Fact[] = $derived([
        ...events.map((event) => ({ label: event.label, text: event.when, date: event.date })),
        ...(town.trams.length > 0 ? [{ label: 'Tram lines', text: String(town.trams.length) }] : []),
        ...(town.metres.tram > 0 ? [{ label: 'Tram streets', text: `${inMiles(town.metres.tram)} miles` }] : []),
        ...(town.metres.train > 0 ? [{ label: 'Train streets', text: `${inMiles(town.metres.train)} miles` }] : []),
        ...(data.companies.length > 0
            ? [
                  {
                      label: 'Run by',
                      links: data.companies.map((company) => ({
                          text: company.name,
                          href: resolve('/companies/[slug]', { slug: company.slug }),
                      })),
                  },
              ]
            : []),
    ]);
    /** The years of the first and the last tram, where a source gives both. */
    const years = $derived(
        town.first === undefined || town.last === undefined
            ? []
            : [`The first ran in ${town.first.date.slice(0, 4)} and the last in ${town.last.date.slice(0, 4)}.`],
    );
    const description = $derived(
        described([
            `${town.metres.tram > 0 ? 'Yes. ' : ''}${answer}`,
            ...years,
            'The map, every line and street, and what became of them.',
        ]),
    );
</script>

<PageHead
    kind="article"
    title={townTitle(town.name)}
    {description}
    trail={[
        { name: 'East Bay Historic Rail Network', path: resolve('/history') },
        { name: 'Tram towns', path: resolve('/towns') },
    ]}
    about={{ kind: 'town', name: town.name }}
    photo={data.photos[0]}
/>

{#snippet named(tram: TramHere)}
    {#if tram.slug === undefined}
        {tram.heading}
    {:else}
        <a href={resolve('/services/[slug]', { slug: tram.slug })}>{tram.heading}</a>
    {/if}
{/snippet}

<main>
    <PageTitle
        title={town.heading}
        above={[
            { href: resolve('/history'), text: 'East Bay Historic Rail Network' },
            { href: resolve('/towns'), text: 'Tram towns' },
        ]}
    >
        <p>{answer}</p>
        <Facts {facts} />
    </PageTitle>

    {#if data.map}
        <MapFigure>
            <StillPickMap map={data.map} />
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
                                {event.what}<NoteMarks marks={event.marks} />
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </section>
    {/if}

    {#if town.trams.length > 0 || town.trains.length > 0}
        <section>
            <h2>The lines that ran here</h2>
            {#if numbered.length > 0}
                <h3>Numbered tram routes</h3>
                <table>
                    <thead>
                        <tr><th scope="col">Route</th><th scope="col">Miles in {town.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each numbered as tram (tram.heading)}
                            <tr>
                                <th scope="row">
                                    {@render named(tram)}
                                </th>
                                <td>{miles(tram.metres)}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
            {#if others.length > 0}
                <h3>{numbered.length > 0 ? 'Other tram lines' : 'Tram lines'}</h3>
                <table>
                    <thead>
                        <tr><th scope="col">Line</th><th scope="col">Miles in {town.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each others as tram (tram.heading)}
                            <tr>
                                <th scope="row">
                                    {@render named(tram)}
                                </th>
                                <td>{miles(tram.metres)}</td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
            {#if town.trains.length > 0}
                <h3>Trains</h3>
                <table>
                    <thead>
                        <tr><th scope="col">Line</th><th scope="col">Miles in {town.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each town.trains as train (train.name)}
                            <tr>
                                <th scope="row">
                                    {#if train.slug === undefined}
                                        {train.name}
                                    {:else}
                                        <a href={resolve('/services/[slug]', { slug: train.slug })}>{train.name}</a>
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

    {#if town.streets.length > 0}
        <section>
            <h2>The streets that carried rails</h2>
            <table>
                <thead>
                    <tr><th scope="col">Street</th><th scope="col">Miles</th><th scope="col">Lines</th></tr>
                </thead>
                <tbody>
                    {#each town.streets as street (street.name)}
                        <tr>
                            <th scope="row">{street.name}</th>
                            <td>{miles(street.metres)}</td>
                            <td>
                                {#each street.lines as line, at (line.slug)}
                                    <a href={resolve('/services/[slug]', { slug: line.slug })}>
                                        {at === 0 ? line.name.charAt(0).toUpperCase() + line.name.slice(1) : line.name}
                                    </a>{joiner(street.lines.length, at)}
                                {:else}
                                    {list.format(street.kinds.map((kind) => ran[kind]))}
                                {/each}
                            </td>
                        </tr>
                        {#each street.formerly as old (old.name + old.where)}
                            <tr class="formerly">
                                <td colspan="3">{wasCalled(old)}</td>
                            </tr>
                        {/each}
                    {/each}
                </tbody>
            </table>
            <SmallPrint>{town.name} is the ground inside its limits of today.</SmallPrint>
        </section>
    {/if}

    {#if town.history.length > 0}
        <section>
            <h2>Its story</h2>
            {#each town.history as paragraph, at (at)}<p><Passages passages={paragraph} /></p>{/each}
        </section>
    {/if}

    {#if town.neighbors.length > 0}
        <section>
            <h2>Where the lines went on to</h2>
            <ul>
                {#each town.neighbors as other (other.slug)}
                    <li><a href={resolve('/towns/[slug]', { slug: other.slug })}>{other.name}</a></li>
                {/each}
            </ul>
        </section>
    {/if}

    {#if town.notes.length > 0 || town.works.length > 0}
        <section>
            <h2>Sources</h2>
            {#if town.notes.length > 0}<Notes notes={town.notes} />{/if}
            <Works
                works={town.works}
                lead={town.notes.length > 0 ? 'Its lines were read from' : 'This page rests on'}
            />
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
