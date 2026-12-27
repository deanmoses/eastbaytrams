// The shapes of the files of maps/network/ that the map component reads. maps/network/CLAUDE.md describes the files;
// nothing checks these types against them but the build and drawing.test.ts, which read every one.

/** A place, as longitude and latitude. */
export type Point = [longitude: number, latitude: number];

/** A spot on the drawing, in px from its top left corner. */
export type Pixel = [x: number, y: number];

/** The part of the world a map shows. */
export type Frame = [west: number, south: number, east: number, north: number];

/** A tram line, a Key Route train or a Southern Pacific train. */
export type Kind = 'tram' | 'key' | 'sp';

interface LineProperties {
    route: string;
    name: string;
    kind: Kind;
    /** Today's name of the street the line runs along. */
    street: string;
}

/** One street of a run. */
export interface Line {
    geometry: { type: 'LineString'; coordinates: Point[] };
    properties: LineProperties;
}

/** A real end of a run. */
export interface End {
    geometry: { type: 'Point'; coordinates: Point };
    properties: Omit<LineProperties, 'street'>;
}

/** A geometry file: `data/routes.geojson` or `data/track-1916.geojson`. */
export interface Geometry {
    /** The day the file shows the network on. */
    date: string;
    features: (Line | End)[];
}

/** A body of water in `data/water.json`. */
export interface Water {
    name: string;
    rings: Point[][];
}

/** A piece of lettering: one of the `labels` of a labels file. */
export interface Label {
    text: string;
    size: number;
    style?: 'Bold';
    /** The space between letters, as a share of the size. */
    spacing?: number;
    /** Where it is set: `px` on the drawing, or `at` in the world. */
    px?: Pixel;
    at?: Point;
    ink?: 'ink' | 'line' | 'water';
    anchor?: 'start' | 'middle' | 'end';
    /** Degrees clockwise. */
    angle?: number;
    /** The street to set it along, by today's name. It needs `at`. */
    beside?: string;
    /** How far off that street's line, in px. Negative sets it on the other side. */
    lift?: number;
    /** A paper edge round the letters. */
    halo?: boolean;
    /** Beneath the lines, inked lightly. */
    under?: boolean;
}

/** The title plate's box, in px. */
export interface Plate {
    x: number;
    y: number;
    w: number;
    h: number;
}

/** A sample of one kind of line, in the key inside the plate. */
export interface KeySample {
    kind: Kind;
    px: Pixel;
    length: number;
}

/** A labels file, `labels.json` or `labels-1916.json`: one picture's frame and lettering. */
export interface Picture {
    frame: Frame;
    width: number;
    alt: string;
    plate: Plate;
    labels: Label[];
    key?: KeySample[];
}

/** Which lines to light up, by route, by kind or both. */
export interface Lit {
    routes?: string[];
    kinds?: Kind[];
}
