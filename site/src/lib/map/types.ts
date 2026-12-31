// The shapes of what the map component reads: the historic network as the site holds it, which network.ts makes from the
// built map file and the service records, and the files of maps/network/ beside it. The built map file's own shape is
// not written here: data/schemas/network-map.schema.json gives it, and src/built/schemas/ its type. Nothing checks
// the other types against their files but the build and drawing.test.ts, which read every one.

/** A place, as longitude and latitude. */
export type Point = [longitude: number, latitude: number];

/** A spot on the drawing, in px from its top left corner. */
export type Pixel = [x: number, y: number];

/** The part of the world a map shows. */
export type Frame = [west: number, south: number, east: number, north: number];

/** A tram line, a Key Route train or a Southern Pacific train. */
export type Kind = 'tram' | 'key' | 'sp';

/** How sure a claim that rails lay along a street is: the map file's schema says, under `evidence`. */
export type Certainty = 'read' | 'inferred' | 'guessed';

/** One claim that a kind of line ran along a street: what the rails rest on there, for each kind that rode them. */
interface Claim {
    kind: Kind;
    certainty: Certainty;
    /** The id of the source, in `data/evidence/sources/`. A guess has none. */
    source?: string;
    /** The date of the network that source shows, such as `1911-07` or `1932-12-05`. A guess has none. */
    asOf?: string;
}

/** A service that rode a stretch of street. */
export interface ServiceHere {
    /** Its permanent id, such as `key-6` or `key-berkeley`: what filters and addresses use. */
    id: string;
    kind: Kind;
    /** The track it rode here, by id: whose rails they were is in the track's record. */
    track: string;
    /**
     * The day the routing that rode here is known on, such as `1932-12-05`. A service known only from its rails, or
     * from a routing with no day, has none.
     */
    when?: string;
}

/** A stretch of one street on which the same things are known from end to end. */
export interface Stretch {
    geometry: { type: 'LineString'; coordinates: Point[] };
    properties: {
        /** The street, by the name its tracks give it: what tells one street from another. */
        street: string;
        /** Its name of today in this town, where that is not `street`. `nameOf()` gives what to show a reader. */
        called?: string;
        /** The town whose limits of today it lies in. Nothing outside every town. */
        town?: string;
        /** Every kind of line that ran there: the kinds of its services. */
        kinds: Kind[];
        /** The services that rode it. */
        services: ServiceHere[];
        /** What its rails rest on, for each kind that rode them. */
        evidence: Claim[];
    };
}

/** Where a track or a service's run ended. */
export interface End {
    geometry: { type: 'Point'; coordinates: Point };
    properties: {
        /** The cross street or place. */
        end: string;
        /** The kinds of the services that ended there, and of those that rode the tracks that ended there. */
        kinds: Kind[];
        /** True where nothing in the whole file goes on from the point. */
        last?: boolean;
        /**
         * True where the line carried on beyond what the file draws: off the map, onto its own right of way, or
         * along a part not drawn. Such a point marks where the drawing stops, not where the rails did, so it gets
         * no dot.
         */
        goesOn?: boolean;
    };
}

/**
 * The whole historic network, each stretch of street once, as the site holds it: the built map file with a kind on
 * everything, which the file leaves to the service records. `networkOf()` in `network.ts` makes it. A page hands it
 * to the browser, so it holds nothing no page reads.
 */
export interface Network {
    features: (Stretch | End)[];
    /** The ferry piers the trains ran out on, which are gone: each one's outline in the trams' time. */
    piers?: { name: string; ring: Point[] }[];
    ferries?: Ferry[];
}

/** A ferry the trains met: its name, broken into lines of lettering, and its way over the bay from the pier. */
export interface Ferry {
    name: string;
    lines: string[];
    points: Point[];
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
    /** `line` is the trams' color and `train` the trains'. */
    ink?: 'ink' | 'line' | 'train' | 'water';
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
     * same the first with a clear place is set: a town's name, given more than one place. None is set where
     * lettering that does not give way reads the same.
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
     * Lines that any of these services rode, by id, such as `['key-6', 'key-berkeley']`. On a shared street it
     * chooses the kinds of those services alone.
     */
    ids?: string[];
    /**
     * Of the services in `ids`, only where they rode one of these tracks, by id: a company's page lights a service
     * it handed on only on the rails that were its own.
     */
    tracks?: string[];
    /**
     * Lines a service rode by a routing with a day: the numbered tram routes of the 1932 list, and a line whose streets
     * a source of another day names. A service known only
     * from its rails does not count.
     */
    routed?: true;
    /** Lines inside these towns' limits of today, by name, such as `['Berkeley']`. */
    towns?: string[];
    /**
     * Lines that a source of this date shows, or that a service rode on it. A date matches by how it starts, so
     * `1911` finds `1911-07`.
     */
    date?: string;
    /**
     * Lines whose best evidence is one of these, where `read` is better than `inferred` and that better than
     * `guessed`. So `['guessed']` is the lines that no source shows or implies.
     */
    certainty?: Certainty[];
}

