<!--
@component
What may be reused from the site and on what terms, how the site counts its visits, and what happens to a letter sent to the campaign. The footer links here. The
terms are those of the repo's README.md, and site/CLAUDE.md says what the analytics are, under "Rules".
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
</script>

<PageHead
    title="Reuse and privacy"
    description="Our drawings and writing are free for anyone to use, for anything. We don’t sell your data, show you ads or use cookies."
/>

<main>
    <PageTitle title="Reuse and privacy" />

    <section>
        <h2>Reuse</h2>
        <p>We want to spread the word, so we make as much of our work free to reuse as we can.</p>
        <ul>
            <li>
                <b>Our drawings and writing</b> are in the public domain, under
                <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>. Use them for anything, without
                asking. If you have room, mention eastbaytrams.org: it helps spread the word.
            </li>
            <li><b>Photographs</b> each have their own terms, given beside the photograph.</li>
            <li>
                <b>Bus route data</b> comes from AC Transit and the Emery Go-Round, who keep their rights in it.
            </li>
        </ul>
    </section>

    <section>
        <h2>Privacy</h2>
        <p>We don&rsquo;t sell your data, show you ads or follow you around the web.</p>
        <p>
            Cloudflare hosts the site and counts its visits for us, without cookies. No other company is involved in
            running the site.
        </p>
        <p>
            If you <a href={resolve('/contact')}>write to us</a>, a forwarding service, Mailcast, carries your email to
            our inbox. We use your address to write back, and for nothing else.
        </p>
    </section>
</main>

<style>
    /* Most items run to two lines or more, so a gap shows where each starts. */
    li + li {
        margin-top: var(--space-xs);
    }
</style>
