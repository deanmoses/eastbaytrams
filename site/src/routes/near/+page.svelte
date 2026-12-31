<!--
@component
Street lookup: a visitor chooses a place and a street, gives a house number or a cross street, and is told which historic
lines ran within a walk of it, with a map of the spot. Everything after the place is chosen happens in the browser:
the place's streets are fetched as a file, and what is typed goes nowhere.
-->
<script lang="ts">
    import { goto } from '$app/navigation';
    import { resolve } from '$app/paths';
    import { page as here } from '$app/state';
    import { onMount } from 'svelte';
    import CellNote from '#lib/blocks/CellNote.svelte';
    import Dropdown from '#lib/blocks/Dropdown.svelte';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import { corners, crossings, house, isAddresses, suggestions } from '#lib/lookup/address.ts';
    import type { Addresses } from '#lib/lookup/address.ts';
    import { far, linesNear, minutes } from '#lib/lookup/answer.ts';
    import { WALK, servicesNear, told, within } from '#lib/lookup/near.ts';
    import type { Near } from '#lib/lookup/near.ts';
    import StreetSearch from '#lib/lookup/StreetSearch.svelte';
    import ZoomMap from '#lib/map/ZoomMap.svelte';
    import { BOUNDS, streetsOfToday } from '#lib/map/today.ts';
    import type { Base, Frame, Point, Street } from '#lib/map/types.ts';
    import { spelledOut } from '#lib/words.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const M_PER_DEG = 111_320;
    const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);
    // The map shows this far from the spot to each side and up and down, in metres: the walk, and a little more.
    const ACROSS = 1300;
    const UP = 1000;

    const ran = { tram: 'Tram', key: 'Key Route train', sp: 'Southern Pacific train' };

    /** What a place's files hold, once fetched. */
    interface Fetched {
        file: string;
        addresses: Addresses;
        base: Base;
    }

    /** Whether a value fetched is today's streets and landmarks, as far as having the two lists. */
    function isBase(value: unknown): value is Base {
        if (typeof value !== 'object' || value === null) return false;
        return (
            'streets' in value && Array.isArray(value.streets) && 'landmarks' in value && Array.isArray(value.landmarks)
        );
    }

    let file = $state('');
    let street = $state('');
    let number = $state('');
    let cross = $state('');
    let fetched: Fetched | undefined = $state();
    let failed = $state(false);

    /** What an address of the site answers, read as JSON. */
    async function read(address: string): Promise<unknown> {
        const response = await fetch(address);
        if (!response.ok) throw new Error(`${address} answered ${String(response.status)}`);
        const value: unknown = await response.json();
        return value;
    }

    async function fetchPlace(wanted: string): Promise<void> {
        failed = false;
        try {
            const [addresses, base] = await Promise.all([
                read(resolve('/near/places/[file]', { file: wanted })),
                read(resolve('/near/base/[file]', { file: wanted })),
            ]);
            if (!isAddresses(addresses) || !isBase(base)) throw new Error('The files are not of the shape expected.');
            // A visitor may have chosen another place while this one was on its way.
            if (file === wanted) fetched = { file: wanted, addresses, base };
        } catch {
            if (file === wanted) failed = true;
        }
    }

    function choosePlace(): void {
        street = '';
        number = '';
        cross = '';
        fetched = undefined;
        if (file !== '') void fetchPlace(file);
    }

    const place = $derived(data.places.find((candidate) => candidate.file === file));
    const streets = $derived(fetched === undefined ? {} : fetched.addresses.streets);
    const names = $derived(Object.keys(streets).toSorted((a, b) => a.localeCompare(b, 'en', { numeric: true })));
    const met = $derived(fetched === undefined ? new Map<string, string[]>() : crossings(fetched.addresses));
    /** The street typed, as the file names it: a visitor need not match its capitals. */
    const chosen = $derived(names.find((name) => name.toLowerCase() === street.trim().toLowerCase()));
    const suggested = $derived(suggestions(names, street));

    /** What the empty street field says once it can be used. Before that it says nothing. */
    const streetHint = $derived.by(() => {
        if (file === '') return '';
        return fetched === undefined ? 'Loading\u{2026}' : 'Start typing, then pick';
    });
    /** A house number does in place of a cross street, so the list closes once one is typed. */
    const crossClosed = $derived(chosen === undefined || number.trim() !== '');
    /** What the cross street list says before one is chosen. While it cannot be used it says nothing. */
    const crossHint = $derived(crossClosed ? '' : 'Choose one');
    const blocks = $derived(chosen === undefined ? [] : (streets[chosen] ?? []));
    const crossStreets = $derived(chosen === undefined ? [] : (met.get(chosen) ?? []));

    /** The spot asked about: a house where a number is given, and otherwise a corner. */
    const spot: { at: Point; exact: boolean; words: string } | undefined = $derived.by(() => {
        if (chosen === undefined || place === undefined) return undefined;
        const digits = number.trim();
        if (/^\d+$/v.test(digits)) {
            const found = house(blocks, Number(digits));
            return found && { ...found, words: `${digits} ${spelledOut(chosen)}, ${place.name}` };
        }
        const [corner] = cross === '' ? [] : corners(blocks, streets[cross] ?? []);
        return (
            corner && { at: corner, exact: true, words: `${spelledOut(chosen)} at ${spelledOut(cross)}, ${place.name}` }
        );
    });

    const found = $derived(spot === undefined ? [] : told(servicesNear(data.network, spot.at, data.called)));
    const near = $derived(within(found));
    const inWalk = $derived(near.filter((service) => service.metres <= WALK));

    const pageOf = (service: Near) => data.pages.find((page) => page.id === service.id);
    /** A row of the answer: a line with its page, where it has one. */
    const rows = $derived(near.map((service) => ({ service, page: pageOf(service) })));
    const nameOf = (service: Near): string =>
        pageOf(service)?.heading ??
        (service.number === undefined ? service.name : `Route ${service.number}, ${service.name}`);

    /** The part of the world the map shows: round the spot, and as far as the nearest line where that is farther. */
    const frame: Frame | undefined = $derived.by(() => {
        if (spot === undefined) return undefined;
        const [lon, lat] = spot.at;
        const [first] = near;
        const reach = first === undefined ? 1 : Math.max(1, (first.metres * 1.25) / UP);
        const across = (ACROSS * reach) / (M_PER_DEG * M_SQUASH);
        const up = (UP * reach) / M_PER_DEG;
        return [lon - across, lat - up, lon + across, lat + up];
    });
    // Every street of today, fetched once an answer has a map: until it comes, the map has the place's own streets,
    // which came with its addresses and have no names.
    let everywhere = $state.raw<Street[]>();
    let sought = false;
    $effect(() => {
        if (frame === undefined || sought) return;
        sought = true;
        void streetsOfToday().then((all) => {
            everywhere = all;
        });
    });
    const ground = $derived(everywhere ?? (fetched?.base.streets ?? []).map((line): Street => ({ ...line, name: '' })));

    // The answer's own address. It holds the place, the street, and the house number or the cross street, so that
    // a reload or a link comes back to the same answer.
    const SUFFIX = '.json';
    const DIGITS = /^\d+$/v;
    /** The address of the answer on show, or of the form as far as it is filled in. */
    const address = $derived.by(() => {
        const digits = number.trim();
        const last = DIGITS.test(digits) ? ['number', digits] : ['cross', cross];
        const query = [
            ...(place === undefined ? [] : [['place', place.file.slice(0, -SUFFIX.length)]]),
            ...(chosen === undefined ? [] : [['street', chosen]]),
            ...(chosen === undefined || last[1] === '' ? [] : [last]),
        ];
        const text = query.map(([name = '', value = '']) => `${name}=${encodeURIComponent(value)}`).join('&');
        return text === '' ? resolve('/near') : `${resolve('/near')}?${text}`;
    });
    /** True once the address has been read, so that the empty form does not wipe it first. */
    let restored = $state(false);

    onMount(async () => {
        const asked = here.url.searchParams;
        const wanted = data.places.find((candidate) => candidate.file === `${asked.get('place') ?? ''}${SUFFIX}`);
        if (wanted !== undefined) {
            file = wanted.file;
            await fetchPlace(wanted.file);
            const named = asked.get('street') ?? '';
            if (fetched !== undefined && Object.hasOwn(fetched.addresses.streets, named)) {
                street = named;
                const digits = asked.get('number') ?? '';
                const crossed = asked.get('cross') ?? '';
                if (DIGITS.test(digits)) number = digits;
                else if (crossings(fetched.addresses).get(named)?.includes(crossed) === true) cross = crossed;
            }
        }
        restored = true;
    });

    $effect(() => {
        if (!restored) return;
        const { pathname, search } = here.url;
        // The address changes in place: no page is loaded and nothing is added to the browser's history.
        if (address !== `${pathname}${search}`) void goto(address, { shallow: true, replace: true, state: {} });
    });
