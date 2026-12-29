<!--
@component
The index of the development pages: where the owner starts. It links every page under dev/, with a line on what each
shows, and the history pages, which are at their own addresses and stay off the live site until its launch. A
development page itself: no build publishes it.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import PageTitle from '#lib/blocks/PageTitle.svelte';

    // The weak spots of the data first, then the history pages, in the order docs/history-pages.md plans them, then
    // the pages that show the map and the type.
    const groups = [
        {
            title: 'The data',
            pages: [
                {
                    href: resolve('/dev/quality'),
                    name: 'Data quality',
                    shows: 'Where the historic rail network\u{2019}s data is weak, worked out from the records: what is a guess, what is missing, what has no date, what a source disputes, and where a line\u{2019}s shape looks wrong.',
                },
            ],
        },
        {
            title: 'History pages, held for the launch',
            pages: [
                {
                    href: resolve('/services'),
                    name: 'Services',
                    shows: 'Every old service, tram or train, listed by its company, and a page for each that has one. Each has its map, streets, dates, buses of today and sources.',
                },
                {
                    href: resolve('/towns'),
                    name: 'Towns',
                    shows: 'A page for each of the 11 towns: whether trams ran there and when, its lines and its streets.',
                },
                {
                    href: resolve('/companies'),
                    name: 'Companies',
                    shows: 'A page for each company: the Key System, Oakland Traction, the Southern Pacific and the East Shore and Suburban, each with its services, towns and dates.',
                },
                {
                    href: resolve('/traces'),
                    name: 'Traces',
                    shows: 'What the trams and trains left that is still out there: a page for each, headed by the question a neighbor might ask, with its place on the map.',
                },
                {
                    href: resolve('/near'),
                    name: 'Street lookup',
                    shows: 'Were there trams near you? Give a place, a street and a house number or cross street, and see which old lines ran within a walk, with a map of the spot.',
                },
            ],
        },
        {
            title: 'The map',
            pages: [
                {
                    href: resolve('/dev/maps'),
                    name: 'Maps',
                    shows: 'The network map component drawing the historic network in several ways, with controls for what is drawn and lit.',
                },
                {
                    href: resolve('/dev/front-map'),
                    name: 'Front map',
                    shows: 'The candidate for the front page: the map showing one line at a time with a card of its facts, every line and town a link.',
                },
                {
                    href: resolve('/dev/base'),
                    name: 'Base map',
                    shows: 'Today\u{2019}s streets and landmarks at full strength, the main streets named, to check the base data by eye.',
                },
            ],
        },
        {
            title: 'The look',
            pages: [
                {
                    href: resolve('/dev/type'),
                    name: 'Type',
                    shows: 'A specimen of the shared stylesheet: every type size and space, and each plain element a long page uses.',
                },
            ],
        },
    ];
</script>

<svelte:head>
    <title>Development pages · East Bay Trams</title>
</svelte:head>

<main>
    <PageTitle title="Development pages" above={[{ href: resolve('/'), text: 'East Bay Trams' }]}>
        <p>
            The owner’s tools, which no build publishes, and the history pages, which stay off the live site until its
            launch.
        </p>
    </PageTitle>

    {#each groups as group (group.title)}
        <section>
            <h2>{group.title}</h2>
            <dl>
                {#each group.pages as page (page.href)}
                    <dt><a href={page.href}>{page.name}</a></dt>
                    <dd>{page.shows}</dd>
                {/each}
            </dl>
        </section>
    {/each}
</main>

<style>
    dt {
        margin-top: var(--space-m);
        font-family: var(--display);
        font-weight: 700;
    }

    dd {
        margin: 0;
    }
</style>
