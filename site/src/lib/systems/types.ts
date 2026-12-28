// The shapes of the systems file and of a system page's facts once they are joined. data/CLAUDE.md describes the
// file. Nothing checks these types against it but the build and systems.test.ts, which read it.
import type { Cited } from '../cities/types.ts';
import type { Frame, Kind, Label, Selection } from '../map/types.ts';

/** Something that happened to a system on a day, as `data/systems.json` records it. */
export interface SystemDate {
    /** A year, a year and month, or a day: `1904`, `1933-11`, `1904-07-28`. */
    date: string;
    when?: 'by' | 'after' | 'about';
    /** What the date is called among the facts at the head of the page, such as `Last tram`. Most have none. */
    label?: string;
    /** What happened, in a sentence for a visitor. */
    what: string;
    source: Cited;
}

/** What the page says of a system that no build can work out: an entry of `data/systems.json`. */
export interface SystemContent {
    /** The page's address. */
    slug: string;
    /** The system's name in a list or a link, with no article: `Key System`. */
    name: string;
    /** The page's heading: `The Key System`. */
    title: string;
    /** The `company` values of `maps/network/network.json` whose lines are this system's. */
    companies: string[];
    /** The photograph that leads the page, by its id in data/photos.json, picked by hand. */
    photo?: string;
    /** The system it was merged into, by its address. */
    into?: string;
    /** What it was, in a sentence or two under the heading. */
    summary: string;
    /** Its dates, earliest first. */
    dates?: SystemDate[];
    /** Its story, a paragraph to an entry. */
    history?: string[];
    /** What is not known or not settled, a sentence or two to an entry. */
    uncertain?: string[];
    /** What the story rests on. */
    sources?: Cited[];
}

/** `data/systems.json`. */
export interface SystemContents {
    systems: SystemContent[];
}

/** A date of a system, in words for a page. */
export interface SystemEvent {
    /** The date as the data has it. */
    date: string;
    /** The date in words, such as `July 28, 1904` or `about 1862`. */
    when: string;
    label: string | undefined;
    what: string;
    source: Cited;
}

/** A line of a system: a numbered tram route, another tram line or a train line. */
export interface SystemLine {
    /** Its permanent id, such as `key-24` or `sp-ellsworth`. */
    id: string;
    /** Its page's address. A line with no page has none: it is named and not linked. */
    slug: string | undefined;
    /** As its page's heading names it, or for a line with no page, as the track layer names it. */
    heading: string;
    /** A numbered route, a tram line of the track layer, or a train line of it. */
    group: 'route' | 'tram' | 'train';
    kind: Kind;
    /** The length of it that is drawn. */
    metres: number;
    /** The years of its first opening and its last closing, where the data has them. */
    opened: string | undefined;
    closed: string | undefined;
    /** For a tram line with no page: the pages of another system's routes that ran on its rails, where it is told. */
    told: { slug: string; heading: string }[];
}

/** A city a system ran in. */
export interface SystemCity {
    name: string;
    /** Its page's address. */
    slug: string;
    /** The length of the system's streets inside the city's limits of today. */
    metres: number;
}

/** Another system with a page. */
export interface SystemLink {
    slug: string;
    title: string;
}

/** Everything a system's page shows, joined from the files. */
export interface SystemPage {
    slug: string;
    name: string;
    /** The page's heading: "The Key System". */
    title: string;
    summary: string;
    companies: string[];
    /** Every route and line of the network file that is this system's, by id: what a line's page finds it by. */
    ids: string[];
    /** Its dates, earliest first. */
    events: SystemEvent[];
    history: string[];
    uncertain: string[];
    /** Its lines: the numbered routes, then the other tram lines, then the trains. */
    lines: SystemLine[];
    /** The cities it ran in, north to south. */
    cities: SystemCity[];
    /** The year the first of its lines opened and the year the last of them closed, as the network file has them. */
    ran: { opened: string | undefined; closed: string | undefined };
    /** The length of the streets that carried its trams, and of those that carried its trains. */
    metres: { tram: number; train: number };
    /** The system it was merged into, and those merged into it. */
    into: SystemLink | undefined;
    tookIn: SystemLink[];
    /** What the map lights up: every route and line that is the system's, by id. */
    lit: Selection;
    /** The part of the world a map of it shows, and nothing where none of its lines is drawn. */
    frame: Frame | undefined;
    /** The street names of that map. */
    labels: Label[];
    /** What its dates and history rest on, then the maps and lists its lines were read from. */
    sources: Cited[];
}
