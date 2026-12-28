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

/** How a claim that something ran along a street was come by: `maps/network/CLAUDE.md`, under "Evidence". */
export type Basis = 'read' | 'inferred' | 'guessed';

/** One claim that a kind of line ran along a street. */
interface Claim {
    kind: Kind;
    basis: Basis;
    /** The id of the source, among the file's `sources`. A guess has none. */
    source?: string;
    /** The date of the network that source shows, such as `1911-07` or `1932-12-05`. A guess has none. */
    shows?: string;
}

/** A line of the track layer on a stretch of street. */
interface TrackLine {
    /** Its permanent id, such as `key-berkeley`: what filters and addresses use. */
    id: string;
    /** What a reader sees, such as `Key Route: Berkeley line`. */
    name: string;
    kind: Kind;
}

/** A numbered route that used a street, on the date given. */
interface RouteUse {
    /** The route's permanent id, such as `key-6`: what filters and addresses use. */
    id: string;
    route: string;
    name: string;
    date: string;
}

/** A layer of `maps/network/network.json`: the track of about 1916, or the numbered tram routes of 1932. */
export type Layer = 'track' | 'routes';

/** A stretch of one street on which the same things are known from end to end. */
export interface Line {
    geometry: { type: 'LineString'; coordinates: Point[] };
    properties: {
        /** Today's name of the street. */
        street: string;
        /** The city whose limits of today it lies in. Nothing outside the cities of `data/towns.json`. */
        town?: string;
        /** Every kind of line that ran there. */
        kinds: Kind[];
        /** Which layers claim it. */
        layers: Layer[];
        /** The track layer's lines on it. */
        // eslint-disable-next-line @typescript-eslint/naming-convention -- the name the geometry file gives it
        track_lines?: TrackLine[];
        evidence: Claim[];
        /** The numbered routes that used it. The routes layer holds tram routes only. */
        routes?: RouteUse[];
    };
}

/** Where a line of track or a route really ended. */
export interface End {
    geometry: { type: 'Point'; coordinates: Point };
    properties: {
        /** The cross street or place. */
        end: string;
        kinds: Kind[];
        /** True where nothing in the whole file goes on from the point. */
        last?: boolean;
        /**
         * True where the line carried on beyond what the file draws: off the map, onto its own right of way, or
         * along a part not drawn. Such a point marks where the drawing stops, not where the rails did, so it gets
         * no dot.
         */
        // eslint-disable-next-line @typescript-eslint/naming-convention -- the name the geometry file gives it
        goes_on?: boolean;
        /** The track lines that ended there. */
        // eslint-disable-next-line @typescript-eslint/naming-convention -- the name the geometry file gives it
        track_lines?: TrackLine[];
        routes?: RouteUse[];
    };
}

/** The combined geometry file, `data/network.geojson`: the whole old network, each stretch of street once. */
export interface Network {
    /** The layers the file joins, each with the date it shows. */
    layers: Record<string, { date: string; about: string }>;
    features: (Line | End)[];
}

/** A body of water in `data/water.json`. */
export interface Water {
    name: string;
    rings: Point[][];
}

/** What a piece of lettering says and how it looks, apart from where it is set. */
interface Lettering {
    text: string;
    size: number;
    style?: 'Bold';
    /** The space between letters, as a share of the size. */
    spacing?: number;
    ink?: 'ink' | 'line' | 'water';
    anchor?: 'start' | 'middle' | 'end';
    /** Degrees clockwise. */
    angle?: number;
    /** A paper edge round the letters. */
    halo?: boolean;
    /** Beneath the lines, inked lightly. */
    under?: boolean;
    /**
     * Left out where it would lie on lettering that does not give way, or that gives way and comes before it in
     * the list. One not set along a street also keeps off the lines at full strength, and of several that read the
     * same the first with a clear place is set: a town's name, given more than one place.
     */
    yields?: boolean;
    /** Where the lettering leads when clicked, such as a town's page. */
    href?: string;
}

/** Lettering set at a spot on the drawing. It cannot follow a street, which is found in the world. */
interface LabelOnDrawing extends Lettering {
    px: Pixel;
    at?: never;
    beside?: never;
    lift?: never;
}

