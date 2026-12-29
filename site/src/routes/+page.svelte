<!--
@component
The front page, the campaign's front door: the hero poster and a few short sections, the last of which asks the
reader to write in.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import Hero from '#lib/blocks/Hero.svelte';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import StreetForm from '#lib/blocks/StreetForm.svelte';
    import WholeMap from '#lib/blocks/WholeMap.svelte';
    import { launched } from '#lib/launch.ts';
    // The widths the build writes the picture at, in px. The file itself is 1536 wide.
    import tramOnStreet from '#lib/pictures/tram-on-street.webp?w=1536;1152;768;540&enhanced';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
</script>

<PageHead
    kind="home"
    title="East Bay Trams"
    tab="East Bay Trams: bring trams back to the East Bay"
    description="The East Bay is tram territory. A campaign to bring trams back to eleven towns, from Richmond to Hayward."
    shareDescription="It's time to bring trams back to eleven towns, from Richmond to Hayward."
/>

<main>
    <Hero
        kicker="San Francisco"
        title="East Bay Trams"
        motto="It's time to bring trams back to the East Bay."
        picture={tramOnStreet}
        alt="A small green and cream tram signed Fourth Street on a street of shops, with people walking, a cyclist in a bike lane and golden hills behind."
    />

    <section>
        <!-- The no-break spaces leave one place to break, so a phone shows two lines: "The East Bay", "is tram territory". -->
        <h2>The East&nbsp;Bay is&nbsp;tram&nbsp;territory</h2>
        <p>
            The East Bay got around by tram for decades. The first, in 1869, was pulled by a horse on Telegraph and
            Broadway in Oakland. By the 1920s, electric trams carried more than 100 million passengers a year.
        </p>
        <p>
            They ran in Richmond, San&nbsp;Pablo, El&nbsp;Cerrito, Albany, Berkeley, Emeryville, Oakland, Piedmont,
            Alameda, San&nbsp;Leandro and Hayward.
        </p>
        <p>Buses eventually replaced them. The last tram dropped its final passenger off in 1948.</p>
    </section>

    <section>
        <h2>It&rsquo;s time to bring trams&nbsp;back</h2>
        <p>
            As the East Bay adds more transit, let&rsquo;s build the kind people want to ride. A tram glides up every
            few minutes. You step on, sit by the window and watch your town go by.
        </p>
    </section>

    <section>
        <h2>A new kind of tram</h2>
        <p>We need trams that fit the streets we already have.</p>
        <ul class="points" role="list">
            <li><b>Small &amp; light.</b> Cheaper: shallow tracks leave most utilities where they are.</li>
            <li><b>Battery-powered.</b> No overhead wires or poles.</li>
            <li><b>On time.</b> In their own lane, so traffic can&rsquo;t hold them up.</li>
            <li><b>Frequent.</b> Driverless, so they can come often.</li>
        </ul>
        <!-- Its page is held back with the rest until the launch. -->
        {#if launched}<p class="more"><a href={resolve('/tram')}>Meet the tram</a></p>{/if}
    </section>

    <!-- Held back until the launch, as the search it leads to is. -->
    {#if data.old}
        <section class="old">
            <h2>The East&nbsp;Bay Historic&nbsp;Rail&nbsp;Network</h2>
            <WholeMap map={data.old.map} />
            <h3>Were there trams near&nbsp;you?</h3>
            <StreetForm places={data.old.places} />
        </section>
    {/if}

    <!-- The contact page is held back with the rest until the launch, so until then the page ends as it did. -->
    {#if launched}
        <section>
            <h2>Count me in</h2>
            <p>
                Want trams back in your town? Want to get involved in the campaign?
                <a href={resolve('/contact')}>Tell us so</a>.
            </p>
        </section>
    {:else}
        <section>
            <h2>More is coming</h2>
            <p>Stay tuned. This campaign is just beginning.</p>
        </section>
    {/if}
</main>

<style>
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

    .more {
        margin-top: var(--space-m);
    }

    /* The map runs wider than the text round it. */
    .old {
        max-width: var(--measure-wide);
    }

    .old > h2,
    .old > h3 {
        max-width: var(--measure);
        margin-inline: auto;
    }

    .points b {
        font-family: var(--display);
        font-weight: 700;
        letter-spacing: var(--tracking-display);
        color: var(--brick);
        margin-right: 0.35em;
    }
</style>
