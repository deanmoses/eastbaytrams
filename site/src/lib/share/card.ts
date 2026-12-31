// Draws a page's share picture: what a link to the page shows in a preview, 1200 by 630. The page's title in the
// campaign's lettering, beside its photograph or its map where it has one, and over the tram where it has neither.
// It reads no file: built.ts hands it the font, the colors, the tram and the photograph. Lettering is drawn as
// shapes from the font's own outlines, so the picture is the same on any machine and needs no browser.
// .claude/rules/page-heads.md says more.
import type { Font } from 'opentype.js';
import sharp from 'sharp';
import type { OverlayOptions } from 'sharp';
import { baseDrawing, drawing, projection, waterPath } from '../map/drawing.ts';
import type { Base, Frame, Network, Point, Selection, Water } from '../map/types.ts';

/** The size link previews expect, in px. */
const CARD = { width: 1200, height: 630 };

/** The colors a card is drawn in, each a hex value from style/colors.tokens.json. */
export interface Palette {
    paper: string;
    green: string;
    khaki: string;
    brick: string;
    gold: string;
    teal: string;
    blue: string;
    meadow: string;
}

/** A page's map on its card. */
export interface CardMap {
    frame: Frame;
    /** The lines that are the page's subject. Left out, every line is drawn at full strength. */
    lit: Selection | undefined;
    /** Places to ring. */
    marks: Point[];
}

/** What a card shows beside its title. */
export type CardPicture =
    { kind: 'photo'; file: Buffer; credit: string | undefined } | { kind: 'map'; map: CardMap } | { kind: 'tram' };

/** What every card is drawn with. */
export interface Kit {
    font: Font;
    colors: Palette;
    /** The tram's side drawing, as SVG. */
    tram: string;
    network: Network;
    water: Water[];
    base: (frame: Frame) => Base;
}

const BAND = 14;
/** Where the picture starts, from the left, on a card with a photograph or a map. */
const SPLIT = 572;
const MARGIN = 54;
/** The sizes a title is tried at, largest first, in px. */
const SIZES = [84, 76, 68, 62, 56, 50, 45, 40, 36, 32];
const LEADING = 0.98;
/** The outline round the title's letters, as a share of their size: .claude/rules/visual-style.md gives it. */
const OUTLINE = 0.034;

/** Lettering as one SVG path, set from a baseline. `anchor` is where `x` falls in it. */
function lettering(
    font: Font,
    text: string,
    {
        x,
        y,
        size,
        spacing = 0,
        anchor = 'start',
    }: { x: number; y: number; size: number; spacing?: number; anchor?: 'start' | 'middle' },
): string {
    const options = { letterSpacing: spacing };
    const wide = font.getAdvanceWidth(text, size, options) - spacing * size;
    return font.getPath(text, anchor === 'middle' ? x - wide / 2 : x, y, size, options).toPathData({
        flipY: false,
        decimalPlaces: 1,
    });
}

/** A title broken into lines no wider than `width`, at the largest size at which they also fit `height`. */
export function fitted(font: Font, title: string, width: number, height: number): { size: number; lines: string[] } {
    const words = title.split(' ');
    let last: { size: number; lines: string[] } = { size: SIZES.at(-1) ?? 32, lines: [title] };
    for (const size of SIZES) {
        const lines: string[] = [];
        for (const word of words) {
            const line = lines.at(-1);
            if (line !== undefined && font.getAdvanceWidth(`${line} ${word}`, size) <= width) {
                lines[lines.length - 1] = `${line} ${word}`;
            } else {
                lines.push(word);
            }
        }
        last = { size, lines };
        const fits = lines.every((line) => font.getAdvanceWidth(line, size) <= width);
        if (fits && lines.length * size * LEADING <= height) break;
    }
    return last;
}

/** The frame widened or heightened about its middle to the shape of a box, with a little room round it. */
export function framed([west, south, east, north]: Frame, width: number, height: number): Frame {
    const squash = Math.cos((((south + north) / 2) * Math.PI) / 180);
    const room = 1.12;
    let across = (east - west) * squash * room;
    let up = (north - south) * room;
    if (across / up < width / height) across = (up * width) / height;
    else up = (across * height) / width;
    const [lon, lat] = [(west + east) / 2, (south + north) / 2];
    return [lon - across / squash / 2, lat - up / 2, lon + across / squash / 2, lat + up / 2];
}

/** A share of one hex color mixed into another, as CSS's color-mix does in sRGB: the picture's renderer has none. */
function mixed(color: string, into: string, share: number): string {
    const parts = (hex: string): number[] => [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));
    const [from, to] = [parts(color), parts(into)];
    return `#${from
        .map((part, at) =>
            Math.round(part * share + (to[at] ?? 0) * (1 - share))
                .toString(16)
                .padStart(2, '0'),
        )
        .join('')}`;
}

