<!--
@component
The front of the tram, small: the campaign's mark, beside its name in the header. It is the drawing of the tab icon, in
site/art/icon-small.html, with an outline, since the car's cream is nearly the page's own color. `--tram-height` on an
ancestor sets its size.
-->
<script lang="ts">
    // Names the clipping shape, so that two on a page do not share one.
    const id = $props.id();
</script>

<svg viewBox="74 289 273 307" aria-hidden="true">
    <clipPath {id}>
        <path
            d="M112,588 C92,588 82,576 82,548 C78,476 84,370 100,322 C106,304 118,297 136,297 L285,297 C303,297 315,304 321,322 C337,370 343,476 339,548 C339,576 329,588 309,588 Z"
        />
    </clipPath>
    <g clip-path="url(#{id})">
        <rect class="cream" x="60" y="290" width="301" height="310" />
        <rect class="roof" x="60" y="290" width="301" height="38" />
        <rect class="glass" x="106" y="346" width="209" height="82" rx="16" />
        <rect class="teal" x="60" y="446" width="301" height="160" />
        <rect class="stripe" x="60" y="446" width="301" height="12" />
        <path class="cream" d="M60,468 Q150,486 196,520 Q150,554 60,582 Z" />
        <path class="cream" d="M361,468 Q271,486 225,520 Q271,554 361,582 Z" />
        <circle class="roof" cx="210.5" cy="520" r="30" />
        <circle class="lamp" cx="210.5" cy="520" r="20" />
    </g>
    <path
        class="outline"
        d="M112,588 C92,588 82,576 82,548 C78,476 84,370 100,322 C106,304 118,297 136,297 L285,297 C303,297 315,304 321,322 C337,370 343,476 339,548 C339,576 329,588 309,588 Z"
    />
</svg>

<style>
    svg {
        display: block;
        height: var(--tram-height, 2.75rem);
        print-color-adjust: exact;
    }

    .outline {
        fill: none;
        stroke: var(--green);
        stroke-width: 9;
    }

    .cream {
        fill: var(--cream);
    }

    .roof {
        fill: var(--color-livery-roof-charcoal);
    }

    .glass {
        fill: var(--color-tram-window-glass);
    }

    .teal {
        fill: var(--teal);
    }

    .stripe {
        fill: var(--color-landscape-poppy-ochre);
    }

    .lamp {
        fill: var(--color-tram-lamp-glow);
    }
</style>
