// Street lookup's addresses: where a house number or a corner is, from a place's address file. maps/addresses/
// builds the files and its CLAUDE.md describes them. It runs in the browser, so what a visitor types goes nowhere.
import type { Point } from '../map/types.ts';

const M_PER_DEG = 111_320;
// A degree of longitude is this much shorter than one of latitude, for measuring in metres anywhere in the East Bay.
const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);
// Two streets whose blocks share no end still meet where two ends come this near, in metres: a street that jogs
// across another, or one the Census ends just short.
const MEET = 40;

/**
 * A block of a street: its two ends as longitude and latitude, then where the Census gives them the first and last
 * house number of its left side and of its right. A side with no numbers has two zeros.
 */
export type Block =
    | [west: number, south: number, east: number, north: number]
    | [x1: number, y1: number, x2: number, y2: number, lf: number, lt: number, rf: number, rt: number];

/** A place's address file: every named street there, by the Census's name for it. */
export interface Addresses {
    place: string;
    streets: Record<string, Block[]>;
}

/** Whether a value read from a file is an address file, as far as having a place and its streets. */
export function isAddresses(value: unknown): value is Addresses {
    if (typeof value !== 'object' || value === null) return false;
    return (
        'place' in value && typeof value.place === 'string' && 'streets' in value && typeof value.streets === 'object'
    );
}

/** Where a house is. */
export interface House {
    at: Point;
    /**
     * True where a block's own numbers hold the house's. False where none does, and the house is put at the end of
     * the block whose numbers come nearest.
     */
    exact: boolean;
}

/** How far apart two places are, in metres. */
function apart(a: Point, b: Point): number {
    return Math.hypot((a[0] - b[0]) * M_SQUASH, a[1] - b[1]) * M_PER_DEG;
}

/** The two ends of a block. */
function ends(block: Block): [Point, Point] {
    return [
        [block[0], block[1]],
        [block[2], block[3]],
    ];
}

/** The sides of a block that have house numbers, each as its first and last. */
function sides(block: Block): [first: number, last: number][] {
    const both: [number, number][] = [
        [block[4] ?? 0, block[5] ?? 0],
        [block[6] ?? 0, block[7] ?? 0],
    ];
    return both.filter(([first, last]) => first > 0 && last > 0);
}

/**
 * Where a house number is on a street, given the street's blocks. It is placed along the block whose numbers hold
 * it, on the side of its own odd or even numbers where the block has one. Nothing where the street has no numbers.
 */
export function house(blocks: Block[], number: number): House | undefined {
    let near: { gap: number; at: Point } | undefined;
    let loose: Point | undefined;
    for (const block of blocks) {
        const [from, to] = ends(block);
        for (const [first, last] of sides(block)) {
            const low = Math.min(first, last);
            const high = Math.max(first, last);
            const share = last === first ? 0.5 : (number - first) / (last - first);
            const at: Point = [from[0] + share * (to[0] - from[0]), from[1] + share * (to[1] - from[1])];
            if (number >= low && number <= high) {
                // A side is all odd or all even where its first and last numbers are alike.
                const mixed = first % 2 !== last % 2;
                if (mixed || first % 2 === number % 2) return { at, exact: true };
                loose ??= at;
                continue;
            }
            const gap = number < low ? low - number : number - high;
            if (!near || gap < near.gap) near = { gap, at: number < low === first < last ? from : to };
        }
    }
    // A number within a block's range on the other side of the street: the Census gave this side none.
    if (loose) return { at: loose, exact: true };
    return near ? { at: near.at, exact: false } : undefined;
}

/**
 * Where two streets meet, given the blocks of each: every corner they share, since a winding street can cross
 * another twice. Where their blocks share no end, the one place their ends come nearest, if that is near enough.
 */
export function corners(first: Block[], second: Block[]): Point[] {
    const mine = first.flatMap((block) => ends(block));
    const theirs = second.flatMap((block) => ends(block));
    const key = (point: Point): string => `${String(point[0])},${String(point[1])}`;
    const held = new Set(theirs.map((point) => key(point)));
    const shared = new Map(mine.filter((point) => held.has(key(point))).map((point) => [key(point), point]));
    if (shared.size > 0) return [...shared.values()];
    let best: { gap: number; at: Point } | undefined;
    for (const a of mine) {
        for (const b of theirs) {
            const gap = apart(a, b);
            if (gap <= MEET && (!best || gap < best.gap)) best = { gap, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
        }
    }
    return best ? [best.at] : [];
}
