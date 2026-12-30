<!--
@component
The page of one town: an opening paragraph on when trams ran there and how much rail it had, its lines lit up on the
map of the whole network, its photographs, its first and last tram, its story, the services and trains that ran there,
its streets that carried rails and its sources. Everything on it comes from data, and a section with no data is left
off.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import DateInWords from '#lib/blocks/DateInWords.svelte';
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
    import { counted, inMiles, inWords, spelled, wasCalled } from '#lib/words.ts';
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
    /** An event's date as its year alone, with the words that go with it, as "by 1908". */
    const yearOf = (event: { date: string; when: string }): string =>
        event.when.replace(inWords(event.date), () => event.date.slice(0, 4));
    const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);
    /** Whether the town had a single tram line, which gets a plainer opening than a town with a network. */
    const single = $derived(town.trams.length === 1);
    /** The companies that ran the town's trams, and not only its trains. */
    const tramFirms = $derived(data.companies.filter((company) => company.trams));
    /** Where a single tram line ran: its street or two by name, and nothing for more, which a sentence cannot hold. */
    const along = $derived.by(() => {
        const streets = town.streets.filter((street) => street.kinds.includes('tram')).map((street) => street.name);
        return streets.length > 0 && streets.length <= 2 ? ` along ${list.format(streets)}` : '';
    });
    /**
     * When trams ran here, in a sentence: the years where a source gives both, and the answer alone where none ran.
     * A town with more than one tram line was "a city of trams", and one with a single line "a tram town".
     */
    const era = $derived.by(() => {
        if (town.metres.tram === 0) return answer;
        const was = `${town.name} was ${single ? 'a tram town' : 'a city of trams'}`;
        if (town.first === undefined || town.last === undefined) return `${was}.`;
        const [from, to] = [town.first.date.slice(0, 4), town.last.date.slice(0, 4)];
        // A first tram known only as running by a day gives no count of years.
        return town.first.when === inWords(town.first.date)
            ? `For ${Number(to) - Number(from)} years, from ${from} to ${to}, ${was}.`
            : `${capital(yearOf(town.first))} ${was}, and it stayed one until ${to}.`;
    });
    /** A single tram line's trains, in a sentence: "Two train lines served the city as well." */
    const also = $derived(
        town.trains.length > 0
            ? `${capital(counted(town.trains.length, 'train line', 'train lines', true))} served the city as well.`
            : undefined,
    );
    /** How much rail the town had, in a sentence: its tram lines, its train lines and how many streets carried them. */
    const scale = $derived.by(() => {
        const lines = [
            ...(town.trams.length > 0 ? [[town.trams.length, 'tram line'] as const] : []),
            ...(town.trains.length > 0 ? [[town.trains.length, 'train line'] as const] : []),
        ].map(([count, noun], at) => counted(count, noun, `${noun}s`, at === 0));
        if (lines.length === 0) return undefined;
        const streets = town.streets.length;
        const over =
            streets > 0
                ? ` over ${streets <= 12 ? spelled(streets) : String(streets)} of the city\u{2019}s streets`
                : '';
        return `${capital(list.format(lines))} carried passengers${over}.`;
    });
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
        <p>
            {era}
            {#snippet firms(these: typeof data.companies)}
                {#each these as company, at (company.slug)}
                    <a href={resolve('/companies/[slug]', { slug: company.slug })}>{company.name}</a>{joiner(
                        these.length,
                        at,
                    )}
                {/each}
            {/snippet}
            {#if single}
                {#if tramFirms.length > 0}
                    The tram ran{along}, run by the {@render firms(tramFirms)}
                    {tramFirms.length === 1 ? 'company' : 'companies'}.
                {:else if along !== ''}
                    The tram ran{along}.
                {/if}
                {#if town.neighbors.length > 0}
                    The same rails ran on to
                    {#each town.neighbors as other, at (other.slug)}
                        <a href={resolve('/towns/[slug]', { slug: other.slug })}>{other.name}</a>{joiner(
                            town.neighbors.length,
                            at,
                        )}
                    {/each}, part of <a href={resolve('/history')}>the East Bay’s tram network</a>.
                {:else}
                    It was part of <a href={resolve('/history')}>the East Bay’s tram network</a>.
                {/if}
                {also}
            {:else}
                {scale}
                {#if data.companies.length > 0}
                    {capital(counted(data.companies.length, 'company', 'companies', true))}
                    ran this network: {@render firms(data.companies)}.
                {/if}
            {/if}
        </p>
    </PageTitle>

    {#if data.map}
        <MapFigure>
            <StillPickMap map={data.map} />
        </MapFigure>
    {/if}

    <Photographs photos={data.photos} />

    {#if events.length > 0}
        <section>
            <h2>First &amp; Last Trams</h2>
            <table>
                <tbody>
                    {#each events as event (event.label)}
                        <tr>
                            <th scope="row">
                                <DateInWords date={event.date.slice(0, 4)} words={yearOf(event)} capital />
                            </th>
                            <td>
                                {event.what}<NoteMarks marks={event.marks} />
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </section>
    {/if}

    {#if town.history.length > 0}
        <section>
            <h2>Its story</h2>
            {#each town.history as paragraph, at (at)}<p><Passages passages={paragraph} /></p>{/each}
        </section>
    {/if}

    {#if town.trams.length > 0 || town.trains.length > 0}
        <section>
            <h2>The lines</h2>
            {#if town.trams.length > 0}
                <h3>Trams</h3>
                <table>
                    <thead>
                        <tr><th scope="col">Line</th><th scope="col">Miles in {town.name}</th></tr>
                    </thead>
                    <tbody>
                        {#each town.trams as tram (tram.heading)}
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

    {#if town.notes.length > 0 || town.works.length > 0}
        <section>
            <h2>Sources</h2>
            {#if town.notes.length > 0}<Notes notes={town.notes} />{/if}
            <Works works={town.works} lead="Its lines were read from" />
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