/** The map of a card as SVG, to fill a box of this size. */
function mapOf(kit: Kit, { frame, lit, marks }: CardMap, width: number, height: number): string {
    const { colors } = kit;
    const shown = framed(frame, width, height);
    const view = projection(shown, width);
    const drawn = drawing(kit.network, view, undefined, lit);
    const ground = baseDrawing(kit.base(shown), view);
    const ink = (kind: string): string => (kind === 'tram' ? colors.brick : colors.blue);
    const dash = (kind: string): string => (kind === 'key' ? ' stroke-dasharray="11 6" stroke-linecap="butt"' : '');
    const faint = drawn.lines.filter((line) => !line.lit);
    const bright = drawn.lines.filter((line) => line.lit);
    const streets = ground.streets
        .filter((street) => street.class !== 'minor')
        .map(
            (street) =>
                `<path d="${street.d}" fill="none" stroke="${street.class === 'freeway' ? colors.khaki : colors.green}" stroke-width="${street.class === 'freeway' ? '5' : '1.6'}" stroke-opacity="${street.class === 'freeway' ? '1' : '0.4'}"/>`,
        );
    return [
        `<rect width="${String(width)}" height="${String(height)}" fill="${colors.paper}"/>`,
        // The ground as NetworkMap.svelte draws it, in its order and its strengths: built ground, the green over it,
        // and the water over both, since a shoreline park's outline takes in the water it looks on.
        `<path d="${ground.built}" fill="${mixed(colors.khaki, colors.paper, 0.28)}"/>`,
        `<path d="${ground.areas}" fill="${mixed(colors.meadow, colors.paper, 0.35)}"/>`,
        `<path d="${waterPath(kit.water, view)}" fill-rule="evenodd" fill="${colors.teal}" stroke="${colors.teal}" stroke-width="1.5"/>`,
        ...streets,
        `<g fill="none" stroke-linejoin="round" stroke-linecap="round">`,
        `<path d="${drawn.lines.map((line) => line.d).join('')}" stroke="${colors.paper}" stroke-width="${bright.length > 0 && faint.length > 0 ? '7' : '9'}"/>`,
        ...faint.map(
            (line) =>
                `<path d="${line.d}" stroke="${ink(line.kind)}" stroke-width="3.5" stroke-opacity="0.45"${dash(line.kind)}/>`,
        ),
        ...(faint.length > 0
            ? bright.map((line) => `<path d="${line.d}" stroke="${colors.paper}" stroke-width="13"/>`)
            : []),
        ...bright.map(
            (line) =>
                `<path d="${line.d}" stroke="${ink(line.kind)}" stroke-width="${faint.length > 0 ? '7' : '4.5'}"${dash(line.kind)}/>`,
        ),
        `</g>`,
        ...marks.map((mark) => {
            const [x, y] = view.xy(mark);
            // The brick dot a trace's own page marks its place with, on a paper edge.
            return `<circle cx="${String(Math.round(x))}" cy="${String(Math.round(y))}" r="20" fill="${colors.brick}" stroke="${colors.paper}" stroke-width="6"/>`;
        }),
    ].join('');
}

/** The row of brick squares, from its left end. */
function squares(colors: Palette, x: number, y: number, count: number): string {
    return Array.from(
        { length: count },
        (_, at) => `<rect x="${String(x + at * 24)}" y="${String(y)}" width="12" height="12" fill="${colors.brick}"/>`,
    ).join('');
}

/** The title's lines as SVG, with the outline the campaign's lettering has. */
function titleOf(
    kit: Kit,
    lines: string[],
    size: number,
    at: { x: number; top: number; anchor: 'start' | 'middle' },
): string {
    const d = lines
        .map((line, index) =>
            // A capital stands 0.7 of the size above its baseline.
            lettering(kit.font, line, {
                x: at.x,
                y: at.top + size * 0.74 + index * size * LEADING,
                size,
                anchor: at.anchor,
            }),
        )
        .join('');
    return `<path d="${d}" fill="${kit.colors.green}" stroke="${kit.colors.khaki}" stroke-width="${String(Math.max(3, size * OUTLINE * 2))}" stroke-linejoin="round" paint-order="stroke"/>`;
}

