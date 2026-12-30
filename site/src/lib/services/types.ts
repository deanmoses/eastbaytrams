// The shapes of the files a service's page is made from, and of the page's facts once they are joined. What a page takes
// of a service is worked out from the records, in src/lib/rail/told.ts, which has its shape. maps/buses/build.py
// writes the buses' file: nothing checks its type against it but the build and services.test.ts. The records under
// data/rail/ and the built map file have schemas, and their types are made from those.
import type { Frame } from '../map/types.ts';
import type { OtherName } from '../rail/told.ts';
import type { Unsure } from '../rail/sure.ts';
import type { Mark, Note } from '../sources/notes.ts';
import type { CitedPassage } from '../sources/prose.ts';

export type { Sources } from '../sources/sources.ts';

/** How often a bus route runs, as `maps/buses/build.py` works it out. */
type Runs = 'all-day' | 'rush-hour' | 'school' | 'weekend' | 'overnight';

/** One street of a historic service that a bus runs along. */
export interface SharedStretch {
    street: string;
    /** The cross streets, in the order the historic service is drawn. Either is null where none was found near. */
    from: string | null;
    to: string | null;
    metres: number;
    ways: 'both' | 'one';
}

/** `maps/buses/overlaps.json`. */
export interface Overlaps {
    /** The one line of credit to show wherever the data is shown, which the operators' terms ask for. */
    credit: string;
    'bus routes': Record<string, { operator: string; name: string; service: Runs }>;
    services: {
        /** The service's permanent id. */
        id: string;
        covered: { any: number; 'all-day': number };
        buses: { route: string; service: Runs; share: number; stretches: SharedStretch[] }[];
    }[];
}

/** A street the service ran along. */
export interface StreetRidden {
    /** Today's name, spelled out. */
    name: string;
    metres: number;
    /** The other services that used the same rails, by number. */
    shared: string[];
    /** What it was called in the trams' time, in the service's towns where those are known. */
    formerly: FormerName[];
    /** The notes that show rails in the street and the service on them. */
    marks: Mark[];
    /** Where no source names the street outright for the rails in it. */
    rails: Unsure | undefined;
    /** Where no source names the street outright for the service on those rails. */
    rode: Unsure | undefined;
}

/** A historic name of a street, in words for a page. */
export interface FormerName {
    /** Spelled out, such as `Grove Street`. */
    name: string;
    town: string;
    where: string;
    /** When the name went, in words, such as `until about 1911`. Nothing where the date was not found. */
    until: string | undefined;
}

/** An opening or closing, in words for a page. */
export interface Event {
    what: 'opened' | 'closed';
    part: string;
    /** Whether it holds for the whole service. */
    whole: boolean;
    /** The date as the data has it, to put events in order. */
    date: string;
    /** The date in words, such as `February 1, 1938` or `after October 11, 1937`. */
    when: string;
    /** Whether it changed the cars on rails already there, which is not an opening. */
    change: boolean;
    /** Whether it is a day of the rails before the service's own first day: the street's, and not the service's. */
    earlier: boolean;
    /**
     * What happened, in words: `Opened`, `Closed`, or for a service that ever ran anything but electric cars,
     * `Opened as a horse line` and then `Became an electric line` for the same part.
     */
    did: string;
    /** The notes the date rests on. A date with none is a guess. */
    marks: Mark[];
}

/** Another service that this one met. */
export interface ServiceMet {
    /** Its number, or nothing where it had none. */
    number: string | undefined;
    type: 'tram' | 'train';
    slug: string;
    /** As the page's heading names it. */
    heading: string;
    /** Whether the two ran along the same street for a stretch, or only crossed or touched. */
    how: 'shared' | 'crossed';
}

/** A bus that runs along the service's streets today. */
export interface BusNow {
    /** The bus route's number. */
    route: string;
    /** Who runs it, such as `AC Transit`. */
    operator: string;
    /** The street it shares the most of with the service, spelled out. */
    main: string;
}

/** A company that ran a service, as a sentence of its page names it. */
export interface RanBy {
    /** The company's id in data/rail/companies/: what its page is found by. */
    company: string;
    /** Its name in the middle of a sentence: `Oakland Traction`, `the Key System`. */
    name: string;
    /** When, where the page says it: `in 1911` of a company that merged away, `from 1912` of the one it passed to. */
    when: string | undefined;
}

/** A service as the index lists it: every service of the records, with a page or without one. */
export interface Listed {
    id: string;
    /** Its page's address. A service with no page has none: it is named and not linked. */
    slug: string | undefined;
    /** What the index calls it: its number and its page's title, or what its record calls it. */
    name: string;
    /** A numbered tram's number, and what the line is called without it: `1` and `Hayward to Richmond`. */
    route: string | undefined;
    called: string;
    type: 'tram' | 'train';
    /** The company that last ran it, by its id in data/rail/companies/: the one the index lists it under. */
    company: string;
    /** The towns it ran through: in the order it ran where it has a page, and as the map has them where not. */
    towns: string[];
    /** The length of what is drawn. */
    metres: number;
    drawn: 'all' | 'part';
    /** The years of its first opening and its last closing, where the records have them. */
    opened: string | undefined;
    closed: string | undefined;
}

/** Everything a service's page shows, joined from the files. */
export interface ServicePage {
    /** Its permanent id, such as `key-24`: what the map lights it up by. */
    id: string;
    /** Its number in the list of 1932, or nothing where it had none. */
    number: string | undefined;
    slug: string;
    /** The page's heading: "Route 24, the Dwight Way line", or for a train "The Key Route’s Berkeley line". */
    heading: string;
    title: string;
    towns: string[];
    otherNames: OtherName[];
    /** Its story, a paragraph to an entry, each as its passages. */
    history: CitedPassage[][];
    type: 'tram' | 'train';
    /** Who ran it, the earliest company first: a tram that outlived the merger of 1912 has two. */
    ranBy: RanBy[];
    /** The company that last ran it, as the data names it, such as `Key Route`. */
    operator: string;
    /** What lights it up on the network map: its service, by id. */
    lit: { ids: string[] };
    drawn: 'all' | 'part';
    /** Whether it is known only from the rails it ran on, with no routing of its own. */
    stub: boolean;
    /** What of the service is not drawn or not certain, in the data's words for a visitor. */
    caveat: CitedPassage[] | undefined;
    /** Its openings and closings, earliest first. */
    events: Event[];
    /** The first opening and the last closing, for the facts at the head of the page. */
    span: { label: string; when: string; date: string }[];
    /** Where it really ended, spelled out. An end it only carries on from is left out. */
    ends: string[];
    /** The length of what is drawn. */
    metres: number;
    streets: StreetRidden[];
    met: ServiceMet[];
    /** The four all-day buses that follow most of it, each a tenth of it or more, longest first. */
    buses: BusNow[];
    /** The part of it that at least one all-day bus runs along, from 0 to 1. Nothing where no bus was matched. */
    covered: number | undefined;
    /** The part of the world a map of it shows, and nothing where no part of it is drawn. */
    frame: Frame | undefined;
    /**
     * Every note the page cites, in the order it first cites them: its story, its days, its streets, what is not
     * certain, and last what its opening sentence says, which carries no numbers.
     */
    notes: Note[];
}
