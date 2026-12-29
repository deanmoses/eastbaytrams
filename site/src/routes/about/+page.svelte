<!--
@component
What the campaign wants, why now, who is behind it and how to join. The footer links here. It is about the campaign,
and its founder is a short part of it. It is the one page that names the founder.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
</script>

<PageHead
    title="About the campaign"
    description="East Bay Trams is a campaign to bring trams back to the East Bay. What it wants, why now, and who is behind it."
/>

<main>
    <PageTitle title="About the campaign">
        <p>East&nbsp;Bay Trams is a campaign to bring trams back to the East&nbsp;Bay.</p>
    </PageTitle>

    <section>
        <h2>What we want</h2>
        <p>
            A network of trams that connects the whole East&nbsp;Bay. Lunch in Temescal, dinner on Solano, a show at the
            Fox: walk to the tram and hop on, without a second thought.
        </p>
        <p>
            Trams are for everyone, in any weather, at any age. They&rsquo;re quiet and calm, and they belong on the
            kind of streets people love most, the ones made for walking.
        </p>
        <p>
            The East&nbsp;Bay had this once. In many neighborhoods, <a href={resolve('/trams-came-first')}>
                the trams came first
            </a>. The people who owned the lines also owned open land, so they ran a tram out to it, then sold lots for
            houses along the way. Rockridge and Grand Lake grew up around the tram. Trams are
            <a href={resolve('/history')}>part of who we are</a>.
        </p>
    </section>

    <section>
        <h2>Why now</h2>
        <p>
            In November 2026, Berkeley&rsquo;s City Council approved the permit for a new ferry terminal at the Marina.
            We love it! We&rsquo;d love it even more if we could take a tram to the ferry.
        </p>
        <p>
            And there&rsquo;s <a href={resolve('/tram')}>a new kind of tram</a>, like the one being developed in
            Coventry, England. It&rsquo;s small and light, so its tracks can be shallow. Most of the pipes under the
            street can stay where they are, and that makes it cheaper to build.
        </p>
        <p>
            Ours would drive themselves. Without a driver to pay for on every tram, we could afford to run one every few
            minutes. Yes, that takes some AI, and AI scares the bejeesus out of a lot of people. But if it&rsquo;s
            coming anyway, let&rsquo;s get something good out of it: a tram that&rsquo;s there when you want one.
        </p>
    </section>

    <section>
        <h2>Who&rsquo;s behind it</h2>
        <p>
            The campaign was started in late 2026 by Berkeley resident Dean Moses. He has lived here for 22 years and
            talked about trams for many of them. He is semi-retired from tech, and an urban design fan with no formal
            training.
        </p>
        <p>
            He pays the costs, which are small, and has no ties to any transit agency, tram maker or property developer.
        </p>
        <p>
            All of the work is <a href="https://github.com/deanmoses/eastbaytrams">public on GitHub</a>.
        </p>
    </section>

    <section>
        <h2>Count me in</h2>
        <p>
            It will take a lot of us to bring trams back. Want them in your town? Want to get involved?
            <a href={resolve('/contact')}>Tell us so</a>.
        </p>
        <p>Writing a story? <a href={resolve('/contact')}>Get in touch</a>.</p>
    </section>
</main>
