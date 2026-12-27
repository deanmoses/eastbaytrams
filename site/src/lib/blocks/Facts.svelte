<!--
@component
The facts at a glance, at the head of a page: a ruled list, the name of each fact beside it. A fact is a line of
words, or a row of names of which some are links.
-->
<script lang="ts" module>
    /** One fact: its name, and either its words or a row of names, each a link where it has an address. */
    export interface Fact {
        label: string;
        text?: string;
        /** The date the words are of, as the data has it, such as `1938-02-01`: the words are then marked up as a date. */
        date?: string;
        /** Names set in a row with commas between. An address is made with `resolve()`, and a name with none is not a link. */
        links?: { text: string; href: string | undefined }[];
    }
</script>

<script lang="ts">
    import DateInWords from './DateInWords.svelte';

    interface Props {
        facts: Fact[];
    }

    let { facts }: Props = $props();
</script>

<dl>
    {#each facts as fact (fact.label)}
        <div>
            <dt>{fact.label}</dt>
            <dd>
                {#if fact.date === undefined}{fact.text}{:else}<DateInWords date={fact.date} words={fact.text} />{/if}
                {#each fact.links ?? [] as link, index (link.text)}
                    {index === 0 ? '' : ', '}
                    {#if link.href === undefined}{link.text}{:else}<a href={link.href}>{link.text}</a>{/if}
                {/each}
            </dd>
        </div>
    {/each}
</dl>

<style>
    dl {
        margin: var(--space-l) 0 0;
        border-top: 2px solid var(--green);
        text-align: start;
    }

    div {
        display: flex;
        flex-wrap: wrap;
        gap: 0 var(--space-m);
        padding: var(--space-xs) 0;
        border-bottom: 1px solid var(--khaki);
    }

    dt {
        flex: 0 0 9rem;
        font-family: var(--display);
        font-weight: 700;
        letter-spacing: var(--tracking-display);
        color: var(--brick);
    }

    dd {
        flex: 1 1 12rem;
        margin: 0;
    }
</style>
