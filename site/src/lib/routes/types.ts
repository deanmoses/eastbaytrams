// The shapes of the files a route page is made from, and of the page's facts once they are joined. What a page takes
// of a service is worked out from the records, in src/lib/rail/told.ts, which has its shape. maps/buses/CLAUDE.md
// describes the buses' file: nothing checks its type against it but the build and routes.test.ts. The records under
// data/rail/ and the built map file have schemas, and their types are made from those.
import type { Frame, Label } from '../map/types.ts';
import type { Cited, OtherName } from '../rail/told.ts';
import type { Source } from './sources.ts';

export type { Source, Sources } from './sources.ts';

/** How often a bus route runs, as `maps/buses/CLAUDE.md` works it out. */
type Service = 'all-day' | 'rush-hour' | 'school' | 'weekend' | 'overnight';

/** One street of an old line that a bus runs along. */
export interface SharedStretch {
    street: string;
    /** The cross streets, in the order the old line is drawn. Either is null where none was found near. */
    from: string | null;
    to: string | null;
    metres: number;
    ways: 'both' | 'one';
}

/** `maps/buses/overlaps.json`. */
export interface Overlaps {
    /** The one line of credit to show wherever the data is shown, which the operators' terms ask for. */
    credit: string;
    'bus routes': Record<string, { operator: string; name: string; service: Service }>;
    lines: {
        /** The service's permanent id. */
        id: string;
        covered: { any: number; 'all-day': number };
        buses: { route: string; service: Service; share: number; stretches: SharedStretch[] }[];
    }[];
}

/** A street the route ran along. */
export interface StreetRidden {
    /** Today's name, spelled out. */
    name: string;
    metres: number;
    /** The other routes that used the same rails, by number. */
    shared: string[];
    /** What it was called in the trams' time, in the route's towns where those are known. */
    formerly: FormerName[];
}

/** An old name of a street, in words for a page. */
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
    /** Whether it holds for the whole route. */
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
     * What happened, in words: `Opened`, `Closed`, or for a route that ever ran anything but electric cars,
     * `Opened as a horse line` and then `Became an electric line` for the same part.
     */
    did: string;
    /** The title of the source, and the page of it the date was read in where that is known. */
    cited: string | undefined;
    link: string | undefined;
}

/** Another route that this one met. */
export interface RouteMet {
    /** Its number, or nothing for a line that had none. */
    route: string;
    /** Whether it was a tram or a train. */
    train: boolean;
    slug: string;
    /** As the page's heading names it. */
    heading: string;
    /** Whether the two ran along the same street for a stretch, or only crossed or touched. */
    how: 'shared' | 'crossed';
}

/** A bus that runs along the route's streets today. */
export interface BusNow {
    route: string;
    /** Who runs it, such as `AC Transit`. */
    operator: string;
    name: string;
    /** The part of the route's drawn length it runs along, from 0 to 1. */
    share: number;
    stretches: { street: string; from: string | undefined; to: string | undefined }[];
}

/** Everything a route's page shows, joined from the files. */
export interface RoutePage {
    /** Its permanent id, such as `key-24`: what the map lights it up by. */
    id: string;
    /** Its number in 1932. */
    route: string;
    slug: string;
    /** The page's heading: "Route 24, the Dwight Way line", or for a train "The Key Route’s Berkeley line". */
    heading: string;
    title: string;
    towns: string[];
    otherNames: OtherName[];
    history: string[];
    /**
     * A tram service with a number, a tram service with none, or a train service: the Key Route's or the Southern
     * Pacific's.
     */
    kind: 'route' | 'line' | 'train';
    /**
     * Who ran it, for the page's facts: for a route the company of 1932, and for a line the company of 1911, with that
     * year said where the company merged into another the year after.
     */
    company: string;
    /** The same company as the data names it, such as `Key Route`: what the index groups the train lines by. */
    operator: string;
    /** What lights it up on the network map: its service, by id. */
    lit: { ids: string[] };
    drawn: 'all' | 'part';
    /** What of the route is not drawn or not certain, in the data's words for a visitor. */
    caveat: string | undefined;
    /** Its openings and closings, earliest first. */
    events: Event[];
    /** The first opening and the last closing, for the facts at the head of the page. */
    span: { label: string; when: string; date: string }[];
    /** Where it really ended, spelled out. An end it only carries on from is left out. */
    ends: string[];
    /** The length of what is drawn. */
    metres: number;
    streets: StreetRidden[];
    met: RouteMet[];
    /** The four all-day buses that follow most of it, each a tenth of it or more, longest first. */
    buses: BusNow[];
    /** The part of it that at least one all-day bus runs along, from 0 to 1. Nothing where no bus was matched. */
    covered: number | undefined;
    /** The part of the world a map of it shows, and nothing where no part of it is drawn. */
    frame: Frame | undefined;
    /** The street names of that map: its own streets, and the longer of the others that carried a line. */
    labels: Label[];
    /** The sources its lines and dates rest on. */
    sources: Source[];
    /** What its story rests on, apart from those. */
    storySources: Cited[];
}
