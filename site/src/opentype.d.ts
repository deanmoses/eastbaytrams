// The part of opentype.js that the share pictures use, src/lib/share/: the package comes without types.
declare module 'opentype.js' {
    interface RenderOptions {
        /** The space added after each letter, as a share of the size. */
        letterSpacing?: number;
    }

    export interface Path {
        /** With `flipY` false the path keeps the place it was made at. */
        toPathData: (options: { flipY: boolean; decimalPlaces: number }) => string;
    }

    export interface Font {
        getAdvanceWidth: (text: string, size: number, options?: RenderOptions) => number;
        /** The text's shapes, from a baseline at `x`, `y`. */
        getPath: (text: string, x: number, y: number, size: number, options?: RenderOptions) => Path;
        /** The font's shape for a letter, by number: 0 where it has none. */
        charToGlyphIndex: (letter: string) => number;
    }

    const opentype: { parse: (file: ArrayBuffer | Uint8Array) => Font };
    export default opentype;
}
