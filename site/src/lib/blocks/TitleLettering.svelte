<!--
@component
A page's title in the lettering dress from .claude/rules/visual-style.md: green letters with a khaki outline, a small
line above, a row of brick squares and a motto below. It holds the page's one <h1>. `--title-size` on an ancestor
sets the size of the title.
-->
<script lang="ts">
    import Squares from './Squares.svelte';

    interface Props {
        /** The small line above the title. */
        kicker: string;
        /** The page's one <h1>. */
        title: string;
        /** The line under the squares. */
        motto: string;
    }

    let { kicker, title, motto }: Props = $props();
</script>

<p class="kicker">{kicker}</p>
<h1>{title}</h1>
<Squares />
<p class="motto">{motto}</p>

<style>
    .kicker,
    .motto {
        margin: 0;
        font-family: var(--display);
        font-weight: 700;
        color: var(--green);
        letter-spacing: var(--tracking-lettering);
    }

    .kicker {
        font-size: var(--size-kicker);
    }

    .motto {
        font-size: var(--size-motto);
        line-height: 1.25;
    }

    h1 {
        margin: 0.14em 0 0.2em;
        font: 700 var(--title-size, var(--size-title-plate)) / 0.78 var(--display);
        color: var(--green);
        -webkit-text-stroke: 0.068em var(--khaki);
        paint-order: stroke fill;
        stroke-linejoin: round;
        text-wrap: balance;

        /* A printer would darken the pale outline to save ink. */
        print-color-adjust: exact;
    }
</style>