/** Lettering set at a place in the world, which may be set along a street there. */
interface LabelInWorld extends Lettering {
    at: Point;
    px?: never;
    /** The street to set it along, by today's name. */
    beside?: string;
    /** How far off that street's line, in px. Negative sets it on the other side. */
    lift?: number;
}

/**
 * A piece of lettering: one of the `labels` of a labels file. It is set by `px` or by `at`, never both and never
 * neither. The type holds a label written in the site's code to that. Nothing holds the labels files to it but
 * drawing.test.ts, since the type checker takes a file's type on trust from src/maps.d.ts.
 */
export type Label = LabelOnDrawing | LabelInWorld;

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

/**
 * A choice of lines: which to draw, or which to light up. A line of one kind on one stretch of street is chosen when
 * it meets every condition given, and with none given every line is chosen.
 */
export interface Selection {
    /** Lines of these kinds. */
    kinds?: Kind[];
    /**
     * Lines of these layers: `['track']` is the track of about 1916, trams and trains, and `['routes']` the tram
     * lines of the routes of 1932.
     */
    layers?: Layer[];
    /**
     * These lines of the track layer, by id, such as `['key-berkeley']`. On a shared street it chooses that line's
     * kind alone.
     */
    track?: string[];
    /** Tram lines these numbered routes used, by id, such as `['key-6']`, or `'all'` for any numbered route. */
    routes?: string[] | 'all';
    /**
     * Lines that any of these ran on, by id of either layer, such as `['key-6', 'ot-spruce']`: a numbered route or a
     * line of track. It is how a set drawn from both layers is chosen, such as one company's lines, where `track`
     * and `routes` given together would ask for both at once.
     */
    ids?: string[];
    /** Lines inside these cities' limits of today, by name, such as `['Berkeley']`. */
    towns?: string[];
    /**
     * Lines that a source of this date shows, or that a route used on it. A date matches by how it starts, so `1911`
     * finds `1911-07`.
     */
    date?: string;
    /**
     * Lines whose best evidence has one of these bases, where `read` is better than `inferred` and that better than
     * `guessed`. So `['guessed']` is the lines that no source shows or implies.
     */
    basis?: Basis[];
}

/** A route or a line of track that the map makes a link of. */
export interface MapLink {
    /** The id of the route, such as `key-6`, or of the line of track. */
    id: string;
    href: string;
    /** What the link is called, for a screen reader and under the pointer. */
    label: string;
}

/** What a card laid on the map says of one route or line of track. */
export interface Card {
    /** The id of the route or line of track, such as `key-6`. */
    id: string;
    /** Its page's address. */
    href: string;
    /** What it is called: "Route 6, the College line". */
    heading: string;
    /** The years it ran, such as "1905–1948", where both are known. */
    years?: string;
    /** How far it ran and where, as a sentence: "Ran 7.8 miles through Oakland and Berkeley". */
    ran: string;
    /** A few short facts about it, each a label and what it holds. */
    facts: { label: string; text: string }[];
}

/** A street of today, from maps/base/data/streets.json. */
export interface Street {
    class: 'freeway' | 'major' | 'minor';
    name: string;
    points: Point[];
}

/**
 * A place a local knows at a glance, from maps/base/data/landmarks.json. `lines` is its name broken over two lines,
 * `label` where an area's name goes when its middle reads badly, and `place` says a point's name goes below it.
 */
export type Landmark = { name: string; source: string; note?: string; lines?: string[] } & (
    | { kind: 'area'; ring: Point[]; label?: Point }
    | { kind: 'line'; points: Point[] }
    | { kind: 'point'; at: Point; place?: 'below' }
);

/** Today's East Bay, drawn faintly under the old lines so that a reader knows the place. */
export interface Base {
    /** A street's name is left behind: the drawing has no use for it, and it is nearly half of the file. */
    streets: Pick<Street, 'class' | 'points'>[];
    landmarks: Landmark[];
}

/** All that a page's map is drawn from. `pageMap()` in `src/lib/routes/map.ts` makes it. */
export interface MapData {
    network: Network;
    water: Water[];
    frame: Frame;
    /** Today's streets and landmarks, under the lines. */
    base: Base;
    labels: Label[];
    /** A card for every line the map makes a link of. */
    cards: Card[];
}