</script>

<PageHead
    kind="tool"
    trail={[{ name: 'East Bay Historic Rail Network', path: resolve('/history') }]}
    title="Were there trams on your street?"
    description="Give an East Bay street and a house number or a cross street, and see which historic tram and train lines ran within a ten-minute walk, on a map."
/>

<main>
    <PageTitle
        title="Were there trams near you?"
        above={[{ href: resolve('/history'), text: 'East Bay Historic Rail Network' }]}
    >
        <p>See which of the East Bay’s historic tram and train lines ran within a ten-minute walk of you.</p>
    </PageTitle>

    <form
        onsubmit={(event) => {
            event.preventDefault();
        }}
    >
        <label class="field">
            <span class="name">Town</span>
            <Dropdown bind:value={file} onchange={choosePlace}>
                <option value="">Choose one</option>
                {#each data.places as option (option.file)}
                    <option value={option.file}>{option.name}</option>
                {/each}
            </Dropdown>
        </label>
        <div class={['field', { waiting: fetched === undefined }]}>
            <label class="name" for="street">Street</label>
            <StreetSearch
                id="street"
                {suggested}
                {chosen}
                placeholder={streetHint}
                disabled={fetched === undefined}
                bind:value={street}
                onchange={() => (cross = '')}
            />
        </div>
        <label class={['field', { waiting: chosen === undefined }]}>
            <span class="name">House number</span>
            <input
                type="text"
                inputmode="numeric"
                autocomplete="off"
                data-1p-ignore
                data-lpignore="true"
                data-bwignore
                data-form-type="other"
                disabled={chosen === undefined}
                bind:value={number}
            />
        </label>
        <label class={['field', { waiting: crossClosed }]}>
            <span class="name">or cross street</span>
            <Dropdown disabled={crossClosed} bind:value={cross}>
                <option value="">{crossHint}</option>
                {#each crossStreets as name (name)}
                    <option value={name}>{name}</option>
                {/each}
            </Dropdown>
        </label>
    </form>

    <noscript><p>This page needs JavaScript: it works the answer out in your browser.</p></noscript>

    <section aria-live="polite">
        {#if failed}
            <p>The streets of {place?.name ?? 'that place'} could not be loaded. Choose it again to retry.</p>
        {:else if file !== '' && fetched === undefined}
            <p>Loading the streets of {place?.name ?? 'that place'}…</p>
        {:else if fetched !== undefined && street.trim() !== '' && chosen === undefined && suggested.length === 0}
            <p>
                No street of {place?.name} starts with “{street.trim()}”. Leave off “Street” or “Avenue” and try its
                name alone.
            </p>
        {:else if chosen !== undefined && /^\d+$/v.test(number.trim()) && spot === undefined}
            <p>The Census gives no house numbers for {spelledOut(chosen)}. Try a cross street.</p>
        {:else if spot !== undefined}
            {#if inWalk.length > 0}
                <p class="answer">
                    {linesNear(inWalk)} ran within a ten-minute walk of {spot.words}.
                </p>
            {:else}
                <p class="answer">
                    No line on our map so far ran within a ten-minute walk of {spot.words}.
                    {#if near[0]}
                        The nearest drawn is {nameOf(near[0])}, {far(near[0].metres)} away.
                    {/if}
                </p>
                <p>Some lines are not drawn yet, so this is not proof that none ran nearer.</p>
            {/if}
            {#if !spot.exact}
                <p>
                    The Census has no block with that house number, so the spot is the nearest block of {spelledOut(
                        chosen ?? '',
                    )} it does have numbers for.
                </p>
            {/if}
            {#if near.length > 0}
                <table>
                    <thead>
                        <tr>
                            <th scope="col">Line</th>
                            <th scope="col">What ran</th>
                            <th scope="col">Nearest on</th>
                            <th scope="col">How far</th>
                        </tr>
                    </thead>
                    <tbody>
                        {#each rows as { service, page } (service.id)}
                            <tr>
                                <th scope="row">
                                    {#if page}
                                        <a href={resolve('/services/[slug]', { slug: page.slug })}>
                                            {page.heading}
                                        </a>
                                    {:else}
                                        {nameOf(service)}
                                    {/if}
                                </th>
                                <td>
                                    {ran[service.kind]}
                                    {#if page && page.span.length > 0}
                                        <CellNote>
                                            {page.span.map((event) => `${event.label} ${event.when}`).join(', ')}
                                        </CellNote>
                                    {/if}
                                </td>
                                <td>
                                    {spelledOut(service.street)}{service.town === undefined ? '' : `, ${service.town}`}
                                </td>
                                <td>
                                    {far(service.metres)}
                                    {#if service.metres >= 25}
                                        <CellNote>
                                            about {minutes(service.metres)} min on foot, in a straight line
                                        </CellNote>
                                    {/if}
                                </td>
                            </tr>
                        {/each}
                    </tbody>
                </table>
            {/if}
        {/if}
    </section>

    {#if spot !== undefined && frame !== undefined && fetched !== undefined}
        <MapFigure
            caption="Drag the map to move it, and zoom with the buttons. A click on a line shows its facts. Distances are in a straight line, not along the streets."
        >
            <!-- A map made anew for each answer, so that it opens round that spot. -->
            {#key frame}
                <ZoomMap
                    network={data.network}
                    water={data.water}
                    streets={ground}
                    landmarks={data.landmarks}
                    cards={data.cards}
                    called={data.called}
                    bounds={BOUNDS}
                    open={frame}
                    marks={[{ at: spot.at }]}
                    alt="The historic tram and train lines round {spot.words}."
                />
            {/key}
        </MapFigure>
    {/if}
</main>

<style>
    form {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
        gap: var(--space-m);
        margin-top: var(--space-xl);
    }

    .field {
        display: grid;
        gap: var(--space-2xs);
    }

    .name {
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-small);
    }

    /* The name of a field that cannot be used yet is faded, as the field is. */
    .waiting .name {
        opacity: 0.45;
    }

    section {
        margin-top: var(--space-xl);
    }

    .answer {
        font-size: var(--size-lead);
    }
</style>