/** The card as a JPEG. */
export async function cardOf(kit: Kit, title: string, picture: CardPicture): Promise<Buffer> {
    const { colors, font } = kit;
    const { width, height } = CARD;
    const inner = { left: BAND, top: BAND, width: width - 2 * BAND, height: height - 2 * BAND };
    const head = (x: number, anchor: 'start' | 'middle'): string =>
        `<path d="${lettering(font, 'EAST BAY TRAMS', { x, y: 92, size: 27, spacing: 0.08, anchor })}" fill="${colors.green}"/>`;
    const border = [
        `<rect x="${String(BAND / 2)}" y="${String(BAND / 2)}" width="${String(width - BAND)}" height="${String(height - BAND)}" fill="none" stroke="${colors.gold}" stroke-width="${String(BAND)}"/>`,
        `<rect x="${String(BAND + 7)}" y="${String(BAND + 7)}" width="${String(inner.width - 14)}" height="${String(inner.height - 14)}" fill="none" stroke="${colors.green}" stroke-width="2.5"/>`,
    ].join('');
    const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" viewBox="0 0 ${String(width)} ${String(height)}">`;

    if (picture.kind === 'tram') {
        const room = { width: width - 2 * (MARGIN + BAND + 30), height: 210 };
        const { size, lines } = fitted(font, title, room.width, room.height);
        const top = 138 + (room.height - lines.length * size * LEADING) / 2;
        const tram = kit.tram.replace(
            /<svg[^>]*>/v,
            '<svg x="340" y="398" width="520" height="154" viewBox="430 280 1100 326">',
        );
        const svg = [
            open,
            `<rect width="${String(width)}" height="${String(height)}" fill="${colors.paper}"/>`,
            head(width / 2, 'middle'),
            squares(colors, width / 2 - 102, 112, 9),
            titleOf(kit, lines, size, { x: width / 2, top, anchor: 'middle' }),
            `<rect x="${String(BAND)}" y="548" width="${String(inner.width)}" height="${String(height - BAND - 548)}" fill="${colors.meadow}"/>`,
            tram,
            border,
            '</svg>',
        ].join('');
        return sharp(Buffer.from(svg)).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toBuffer();
    }

    const box = { left: SPLIT, top: BAND, width: width - BAND - SPLIT, height: inner.height };
    const column = { left: BAND + MARGIN - 8, width: SPLIT - BAND - 2 * MARGIN + 16 };
    const room = 630 - 150 - 70;
    const { size, lines } = fitted(font, title, column.width, room);
    const under = [
        open,
        `<rect width="${String(width)}" height="${String(height)}" fill="${colors.paper}"/>`,
        picture.kind === 'map'
            ? `<svg x="${String(box.left)}" y="${String(box.top)}" width="${String(box.width)}" height="${String(box.height)}">${mapOf(kit, picture.map, box.width, box.height)}</svg>`
            : '',
        '</svg>',
    ].join('');
    const credit = picture.kind === 'photo' && picture.credit !== undefined ? picture.credit : undefined;
    const creditWide = credit === undefined ? 0 : font.getAdvanceWidth(credit, 17, { letterSpacing: 0.04 }) + 28;
    const over = [
        open,
        // The paper under the title is laid again, so that no line of the map shows through the column.
        `<rect width="${String(SPLIT)}" height="${String(height)}" fill="${colors.paper}"/>`,
        `<rect x="${String(SPLIT - 3)}" y="0" width="3" height="${String(height)}" fill="${colors.green}"/>`,
        head(column.left, 'start'),
        squares(colors, column.left, 112, 9),
        titleOf(kit, lines, size, {
            x: column.left,
            top: 156 + (room - lines.length * size * LEADING) / 2 - 8,
            anchor: 'start',
        }),
        credit === undefined
            ? ''
            : `<rect x="${String(width - BAND - creditWide)}" y="${String(height - BAND - 34)}" width="${String(creditWide)}" height="34" fill="${colors.paper}"/><path d="${lettering(font, credit, { x: width - BAND - creditWide + 14, y: height - BAND - 11, size: 17, spacing: 0.04 })}" fill="${colors.green}"/>`,
        `<rect x="${String(BAND / 2)}" y="${String(BAND / 2)}" width="${String(width - BAND)}" height="${String(height - BAND)}" fill="none" stroke="${colors.gold}" stroke-width="${String(BAND)}"/>`,
        '</svg>',
    ].join('');
    const layers: OverlayOptions[] = [];
    if (picture.kind === 'photo') {
        const photo = await sharp(picture.file)
            .resize(box.width, box.height, { fit: 'cover', position: 'attention' })
            .toBuffer();
        layers.push({ input: photo, left: box.left, top: box.top });
    }
    layers.push({ input: Buffer.from(over), left: 0, top: 0 });
    return sharp(Buffer.from(under)).composite(layers).jpeg({ quality: 88, chromaSubsampling: '4:4:4' }).toBuffer();
}

/** Whether a title's words are safe to draw: the font has a shape for every letter. */
export function drawable(font: Font, text: string): boolean {
    return Array.from(text, (letter) => letter === ' ' || font.charToGlyphIndex(letter) !== 0).every(Boolean);
}
