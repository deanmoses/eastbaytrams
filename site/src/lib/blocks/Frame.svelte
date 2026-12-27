<!--
@component
The double border from .claude/rules/visual-style.md: a wide gold band outside a thin green line. It holds whatever
is put inside it, and keeps a gutter between itself and the edge of the page. `--frame-max` on an ancestor sets the
widest it grows; with none it fills the page.
-->
<script lang="ts">
    import type { Snippet } from 'svelte';

    interface Props {
        children: Snippet;
    }

    let { children }: Props = $props();
</script>

<div class="frame">{@render children()}</div>

<style>
    .frame {
        --band: clamp(8px, 1.6vw, 16px);
        --gutter-outside: clamp(0.75rem, 3vw, 2rem);

        /* What is inside may be placed against the frame's edges and behind its other contents, and is cut off at
		   the band. */
        position: relative;
        isolation: isolate;
        overflow: hidden;
        width: calc(100% - 2 * var(--gutter-outside));
        max-width: var(--frame-max, none);
        margin: var(--gutter-outside) auto;
        border: var(--band) solid var(--gold);
        border-radius: 10px;

        /* Printed, the frame is never cut in two by the foot of a sheet. */
        break-inside: avoid;
    }

    /* The thin green line inside the gold band. */
    .frame::before {
        content: '';
        position: absolute;
        inset: 6px;
        z-index: 2;
        border: 2px solid var(--green);
        pointer-events: none;
    }
</style>
