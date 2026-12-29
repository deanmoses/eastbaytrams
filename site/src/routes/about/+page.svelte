<!--
@component
Who is behind the campaign, why they started it and who pays for it, in the founder's own voice. The footer links
here. It is the one page that names the founder.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
</script>

<PageHead
    title="About"
    description="Who is behind East Bay Trams, why the campaign started now, and who pays for it. So far it is one Berkeley resident who wants a bigger world."
/>

<main>
    <PageTitle title="About">
        <p>I&rsquo;m Dean Moses, and I want trams back in the East&nbsp;Bay.</p>
    </PageTitle>

    <section>
        <h2>A bigger world</h2>
        <p>
            I&rsquo;ve lived in Berkeley for 22 years and raised two children here. We love this town. It&rsquo;s home.
        </p>
        <p>
            I walk almost everywhere. It&rsquo;s healthy, it&rsquo;s social and it&rsquo;s lovely. It also keeps my
            world small. I&rsquo;d love a bigger one: lunch in Oakland, dinner on Solano, a show without thinking about
            the car, friends who can easily get to my house.
        </p>
        <p>
            I ride a bike too, sometimes. But not in the rain, not with the groceries, and it&rsquo;s hard to talk with
            a friend while you ride. Berkeley is getting older, and so am I. A tram is for everyone, in any weather, at
            any age.
        </p>
        <p>
            I have a car, and I drive it about twice a week. I&rsquo;d happily drive it less. Think of the streets
            people love most, anywhere in the world: so many of them are the ones where you can walk down the middle.
            They&rsquo;re calmer, and you can hear yourself talk. Good trams make more streets like that possible.
        </p>
    </section>

    <section>
        <h2>Why now</h2>
        <p>
            I&rsquo;ve been talking about trams for years. I used to drive to the Berkeley Marina to catch the Tideline,
            a small ferry to San&nbsp;Francisco, until the pandemic killed it. It was great. It would have been better
            to take a tram there.
        </p>
        <p>
            In November 2026, the City Council approved a permit for a new ferry terminal. That same month, I read about
            the small, light tram being developed in Coventry, England. After years of talk, it looked possible. So I
            started this campaign.
        </p>
        <p>
            The trams would drive themselves, so they can come every few minutes. If AI is going to scare the bejeesus
            out of everyone, the least it can do is get us to dinner on time.
        </p>
    </section>

    <section>
        <h2>Who&rsquo;s behind it</h2>
        <p>
            So far, just me, with design and editing help from my family. I&rsquo;m semi-retired from tech, and an urban
            design fan with no formal training.
        </p>
        <p>
            I pay for this myself, and it costs very little. I have no ties to any transit agency, tram maker or
            developer.
        </p>
        <p>
            I built this site with a lot of help from AI. All of the work is
            <a href="https://github.com/deanmoses/eastbaytrams">public on GitHub</a>.
        </p>
        <p>Want to join me? <a href={resolve('/contact')}>Tell me so</a>.</p>
    </section>
</main>
