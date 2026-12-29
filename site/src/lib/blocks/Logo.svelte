<!--
@component
The campaign's logo, beside its name in the header: the tram of the front page's poster, before the hills, on a square
tile. The icons draw the same scene, from site/art/tile.svg: change both together. `--logo-height` on an ancestor sets
its size.
-->
<script lang="ts">
    // Names the clipping shape, so that two on a page do not share one.
    const id = $props.id();
</script>

<svg viewBox="0 0 100 100" aria-hidden="true">
    <clipPath {id}>
        <rect width="100" height="100" rx="9" />
    </clipPath>
    <g clip-path="url(#{id})">
        <rect class="sky" width="100" height="100" />
        <path
            class="hills"
            d="M-2,47 C6,41 12,41 18,43 C27,35 36,31 45,33 C52,35 56,31 64,28 C74,25 82,30 88,34 C93,36 98,36 102,38 V102 H-2Z"
        />
        <path class="fold" d="M-2,60 C10,52 20,54 30,60 L30,102 H-2Z M58,60 C70,44 84,42 102,50 V102 H58Z" />
        <rect class="green" y="73" width="100" height="27" />
        <g transform="translate(6 24) scale(0.21)">
            <path class="rail" d="M520,245 L-80,363" />
            <path
                class="tram"
                d="M12,258 C10,215 20,140 38,94 C54,46 84,18 140,14 C190,10 226,22 262,38 L330,68 C376,88.3 396,110 402,150 C407,184 409,212 408,236 Q407.5,247 397,249 L214,285 C190,289.7 150,294 110,294 C84,294 60,292 40,289 Q14,286 12,258Z"
            />
            <path
                class="green"
                d="M32,162 C36,130 43,102 52,80 Q57,68 68,67.5 L190,64 Q204,63.6 202,76 L190,160 Q188.5,171 178,171 L41,172 Q31,172 32,162Z"
            />
            <path
                class="green"
                d="M208,164 C210,132 216,106 225,87 Q232,78 232,90 L232,164 Q232,172 224,172 L216,172 Q208,172 208,164Z"
            />
            <path
                class="green"
                d="M287,103 Q287,96 294,98.5 L342,118 Q349,121 349.5,128 L352,168 Q352,174 346,174 L294,173 Q287,173 287,166Z"
            />
            <path class="green" d="M246,90 Q246,84 252,86 L268,92 Q273,94 273,99 L273,258 L246,263.5Z" />
            <path class="green" d="M363,132 Q363,126 368,128.5 L379,134 Q383,136 383.5,141 L387,235.5 L367,239.5Z" />
            <path class="green" d="M24,202 L90,224 Q80,236 91,247 L27,268 Q20,236 24,202Z" />
            <path class="green" d="M190,202 L118,224 Q128,236 117,247 L192,268Z" />
            <circle class="cream" cx="104" cy="235.5" r="22" />
            <circle class="sky" cx="104" cy="235.5" r="14" />
        </g>
    </g>
</svg>

<style>
    svg {
        display: block;
        height: var(--logo-height, 3rem);
        print-color-adjust: exact;
    }

    .sky {
        fill: var(--color-landscape-poppy-ochre);
    }

    .hills {
        fill: var(--teal);
    }

    .fold {
        fill: var(--color-tram-bay-teal-deep);
    }

    .green {
        fill: var(--green);
    }

    .cream {
        fill: var(--cream);
    }

    .rail {
        stroke: var(--cream);
        stroke-width: 9;
    }

    /* The outline is drawn under the fill, so it shows only outside the car. */
    .tram {
        fill: var(--cream);
        stroke: var(--green);
        stroke-width: 15;
        paint-order: stroke;
    }
</style>
