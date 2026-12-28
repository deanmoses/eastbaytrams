// The shapes of the files a city page is made from, and of the page's facts once they are joined. data/CLAUDE.md and
// maps/network/CLAUDE.md describe the files. Nothing checks these types against them but the build and
// cities.test.ts, which read every one.
import type { Frame, Kind, Label, Point, Selection } from '../map/types.ts';

/** A city's limits of today: an entry of `maps/network/data/towns.json`. */
export interface Town {
    name: string;
    rings: Point[][];
}

/** Something a page cites that is not among the map's sources. */
export interface Cited {
    title: string;
    url: string;
}

/** The first or the last day a tram ran in a city, as `data/cities.json` records it. */
export interface CityDate {
    /** A year, a year and month, or a day: `1892`, `1892-05`, `1892-05-07`. */
    date: string;
    when?: 'by' | 'after' | 'about';
    /** What happened that day, in a sentence for a visitor. */
    what: string;
    source: Cited;
}

/** What the page says of a city that no build can work out: an entry of `data/cities.json`. */
export interface CityContent {
    /** The city's name, as `maps/network/data/towns.json` has it. */
    name: string;
    /** The page's address. */
    slug: string;
    /** The photograph that leads the page, by its id in data/photos.json, picked by hand. */
    photo?: string;
    first?: CityDate;
    last?: CityDate;
    /** The city's story, a paragraph to an entry. */
    history?: string[];
    /** What the story rests on. */
    sources?: Cited[];
}

/** `data/cities.json`. */
export interface CityContents {
    cities: CityContent[];
}

/** Something the trams or trains left that can still be seen: an entry of `data/remnants.json`. */
export interface Remnant {
    id: string;
    /** The city it belongs to, by name. */
    town: string;
    name: string;
    /** The corner or address, where the name does not say. */
    where?: string;
    /** Where it is kept, where that is not in the town: a museum. */
    at?: string;
    text: string[];
    sources: Cited[];
}

/** `data/remnants.json`. */
export interface Remnants {
    remnants: Remnant[];
}

/**
 * A tram route or line that ran in the city: one with a page of its own, or a line of track with none that ran here on
 * a street no page covers.
 */
export interface RouteHere {
    /** Its page's address. A line of track with no page has none: it is named and not linked. */
    slug: string | undefined;
    /** As its page's heading names it, or for a line with no page, as the track layer names it. */
    heading: string;
    /** A numbered route of 1932, or a line of track that none of those ran on. */
    kind: 'route' | 'line';
    /** How much of it lies in the city. */
    metres: number;
}

/** A train line that ran in the city: a line of the track layer that is not a tram's. */
export interface TrainHere {
    /** As its page's heading names it, or for a line with no page, as the track layer names it. */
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
    /** The tram routes and lines that ran here: the numbered routes first. */
    routes: RouteHere[];
    trains: TrainHere[];
    /** The streets that carried rails, longest first. */
    streets: StreetHere[];
    /** The length of the streets that carried trams, and of those that carried trains. A street with both is in both. */
    metres: { tram: number; train: number };
    remnants: Remnant[];
    /** The cities its lines ran on into, north to south. */
    neighbors: CityLink[];
    /** What the map lights up. */
    lit: Selection;
    /** The part of the world a map of it shows, and nothing where no line is drawn in the city. */
    frame: Frame | undefined;
    /** The street names of that map. */
    labels: Label[];
    /** What the history and the remnants rest on, then the maps and lists the lines were read from. */
    sources: Cited[];
}
