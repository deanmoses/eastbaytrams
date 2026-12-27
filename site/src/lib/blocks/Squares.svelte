<!--
@component
A row of brick squares, the rule that sits under a title. `--squares-margin` on an ancestor sets the space above
and below it.
-->
<div class="squares" aria-hidden="true"></div>

<style>
    .squares {
        --size: clamp(10px, 1.6vw, 16px);

        width: calc(var(--size) * 17);
        max-width: 100%;
        height: var(--size);
        margin: var(--squares-margin, var(--space-l)) auto;

        /* The squares are a background, which a printer would leave out. */
        print-color-adjust: exact;
        background: linear-gradient(90deg, var(--brick) 50%, transparent 50%) 0 0 / calc(var(--size) * 2) 100% repeat-x;
    }
</style>