/** A service that the map makes a link of. */
export interface MapLink {
    /** The service's id, such as `key-6`. */
    id: string;
    href: string;
    /** What the link is called, for a screen reader and under the pointer. */
    label: string;
}

/** What a card laid on the map says of one service, or of a place the map dots. */
export interface Card {
    /** The service's id, such as `key-6`, or a name no service has for a place's. */
    id: string;
    /** Its page's address. */
    href: string;
    /** What it is called: "Route 6, the College line". */
    heading: string;
    /** The line under the heading: a line's years, "1905–1948" or "Opened 1909", or a place's town. */
    under?: string;
    /** A sentence or two: for a line the main streets it ran on, "Ran along Broadway, College Avenue, and Arlington Avenue". */
    text: string;
    /** What the card says of its link, where it is not a line's: "The story of this line". */
    more?: string;
}

/** A place a map dots, with the link the dot is where it has one. */
export interface Pin {
    at: Point;
    link?: MapLink;
    /** The place is the page's subject: its dot is drawn as a picked one is. */
    main?: true;
}

/** A street of today, from maps/base/data/streets.json. */
export interface Street {
    class: 'freeway' | 'major' | 'minor';
    name: string;
    points: Point[];
}

/**
 * A place a local knows at a glance, from maps/base/data/landmarks.json. `within` is its level: a map that a reader
 * moves draws and names it where a px shows fewer metres than this. `lines` is its name broken over two lines,
 * `label` where an area's name goes when its middle reads badly, and `place` says a point's name goes below it. A line drawn
 * An area with `named` has its name from that level in only, and its outline from `within`: an island or an airport that a
 * map of the whole network should show, and not name among the towns.
 * `as` a `park` is a strip of green, where another is a bridge. An area `as` `built` is a campus or an airport, which a map
 * fills in pale khaki under the green. A `water` is a name alone, set on water the map draws from its own files.
 */
export type Place = { name: string; within: number; source: string; note?: string; lines?: string[] } & (
    | { kind: 'area'; ring: Point[]; label?: Point; named?: number; as?: 'built' }
    | { kind: 'line'; points: Point[]; as?: 'park' }
    | { kind: 'point'; at: Point; place?: 'below' }
    | { kind: 'water'; at: Point }
);

/**
 * A large piece of open land: a park of the hills, the watershed behind them, or wild land that no one protects. It has
 * no name and no level, and a map of any scale fills it in the green of an area, which is what shows a reader where the
 * hills are. `holes` are the gaps in a piece of wild land, such as a town it lies round. A ring runs counter-clockwise
 * and a hole clockwise, so a map must draw every area in one path, filled by the nonzero rule: then a hole is left
 * plain, and a park that lies in a hole is still green.
 */
export interface Green {
    kind: 'green';
    ring: Point[];
    holes?: Point[][];
    /** The outline of built ground, where an area is drawn without its name. */
    as?: 'built';
    source: string;
}

/** One entry of maps/base/data/landmarks.json. */
export type Landmark = Place | Green;

/** Today's East Bay, drawn faintly under the historic lines so that a reader knows the place. */
export interface Base {
    /** A street's name is left behind: the drawing has no use for it, and it is nearly half of the file. */
    streets: Pick<Street, 'class' | 'points'>[];
    landmarks: Landmark[];
}

/** All that a page's map is drawn from. `pageMap()` in `src/lib/map/page-map.ts` makes it. */
export interface MapData {
    network: Network;
    water: Water[];
    frame: Frame;
    /** The page's own lettering, set level. */
    labels: Label[];
    /** A card for every service the map makes a link of. */
    cards: Card[];
}
