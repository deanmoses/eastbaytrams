<!--
@component
What a streetcar suburb is, and that the East Bay's neighborhoods are among them. The facts and their sources are in
docs/research/streetcar-suburbs.md. "Streetcar" is said here only to define the term, in the first paragraph: after that the page says "tram".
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
            title: 'National Park Service, Historic Residential Suburbs: streetcar suburbs, 1888 to 1928',
            url: 'https://www.nps.gov/subjects/nationalregister/upload/NRB46_Suburbs_part1_508.pdf',
        },
        {
            title: 'KQED, on the rise and fall of the Bay Area\u{2019}s streetcars',
            url: 'https://www.kqed.org/news/12073762/the-rise-and-fall-of-bay-area-streetcar-transit-system',
        },
        {
            title: 'City of Piedmont, General Plan: Transportation',
            url: 'https://piedmont.ca.gov/UserFiles/Servers/Server_13659739/File/Government/Departments/Planning%20Division/General%20Plan/2024%20General%20Plan/Final%20draft%20chapter%204-transportation%20amendments-CAO%20PM%2012%204%202023.pdf',
        },
        {
            title: 'Berkeley Gazette, May 6, 1904: the first tram on College Avenue',
            url: 'https://www.newspapers.com/image/608358933/',
        },
        {
            title: 'The application to make Elmwood\u{2019}s shops a historic district, 2026',
            url: 'https://berkeleyca.gov/sites/default/files/2026-04/2026-05-07_LPC_Item%207A_SR%20Elmwood%20Commercial%20Historic%20District_FINAL%20-%20Packet.pdf',
        },
        {
            title: 'Berkeley Architectural Heritage Association, on Ashby Station',
            url: 'https://old.berkeleyheritage.com/essays/ashby_station.html',
        },
        {
            title: 'A survey of the buildings round Ashby Avenue and Adeline Street, 2024',
            url: 'https://berkeleyca.gov/sites/default/files/documents/2025-01-06_LPC_Item%209_Att1_2012-2014%20Ashby_St%20Paul%20Terrace%20Report.pdf',
        },
        {
            title: 'East Bay Express, on the stairs of the hills',
            url: 'https://eastbayexpress.com/?p=26144',
        },
    ];
</script>

<PageHead
    kind="article"
    title="Streetcar suburbs"
    description="A streetcar suburb is a neighborhood built along a streetcar line before most families owned a car. Oakland, Berkeley and the East Bay are full of them."
    trail={[{ name: 'East Bay Historic Rail Network', path: resolve('/history') }]}
    photo={data.street}
/>

<main>
    <PageTitle
        title="Streetcar suburbs"
        above={[{ href: resolve('/history'), text: 'East Bay Historic Rail Network' }]}
    />

    <section>
        <p>
            A streetcar suburb is a neighborhood built along an electric streetcar line in the years before most
            families owned a private car. The streetcar shaped how the neighborhood was laid out:
        </p>
        <ul>
            <li>
                <strong>Walkable streets.</strong> Houses on small lots along a grid of streets, five or ten minutes on foot
                from the line, with sidewalks, front porches and mature street trees.
            </li>
            <li>
                <strong>Mixed housing.</strong> Houses on the side streets, with flats and small apartment buildings near
                the shops, and often above them.
            </li>
            <li>
                <strong>A commercial corridor.</strong> Shops, cafes and grocers along the line, thickest where two lines
                crossed.
            </li>
        </ul>
        <p>
            American cities from Boston to Los Angeles grew this way between the late 1880s and the 1920s. That includes
            Oakland, Berkeley and the rest of San&nbsp;Francisco&rsquo;s East&nbsp;Bay. By 1912, more than 50,000 house
            lots had been laid out near Oakland&rsquo;s tram lines.
        </p>
        <p>
            The trams are gone, but the neighborhoods are still here. They still have the friendly, walkable character
            the trams gave them. But without the trams, they are less well connected and more dependent on cars.
        </p>
        <p>
            <a href={resolve('/')}>It&rsquo;s time to bring trams back to the East&nbsp;Bay</a>, and make these
            neighborhoods whole again.
        </p>
    </section>

    <Photographs photos={[data.street]} />

    <section>
        <h2>Streetcar suburbs in the East&nbsp;Bay</h2>
        <p>
            <a href={resolve('/towns/[slug]', { slug: 'piedmont' })}>Piedmont</a> began as a streetcar suburb. So did
            <a href={resolve('/neighborhoods/[slug]', { slug: 'elmwood' })}>Elmwood</a>: the tram reached College Avenue
            in 1904, and a neighborhood grew up around it, with its shops on the tram&rsquo;s street. Around Ashby
            Station, in south Berkeley, the houses were laid out for walking, and the shops lined Adeline Street.
        </p>
        <p>
            In Oakland, the tram lines made the shopping streets of Grand Lake, Rockridge and Piedmont Avenue. In the
            hills, where the streets wind, builders cut
            <a href={resolve('/traces/[slug]', { slug: 'berkeley-paths' })}>paths and stairs</a> as shortcuts down to the
            tram.
        </p>
    </section>

    <section>
        <h2>They&rsquo;ve outgrown the name</h2>
        <p>
            Nobody in Rockridge or Elmwood calls home a suburb any more. They&rsquo;re vibrant and beloved
            neighborhoods, each with its own identity and its own shops. They&rsquo;re destinations.
        </p>
        <p>We like the term <a href={resolve('/neighborhoods')}>tram neighborhoods</a>.</p>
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
