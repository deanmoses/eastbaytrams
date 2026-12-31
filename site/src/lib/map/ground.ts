// The ground of every map the site draws, described once: which layers lie under the historic lines, in what order,
// and each one's color and strength. NetworkMap.svelte, the share pictures of ../share/card.ts and the checking page,
// /dev/base-map, all draw their ground from `groundLayers()`, so the order or a strength is changed here and nowhere
// else. The historic lines are not here: on a page their look follows the pointer, the keyboard and the scale, which
// only CSS knows, and a share picture sets its own weights for a small picture. NetworkMap.svelte and card.ts hold them.
import type { Street } from './types.ts';

/** A color of style/colors.tokens.json, by the name of its CSS variable without `--color-`. */
export type Token =
    | 'lettering-paper'
    | 'lettering-letter-green'
    | 'lettering-outline-khaki'
    | 'livery-bay-teal'
    | 'landscape-meadow-green';

/** The paper every map is drawn on, and what a pale color is mixed into. */
const PAPER: Token = 'lettering-paper';

/**
 * Where a map is drawn: on a page of the site, on a share picture, or on the checking page. They differ only in how
 * heavy the streets are, each for its own size, and a share picture is too small for the minor streets.
 */
export type Medium = 'page' | 'card' | 'check';

/** A color, at full strength or as a share of it mixed into the paper, which is not see-through. */
interface Tint {
    token: Token;
    /** The share of the color in the mix, from 0 to 1. Left out, the color itself. */
    share?: number;
}

/** A line's width in px on each kind of map, and how see-through it is. A map with no width leaves the layer out. */
interface Line {
    token: Token;
    width: Partial<Record<Medium, number>>;
    /** Left out, the line is solid. A street is see-through, not mixed, so that it darkens whatever it crosses. */
    opacity?: Partial<Record<Medium, number>>;
}

/** The shapes of the ground a layer may fill or follow. */
type Shape = 'built' | 'green' | 'water' | 'piers' | Street['class'];

type Described = { shape: Shape } & (
    { fill: Tint; edge?: { token: Token; width: number }; evenodd?: true } | { line: Line }
);

/**
 * The layers, the lowest first.
 *
 * - Built ground, such as a campus, lies under the green, which is not see-through: a campus's land in the hills is
 *   green.
 * - Both lie under the water: a shoreline park's outline takes in the water it looks on, and a reservoir in the hills
 *   must not show the green through it.
 * - The water's thin edge in its own color closes the hairline seams between neighboring bodies of water.
 * - A pier lies over the water it stood in, and over the land that has since been filled round it.
 * - Freeways lie under the main streets. Brick is left for the tram lines, so the streets are the ink thinned out.
 */
const GROUND: Described[] = [
    { shape: 'built', fill: { token: 'lettering-outline-khaki', share: 0.28 } },
    { shape: 'green', fill: { token: 'landscape-meadow-green', share: 0.35 } },
    {
        shape: 'water',
        fill: { token: 'livery-bay-teal' },
        edge: { token: 'livery-bay-teal', width: 1.5 },
        evenodd: true,
    },
    {
        shape: 'piers',
        fill: { token: 'lettering-outline-khaki', share: 0.45 },
        edge: { token: 'lettering-outline-khaki', width: 1.5 },
    },
    {
        shape: 'minor',
        line: { token: 'lettering-letter-green', width: { page: 0.8, check: 0.5 }, opacity: { page: 0.3, check: 0.3 } },
    },
    { shape: 'freeway', line: { token: 'lettering-outline-khaki', width: { page: 5, card: 5, check: 4 } } },
    {
        shape: 'major',
        line: {
            token: 'lettering-letter-green',
            width: { page: 1.8, card: 1.6, check: 1.3 },
            opacity: { page: 0.6, card: 0.4, check: 0.6 },
        },
    },
];

/** The ground's shapes as SVG path data. One left out or empty is not drawn. */
export interface GroundShapes {
    built?: string | undefined;
    green?: string | undefined;
    water?: string | undefined;
    piers?: string | undefined;
    streets?: { class: Street['class']; d: string }[] | undefined;
}

/** One layer ready to draw: a path and the attributes it is drawn with. A color is whatever `color` gave. */
export interface GroundLayer {
    shape: Shape;
    d: string;
    /** Left out for a line, which has no fill. */
    fill?: string;
    stroke?: string;
    width?: number;
    opacity?: number;
    evenodd?: true;
}

/** How a kind of drawing writes a color: `share` is the share of it mixed into the paper, or nothing for all of it. */
export type Color = (token: Token, share?: number) => string;

/** A color for a page, where CSS has the tokens as variables: no color value is written. */
export const cssColor: Color = (token, share) =>
    share === undefined
        ? `var(--color-${token})`
        : `color-mix(in srgb, var(--color-${token}) ${String(Math.round(share * 1000) / 10)}%, var(--color-${PAPER}))`;

/**
 * A color for a drawing with no CSS, as a hex value: `hex` gives a token's own. The mix is the one CSS's color-mix
 * makes in sRGB.
 */
export function hexColor(hex: (token: Token) => string): Color {
    const parts = (value: string): number[] => [1, 3, 5].map((at) => Number.parseInt(value.slice(at, at + 2), 16));
    return (token, share) => {
        if (share === undefined) return hex(token);
        const [from, to] = [parts(hex(token)), parts(hex(PAPER))];
        return `#${from
            .map((part, at) =>
                Math.round(part * share + (to[at] ?? 0) * (1 - share))
                    .toString(16)
                    .padStart(2, '0'),
            )
            .join('')}`;
    };
}

/**
 * The ground's layers in the order to draw them, the lowest first. `weight` is how many times their usual width the
 * streets are drawn, for a map that shows a small area at the size of the screen.
 */
export function groundLayers(shapes: GroundShapes, medium: Medium, color: Color, weight = 1): GroundLayer[] {
    const round = (value: number): number => Math.round(value * 100) / 100;
    return GROUND.flatMap((layer): GroundLayer[] => {
        const { shape } = layer;
        const d =
            shape === 'built' || shape === 'green' || shape === 'water' || shape === 'piers'
                ? shapes[shape]
                : shapes.streets?.find((street) => street.class === shape)?.d;
        if (d === undefined || d === '') return [];
        if ('fill' in layer) {
            return [
                {
                    shape,
                    d,
                    fill: color(layer.fill.token, layer.fill.share),
                    ...(layer.edge !== undefined ? { stroke: color(layer.edge.token), width: layer.edge.width } : {}),
                    ...(layer.evenodd === true ? { evenodd: true as const } : {}),
                },
            ];
        }
        const width = layer.line.width[medium];
        if (width === undefined) return [];
        const opacity = layer.line.opacity?.[medium];
        return [
            {
                shape,
                d,
                stroke: color(layer.line.token),
                width: round(width * weight),
                ...(opacity === undefined ? {} : { opacity }),
            },
        ];
    });
}

/** The layers as SVG markup, for a drawing that is a string. A page draws them with Ground.svelte. */
export function groundSvg(layers: GroundLayer[]): string {
    return layers
        .map((layer) =>
            [
                `<path d="${layer.d}" fill="${layer.fill ?? 'none'}"`,
                layer.evenodd === true ? ' fill-rule="evenodd"' : '',
                layer.stroke === undefined ? '' : ` stroke="${layer.stroke}" stroke-width="${String(layer.width)}"`,
                layer.opacity === undefined ? '' : ` stroke-opacity="${String(layer.opacity)}"`,
                ' stroke-linejoin="round" stroke-linecap="round"/>',
            ].join(''),
        )
        .join('');
}
