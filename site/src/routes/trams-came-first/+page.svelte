<!--
@component
How the tram lines came before the neighborhoods: the people who owned the lines owned open land, ran trams out to it,
and sold house lots along the way. The facts, and the advertisements quoted, are in docs/research/bay-area-history.md,
under "Trams and land".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import Photographs from '#lib/blocks/Photographs.svelte';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    const SOURCES = [
        {
            title: 'KQED, on the rise and fall of the Bay Area\u{2019}s streetcars',
            url: 'https://www.kqed.org/news/12073762/the-rise-and-fall-of-bay-area-streetcar-transit-system',
        },
        {
            title: 'History of Piedmont, on the Realty Syndicate and the Key System',
            url: 'https://www.historyofpiedmont.com/keysystem',
        },
        {
            title: 'Oakland Tribune, March 15, 1908: the advertisement for Northbrae',
            url: 'https://archive.org/details/oakland-tribune-1908-03-15',
        },
        { title: 'Lakeshore Homes Association, on Trestle Glen', url: 'https://lakeshorehomes.net/?p=90' },
        {
            title: 'Oakland Tribune, November 11, 1905: a College Avenue tram',
            url: 'https://archive.org/details/oakland-tribune-1905-11-11',
        },
        {
            title: 'Oakland Tribune, October 18, 1909: the first day\u{2019}s sales at Rock Ridge Park, and who was kept out',
            url: 'https://archive.org/details/oakland-tribune-1909-10-18',
        },
        {
            title: 'Oakland Tribune, October 20, 1909: Rock Ridge Park by tram',
            url: 'https://archive.org/details/oakland-tribune-1909-10-20',
        },
        {
            title: 'Berkeley Path Wanderers Association, on the paths',
            url: 'https://berkeleypaths.org/history',
        },
    ];
</script>

<PageHead
    kind="article"
    title="The trams came first"
    description="In many neighborhoods of San Francisco’s East Bay, the tram arrived before the houses. How tram owners bought open land, ran a tram to it and sold it in lots."
    trail={[{ name: 'East Bay Historic Rail Network', path: resolve('/history') }]}
    photo={data.billboard}
/>

<main>
    <PageTitle
        title="The trams came first"
        above={[{ href: resolve('/history'), text: 'East Bay Historic Rail Network' }]}
    >
        <p>In many neighborhoods of San&nbsp;Francisco&rsquo;s East&nbsp;Bay, the tram arrived before the houses.</p>
    </PageTitle>

    <Photographs photos={[data.billboard]} />

    <section>
        <h2>Start with an empty hill</h2>
        <p>
            Picture the East&nbsp;Bay in the 1890s. There&rsquo;s downtown Oakland, there are some smaller towns, and
            around them are miles of open land. Nobody has a car. If you work downtown, you need to live where you can
            get there on foot, by tram or by train. A hillside a few miles out has a lovely view, but hardly anyone can
            live there.
        </p>
        <p>
            Now run a tram to it. Downtown is fifteen minutes away. The same hillside is a place to live, and it&rsquo;s
            worth a lot more.
        </p>
    </section>

    <section>
        <h2>So they bought the hill first</h2>
        <p>
            Francis &ldquo;Borax&rdquo; Smith had made a fortune mining borax in the desert. He bought up the
            East&nbsp;Bay&rsquo;s tram lines. With his partner, Frank Havens, he also bought land: about 13,000 acres,
            roughly twice the size of Berkeley.
        </p>
        <p>
            They ran trams to the land, then sold it off in lots for houses. Smith expected to lose money on the trams
            and make it back, and more, on the land. One of his executives said the tram company and the land company
            were like &ldquo;two pockets in the same man&rsquo;s trousers.&rdquo;
        </p>
    </section>

    <section>
        <h2>Gold for the first house</h2>
        <p>
            In March 1908, <a href={resolve('/neighborhoods/[slug]', { slug: 'northbrae' })}>Northbrae</a>, in north
            Berkeley, was open land with a tram running to the middle of it. An ad in the Oakland Tribune told buyers to
            &ldquo;take street car right to the heart of the tract&rdquo; and pick a lot. It offered $500 in gold to the
            first buyer to start building a house.
        </p>
        <p>The tram was already running. They were still waiting for the first house.</p>
    </section>

    <section>
        <h2>A tram across an empty valley</h2>
        <p>
            In 1893, trams began crossing a valley east of Lake Merritt on a long wooden trestle. They were taking
            people to picnic. Smith and Havens&rsquo;s company bought the valley in 1904, and in 1917 Havens&rsquo;s son
            laid it out for houses. Today it&rsquo;s the neighborhood of Trestle Glen,
            <a href={resolve('/traces/[slug]', { slug: 'trestle-glen-name' })}>named for the tram&rsquo;s trestle</a>,
            just up from the shops of Grand Lake.
        </p>
    </section>

    <Photographs photos={[data.trestle]} />

    <section>
        <h2>Fifteen minutes from Broadway</h2>
        <p>
            You didn&rsquo;t have to own the tram to sell land beside it. Trams were running on College Avenue by 1905.
            In October 1909, lots went on sale nearby in Rock Ridge Park, &ldquo;fifteen minutes by the College Avenue
            car line&rdquo; from downtown Oakland. Fifty-four sold on the first day.
        </p>
        <p>
            Not everyone was welcome. The ads for Rock Ridge Park promised that Black and Asian families would be kept
            out. The trams we want are for everyone.
        </p>
    </section>

    <section>
        <h2>It&rsquo;s still tram territory</h2>
        <p>
            By 1912, more than 50,000 house lots had been laid out near Oakland&rsquo;s tram lines. The shops of
            <a href={resolve('/neighborhoods/[slug]', { slug: 'rockridge' })}>Rockridge</a>, Grand Lake and Piedmont
            Avenue grew up along the tracks. In the Berkeley hills, you can still walk
            <a href={resolve('/traces/[slug]', { slug: 'berkeley-paths' })}>the paths and stairs</a> built as shortcuts down
            to the trams and trains.
        </p>
        <p>
            <a href={resolve('/neighborhoods')}>These neighborhoods</a> were made for trams.
            <a href={resolve('/')}>It&rsquo;s time to bring trams&nbsp;back.</a>
        </p>
    </section>

    <section>
        <h2>Sources</h2>
        <ul>
            {#each SOURCES as source (source.url)}
                <li><a href={source.url}>{source.title}</a></li>
            {/each}
        </ul>
    </section>
</main>
