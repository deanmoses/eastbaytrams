<!--
@component
A line's name in a table's row header. A numbered tram's is on two lines, its number linked and its name under it:
"Route 1" over "The Hayward to Richmond line". Any other is one line. The two lines are the name alone, so a screen
reader that says the row's header with each cell says no more than the name.
-->
<script lang="ts">
    interface Props {
        /** A numbered tram's number, as `1`. */
        route?: string | undefined;
        /** The line's name: under the number where there is one, as "The Hayward to Richmond line", or alone. */
        name: string;
        /** Its page's address, made with `resolve()`. A line with no page has none, and is not linked. */
        href?: string | undefined;
    }

    let { route, name, href }: Props = $props();
    const lead = $derived(route === undefined ? name : `Route ${route}`);
</script>

{#if href === undefined}{lead}{:else}<a {href}>{lead}</a>{/if}
{#if route !== undefined}<span>{name}</span>{/if}

<style>
    span {
        display: block;
        font-weight: 400;
        font-size: var(--size-credit);
    }
</style>
