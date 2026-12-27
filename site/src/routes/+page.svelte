<!--
@component
The front page, the campaign's front door: the hero poster, three short sections and the footer. Its head holds what
a search engine and a link preview read, which "Search engines and shared links" in site/CLAUDE.md explains.
-->
<script lang="ts">
    import { asset } from '$app/paths';
    import Hero from '#lib/blocks/Hero.svelte';
    import SiteFooter from '#lib/blocks/SiteFooter.svelte';

    // Tells search engines the site's name and whose it is. It names no person.
    const structuredData = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                '@id': 'https://eastbaytrams.org/#website',
                url: 'https://eastbaytrams.org/',
                name: 'East Bay Trams',
                alternateName: 'San Francisco East Bay Trams',
                inLanguage: 'en-US',
                publisher: { '@id': 'https://eastbaytrams.org/#organization' },
            },
            {
                '@type': 'Organization',
                '@id': 'https://eastbaytrams.org/#organization',
                name: 'East Bay Trams',
                alternateName: 'San Francisco East Bay Trams',
                url: 'https://eastbaytrams.org/',
                logo: 'https://eastbaytrams.org/built/icon-192.png',
                description: "A public campaign to bring trams back to San Francisco's East Bay.",
            },
        ],
    };
    // A "<" inside the data must not be able to end the script element.
    // eslint-disable-next-line no-useless-escape -- written whole, the closing tag would end this script block
    const structuredDataTag = `<script type="application/ld+json">${JSON.stringify(structuredData).replaceAll('<', '\\u003c')}<\/script>`;
</script>

<svelte:head>
    <title>East Bay Trams: bring trams back to the East Bay</title>
    <meta
        name="description"
        content="Trams built the East Bay. A campaign to bring them back to eleven towns, from Richmond to Hayward."
    />
    <link rel="canonical" href="https://eastbaytrams.org/" />

    <!-- What a shared link shows. These addresses must be whole, with the domain. -->
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="East Bay Trams" />
    <meta property="og:url" content="https://eastbaytrams.org/" />
    <meta property="og:title" content="East Bay Trams" />
    <meta
        property="og:description"
        content="Trams built this place. Bring them back to eleven towns, from Richmond to Hayward."
    />
    <meta property="og:image" content="https://eastbaytrams.org/built/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta
        property="og:image:alt"
        content="East Bay Trams, in green poster lettering, above a small teal and cream tram on grassy track."
    />
    <meta name="twitter:card" content="summary_large_image" />

    <!-- eslint-disable-next-line svelte/no-at-html-tags -- the data is written above, in this file, and its "<" are escaped -->
    {@html structuredDataTag}
</svelte:head>

<Hero
    kicker="San Francisco"
    title="East Bay Trams"
    motto="Trams built this place. Bring them back."
    picture={asset('hero/tram-on-street.webp')}
    pictureWidth={1536}
    pictureHeight={1024}
    alt="A small green and cream tram signed Fourth Street on a street of shops, with people walking, a cyclist in a bike lane and golden hills behind."
/>

<main>
    <section>
        <!-- The no-break spaces leave one place to break, so a phone shows two lines: "The East Bay", "is tram territory". -->
        <h2>The East&nbsp;Bay is&nbsp;tram&nbsp;territory</h2>
        <p>
            Trams ran here from 1869 to 1948. The first was a horse-drawn car on Telegraph and Broadway in Oakland. At
            their peak in the 1920s, East Bay streetcars carried more than 100 million passengers a year.
        </p>
        <p>Then the tracks came up. <b>It&rsquo;s time to lay them again.</b></p>
        <p class="towns">
            Richmond, San&nbsp;Pablo, El&nbsp;Cerrito, Albany, Berkeley, Emeryville, Oakland, Piedmont, Alameda,
            San&nbsp;Leandro, Hayward.
        </p>
    </section>

    <section>
        <h2>A new kind of tram</h2>
        <p>One small car that fits the streets we already have.</p>
        <ul class="points">
            <li><b>Small &amp; light.</b> Cheaper: shallow tracks leave most utilities where they are.</li>
            <li><b>Battery-powered.</b> No overhead wires or poles.</li>
            <li><b>On time.</b> In its own lane, so traffic can&rsquo;t hold it up.</li>
            <li><b>Frequent.</b> Driverless, so small trams can come often.</li>
        </ul>
    </section>

    <section>
        <h2>More is coming</h2>
        <p>Stay tuned. This campaign is just beginning.</p>
    </section>
</main>

<SiteFooter />

<style>
    /* The roll of towns the old network served, set in the display face. */
    .towns {
        margin-block: var(--space-l);
        font-family: var(--display);
        font-weight: 700;
        line-height: var(--leading-display);

        /* The letters shrink on the narrowest phones, so the lines break as they do
		   at 375px. At a fixed size, a two-word name was left alone on a line. */
        /* stylelint-disable-next-line declaration-property-value-disallowed-list -- the scale's size, capped by the window's width */
        font-size: min(var(--size-lead), 5.2vw);
        letter-spacing: var(--tracking-display);
        color: var(--brick);
        text-wrap: balance;
    }

    .points {
        list-style: none;
        margin: var(--space-l) 0 0;
        padding: 0;
        border-top: 2px solid var(--green);
    }

    .points li {
        padding: var(--space-s) 0;
        border-bottom: 1px solid var(--khaki);
    }

    .points b {
        font-family: var(--display);
        font-weight: 700;
        letter-spacing: var(--tracking-display);
        color: var(--brick);
        margin-right: 0.35em;
    }
</style>
