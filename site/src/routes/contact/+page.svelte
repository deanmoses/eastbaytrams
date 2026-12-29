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
    description="Tell us you want trams back, ask a question for a story, or add to our history of the East Bay’s trams and trains. Here is where to write."
/>

<main>
    <PageTitle title="Get in touch">
        <p>Pick the email address that fits.</p>
    </PageTitle>

    <section>
        <h2>Count me in</h2>
        <p>Want trams back in your town? Want to get involved in the campaign? Tell us so.</p>
        <p class="address"><a href={letter(MAIL.hello, 'Count me in')}>{MAIL.hello}</a></p>
    </section>

    <section>
        <h2>Press</h2>
        <p>
            Writing about transit or urban development? Our <a href={resolve('/press')}>press page</a> has facts, quotes and
            pictures.
        </p>
        <p class="address"><a href={letter(MAIL.press, 'Press')}>{MAIL.press}</a></p>
    </section>

    <section>
        <h2>Know something we don&rsquo;t?</h2>
        <p>
            Our information on the East Bay&rsquo;s historic rail network is pieced together from old maps, newspapers
            and company records, and it has gaps and errors. Notice a line is missing or a date is wrong? Have
            photographs to share?
        </p>
        <p class="address"><a href={letter(MAIL.history, 'The historic lines')}>{MAIL.history}</a></p>
    </section>

    <section>
        <h2>Anything else</h2>
        <p class="address"><a href="mailto:{MAIL.hello}">{MAIL.hello}</a></p>
    </section>
</main>

<style>
    /* The address is set in the text's own face, a step larger: in the title face it is capitals, as loud as the
       heading over it and hard to read as an address. */
    .address {
        font-size: var(--size-lead);
        overflow-wrap: anywhere;
    }
</style>
