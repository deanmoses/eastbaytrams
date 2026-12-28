<!--
@component
The known weak spots of the old network's data: what is a guess, what is missing, what has no day, what a source
disputes or nobody read, and the faults that are known and let stand. All of it is worked out from the records as the
page is built, so none of it is written here. A development page: the build leaves it out.
-->
<script lang="ts">
    import { resolve } from '$app/paths';
    import MapFigure from '#lib/blocks/MapFigure.svelte';
    import PageTitle from '#lib/blocks/PageTitle.svelte';
    import NetworkMap from '#lib/map/NetworkMap.svelte';
    import { projection } from '#lib/map/drawing.ts';
    import type { Frame, Label } from '#lib/map/types.ts';
    import type { Named } from '#lib/rail/quality.ts';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();

    // Berkeley and Oakland, where most of the rings are.
    const close: Frame = [-122.307, 37.793, -122.23, 37.898];
    const wide = 1200;
    const narrow = 800;

    /** Each ring's number, set beside it on a drawing of this frame and width. */
    function numbers(frame: Frame, width: number, size: number): Label[] {
        const view = projection(frame, width);
        return data.marks.map((at, index) => {
            const [x, y] = view.xy(at);
            return { text: String(index + 1), px: [x + 16, y + size / 3], size, anchor: 'start', halo: true };
        });
    }

    /** Where a name leads: a route's page, or the page of another site where a claim can be checked. */
    const hrefOf = (named: Named): string | undefined =>
        named.slug === undefined ? named.url : resolve('/dev/services/[slug]', { slug: named.slug });
</script>

<svelte:head>
    <title>Data quality · Development</title>
</svelte:head>

{#snippet name(named: Named)}
    {#if hrefOf(named) === undefined}{named.text}{:else}<a href={hrefOf(named)}>{named.text}</a>{/if}
{/snippet}

<main>
    <PageTitle title="Data quality" above={{ href: resolve('/dev'), text: 'Development pages' }}>
        <p>
            Where the data of the old network is weak: what is a guess, what is missing, what has no date, and what a
            source disputes or nobody has read. Every line below is worked out from the records each time the site is
            built, so a weak spot leaves this page when its record is mended.
        </p>
        <p>
            What no record can hold is not here, such as a line of the 1920s that nobody has found. That is in two
            research files of the repository: <code>docs/research/open-questions.md</code> and
            <code>docs/research/missing-lines.md</code>.
        </p>
    </PageTitle>

    <section>
        <h2>In short</h2>
        <table>
            <thead>
                <tr><th scope="col">Weak spot</th><th scope="col">How many</th></tr>
            </thead>
            {#each data.groups as group (group.title)}
                <tbody>
                    <tr><th scope="rowgroup" colspan="2">{group.title}</th></tr>
                    {#each group.sections as section (section.id)}
                        <tr>
                            <td><a href="#{section.id}">{section.title}</a></td>
                            <td class="count">{section.items.length}</td>
                        </tr>
                    {/each}
                </tbody>
            {/each}
        </table>
    </section>

    {#each data.groups as group (group.title)}
        <h2>{group.title}</h2>
        {#each group.sections as section (section.id)}
            <section id={section.id}>
                <h3>{section.title}: {section.items.length}</h3>
                <p>{section.about}</p>
                {#if section.items.length === 0}
                    <p>None.</p>
                {:else}
                    <svelte:element this={section.numbered === true ? 'ol' : 'ul'}>
                        {#each section.items as item, index (index)}
                            <li>
                                <strong>{@render name(item.subject)}</strong>{#if item.where !== undefined}: {item.where}{/if}
                                {#each item.says as words, at (at)}
                                    <span class="says">{words}</span>
                                {/each}
                                {#if item.riders !== undefined}
                                    <small>
                                        {item.riders.label}:
                                        {#each item.riders.named as named, at (at)}
                                            {at > 0 ? '; ' : ''}{@render name(named)}
                                        {/each}
                                    </small>
                                {/if}
                            </li>
                        {/each}
                    </svelte:element>
                {/if}
            </section>

            {#if section.id === 'rails-guessed' || section.id === 'rails-fitted'}
                <MapFigure
                    caption={section.id === 'rails-guessed'
                        ? 'At full strength: the lines no source shows.'
                        : 'At full strength: the lines fitted to what a source shows without naming the street.'}
                >
                    <NetworkMap
                        network={data.network}
                        water={data.water}
                        frame={data.frame}
                        width={wide}
                        lit={{ basis: [section.id === 'rails-guessed' ? 'guessed' : 'inferred'] }}
                        alt={section.id === 'rails-guessed'
                            ? 'The whole old network, with the guessed lines at full strength and the rest faint.'
                            : 'The whole old network, with the fitted lines at full strength and the rest faint.'}
                    />
                </MapFigure>
            {:else if section.id === 'shape' && data.marks.length > 0}
                <MapFigure caption="The whole network. Each ring is numbered as in the list above.">
                    <NetworkMap
                        network={data.network}
                        water={data.water}
                        frame={data.frame}
                        width={wide}
                        marks={data.marks}
                        labels={numbers(data.frame, wide, 15)}
                        alt="The whole old network, with a ring at each place where the shape of a line looks wrong."
                    />
                </MapFigure>
                <MapFigure caption="Berkeley and Oakland, closer.">
                    <NetworkMap
                        network={data.network}
                        water={data.water}
                        frame={close}
                        width={narrow}
                        marks={data.marks}
                        labels={numbers(close, narrow, 17)}
                        alt="Berkeley and Oakland, with a ring at each place where the shape of a line looks wrong."
                    />
                </MapFigure>
            {/if}
        {/each}
    {/each}
</main>

<style>
    h2 {
        margin-top: var(--space-section);
    }

    section {
        margin-top: var(--space-xl);
    }

    li {
        margin-top: var(--space-s);
    }

    .says,
    small {
        display: block;
    }

    .count {
        text-align: right;
    }
</style>
