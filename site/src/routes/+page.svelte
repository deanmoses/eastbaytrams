<!--
@component
The front page, the campaign's front door: the hero poster and three short sections. Its head also tells search
engines the site's name and whose it is, which "Search engines and shared links" in site/CLAUDE.md explains.
-->
<script lang="ts">
    import Hero from '#lib/blocks/Hero.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    // The widths the build writes the picture at, in px. The file itself is 1536 wide.
    import tramOnStreet from '#lib/pictures/tram-on-street.webp?w=1536;1152;768;540&enhanced';
    import { ORIGIN, SITE_FULL_NAME, SITE_NAME } from '#lib/site.ts';
    import { structuredDataTag } from '#lib/structured-data.ts';

    // Tells search engines the site's name and whose it is. It names no person.
    const structuredData = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'WebSite',
                '@id': `${ORIGIN}/#website`,
                url: `${ORIGIN}/`,
                name: SITE_NAME,
                alternateName: SITE_FULL_NAME,
                inLanguage: 'en-US',
                publisher: { '@id': `${ORIGIN}/#organization` },
            },
            {
                '@type': 'Organization',
                '@id': `${ORIGIN}/#organization`,
                name: SITE_NAME,
                alternateName: SITE_FULL_NAME,
                url: `${ORIGIN}/`,
                logo: `${ORIGIN}/built/icon-192.png`,
                description: "A public campaign to bring trams back to San Francisco's East Bay.",
            },
        ],
    };
</script>

<PageHead
    title="East Bay Trams: bring trams back to the East Bay"
    description="Trams built the East Bay. A campaign to bring them back to eleven towns, from Richmond to Hayward."
    shareTitle="East Bay Trams"
    shareDescription="Trams built this place. Bring them back to eleven towns, from Richmond to Hayward."
/>

<svelte:head>
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- the data is written above, in this file, and structuredDataTag() escapes its "<" -->
    {@html structuredDataTag(structuredData)}
</svelte:head>

<main>
    <Hero
        kicker="San Francisco"
        title="East Bay Trams"
        motto="Trams built this place. Bring them back."
        picture={tramOnStreet}
        alt="A small green and cream tram signed Fourth Street on a street of shops, with people walking, a cyclist in a bike lane and golden hills behind."
    />

    <section>
        <!-- The no-break spaces leave one place to break, so a phone shows two lines: "The East Bay", "is tram territory". -->
        <h2>The East&nbsp;Bay is&nbsp;tram&nbsp;territory</h2>
        <p>
            Trams ran here from 1869 to 1948. The first was a horse-drawn car on Telegraph and Broadway in Oakland. At
            their peak in the 1920s, East Bay streetcars carried more than 100 million passengers a year.
        </p>
        <p>Then the tracks came up. <strong>It&rsquo;s time to lay them again.</strong></p>
        <p class="towns">
            Richmond, San&nbsp;Pablo, El&nbsp;Cerrito, Albany, Berkeley, Emeryville, Oakland, Piedmont, Alameda,
            San&nbsp;Leandro, Hayward.
        </p>
    </section>

    <section>
        <h2>A new kind of tram</h2>
        <p>One small car that fits the streets we already have.</p>
        <ul class="points" role="list">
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

<style>
    /* The roll of towns the old network served, set in the display face. */
    .towns {
        margin-block: var(--space-l);
        font-family: var(--display);
        font-weight: 700;
        line-height: var(--leading-display);
        font-size: var(--size-roll);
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
