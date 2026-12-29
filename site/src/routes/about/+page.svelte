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
            A network of trams that connects the whole East&nbsp;Bay, not one line on one street. Lunch in Temescal,
            dinner on Solano, a show downtown: walk to the tram and hop on, without a second thought.
        </p>
        <p>
            Trams are for everyone, in any weather, at any age. They&rsquo;re quiet and calm, and they belong on the
            kind of streets people love most, the ones made for walking.
        </p>
        <p>
            The East&nbsp;Bay had this once. Trams helped build these towns, and they&rsquo;re
            <a href={resolve('/history')}>part of who we are</a>.
        </p>
    </section>

    <section>
        <h2>Why now</h2>
        <p>
            In November 2026, Berkeley&rsquo;s City Council approved the permit for a new ferry terminal at the Marina.
            Imagine taking a tram to the boat.
        </p>
        <p>
            And there&rsquo;s <a href={resolve('/tram')}>a new kind of tram</a>, small and light, like the one being
            developed in Coventry, England.
        </p>
        <p>
            Ours would drive themselves. Without a driver to pay for on every tram, we could afford to run one every few
            minutes. Yes, that&rsquo;s AI, and AI scares the bejeesus out of a lot of people. But if it&rsquo;s coming
            anyway, let&rsquo;s get something good out of it: a tram that&rsquo;s there when you want one.
        </p>
    </section>

    <section>
        <h2>Who&rsquo;s behind it</h2>
        <p>
            The campaign is just beginning. Dean Moses, who has lived in Berkeley for 22 years and talked about trams
            for many of them, started it in late 2026, with design and editing help from family. Dean is semi-retired
            from tech, and an urban design fan with no formal training.
        </p>
        <p>
            Dean pays the costs, which are small, and has no ties to any transit agency, tram maker or developer. All of
            the work is
            <a href="https://github.com/deanmoses/eastbaytrams">public on GitHub</a>.
        </p>
    </section>

    <section>
        <h2>Count me in</h2>
        <p>
            This belongs to everyone who wants trams back. Want them in your town? Want to get involved?
            <a href={resolve('/contact')}>Tell us so</a>.
        </p>
        <p>Writing a story? <a href={resolve('/contact')}>Get in touch</a>.</p>
    </section>
</main>
