// The shapes of the files a city page is made from, and of the page's facts once they are joined. data/CLAUDE.md and
// maps/network/CLAUDE.md describe the files. Nothing checks these types against them but the build and
// cities.test.ts, which read every one. A town's record is not among them: its type is made from
// data/schemas/town.schema.json.
import type { Frame, Kind, Label, Point, Selection } from '../map/types.ts';

export type { Town } from '../../built/schemas/town.d.ts';

/** A town's limits of today: an entry of `maps/network/data/towns.json`. */
export interface Limits {
    name: string;
    rings: Point[][];
}

/** Something a page cites that is not among the map's sources. */
export interface Cited {
    title: string;
    url: string;
}

/**
 * A tram service that ran in the city: one with a page of its own, or a service with none that ran here on a
 * street no page covers.
 */
export interface TramHere {
    /** Its page's address. A service with no page has none: it is named and not linked. */
    slug: string | undefined;
    /** As its page's heading names it, or for a service with no page, by the tracks it is known from. */
    heading: string;
    /** Whether it had a number in the list of 1932. */
    numbered: boolean;
    /** How much of it lies in the city. */
    metres: number;
}

/** A train line that ran in the city: a service that is not a tram's. */
export interface TrainHere {
    /** As its page's heading names it, or for a line with no page, as its record names it. */
    name: string;
    /** Its page's address. A train line with no page has none: it is named and not linked. */
    slug: string | undefined;
    kind: Exclude<Kind, 'tram'>;
    metres: number;
}

/** A street of the city that carried rails. */
export interface StreetHere {
    /** Today's name, spelled out. */
    name: string;
    metres: number;
    /** What ran along it. */
    kinds: Kind[];
    /** What it was called in the trams' time, in this city. */
    formerly: { name: string; where: string; until: string | undefined }[];
}

/** The first or last tram, in words for a page. */
export interface CityEvent {
    /** The date as the data has it. */
    date: string;
    /** The date in words, such as `May 7, 1892` or `about 1905`. */
    when: string;
    what: string;
    source: Cited;
}

/** Another city with a page. */
export interface CityLink {
    name: string;
    slug: string;
}

/** Everything a city's page shows, joined from the files. */
export interface CityPage {
    name: string;
    slug: string;
    /** The page's heading: "The trams of Berkeley". */
    heading: string;
    first: CityEvent | undefined;
    last: CityEvent | undefined;
    history: string[];
    /** The tram services that ran here: the numbered ones first. */
    trams: TramHere[];
    trains: TrainHere[];
    /** The streets that carried rails, longest first. */
    streets: StreetHere[];
    /** The length of the streets that carried trams, and of those that carried trains. A street with both is in both. */
    metres: { tram: number; train: number };
    /** The cities its lines ran on into, north to south. */
    neighbors: CityLink[];
    /** What the map lights up. */
    lit: Selection;
    /** The part of the world a map of it shows, and nothing where no line is drawn in the city. */
    frame: Frame | undefined;
    /** The street names of that map. */
    labels: Label[];
    /** What the history rests on, then the maps and lists the lines were read from. */
    sources: Cited[];
}
