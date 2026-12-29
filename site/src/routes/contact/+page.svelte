<!--
@component
Where to write to the campaign, by what the letter is about. The footer links here. The addresses are in
src/lib/site.ts, and each is a role, never a person.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import PageHead from '#lib/blocks/PageHead.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import { MAIL } from '#lib/site.ts';

    /** A link that opens a letter to an address, with its subject filled in. */
    const letter = (to: string, subject: string): string => `mailto:${to}?subject=${encodeURIComponent(subject)}`;
</script>

<PageHead
    title="Get in touch"
    description="Tell us you want trams back, ask a question for a story, add to our history of the old lines, or ask about using our work."
/>

<main>
    <PageTitle title="Get in touch">
        <p>We&rsquo;d like to hear from you. Pick the address that fits, and write.</p>
    </PageTitle>

    <section>
        <h2>Count me in</h2>
        <p>
            Want trams back in your town? Tell us so, and tell us which town. A campaign like this runs on people saying
            it out loud.
        </p>
        <p class="address"><a href={letter(MAIL.hello, 'Count me in')}>{MAIL.hello}</a></p>
    </section>

    <section>
        <h2>Press</h2>
        <p>
            Writing about trams in the East Bay, the old ones or the ones to come? We&rsquo;re glad to talk, and to send
            drawings and maps.
        </p>
        <p class="address"><a href={letter(MAIL.press, 'Press')}>{MAIL.press}</a></p>
    </section>

    <section>
        <h2>Know something we don&rsquo;t?</h2>
        <p>
            Our history of the old lines is pieced together from old maps, newspapers and company records, and it has
            gaps. If a line is missing or a date is wrong, or you have a photograph of the trams, write to us. Tell us
            where you read it or saw it, if you can.
        </p>
        <p class="address"><a href={letter(MAIL.history, 'The old lines')}>{MAIL.history}</a></p>
    </section>

    <section>
        <h2>Use our work</h2>
        <p>
            Our drawings and writing are free to use for anything, without asking.
            <a href={resolve('/reuse')}>Reuse and privacy</a> has the terms. For anything they don&rsquo;t cover, write to
            us.
        </p>
        <p class="address"><a href={letter(MAIL.hello, 'Using your work')}>{MAIL.hello}</a></p>
    </section>
</main>

<style>
    /* The address is what the section is for, so it is set larger than the text round it. */
    .address {
        font-family: var(--display);
        font-weight: 700;
        font-size: var(--size-lead);
        letter-spacing: var(--tracking-display);
        overflow-wrap: anywhere;
    }
</style>
