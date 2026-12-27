// The shapes of the files a route page is made from, and of the page's facts once they are joined. Each file's own
// folder describes it: data/CLAUDE.md, maps/network/CLAUDE.md and maps/buses/CLAUDE.md. Nothing checks these types
// against the files but the build and routes.test.ts, which read every one.
import type { Frame, Kind, Label, Point } from '../map/types.ts';

/** What the page says of a route that no build can work out: an entry of `data/routes.json`. */
export interface RouteContent {
    /** The route's permanent id in `maps/network/network.json`, such as `key-24`. */
    id: string;
    /** The page's address under the route pages' folder. */
    slug: string;
    /** The Key System's name for the route, every word spelled out. */
    title: string;
    towns?: string[];
    'other names'?: OtherName[];
    /** The route's story, a paragraph to an entry. */
    history?: string[];
}

/** A name the route had at another time. */
export interface OtherName {
    name: string;
    /** The month it began, as `1934-11`, where known. */
    from?: string;
}

/** `data/routes.json`. */
export interface RouteContents {
    routes: RouteContent[];
}

/** When a route, or a part of it, closed. */
export interface Closing {
    part: string;
    /** As `1938-02-01`. */
    date: string;
    source: string;
}

/** A route as `maps/network/network.json` lists it. */
export interface ListedRoute {
    /** Its permanent id, such as `key-24`, which every file joins on. */
    id: string;
    /** Its number in 1932, or letters where it had none. */
    no: string;
    name: string;
    kind: Kind;
    /** Whether the whole route is drawn. */
    drawn: 'all' | 'part';
    /** What is missing or assumed. */
    note?: string;
    closed?: Closing[];
    /** The ends that are not real ends, because the route carries on along a part not drawn. */
    'goes on at'?: string[];
    /** Each run rides every street named but the first and last, which say where it starts and ends. */
    runs: { streets: string[] }[];
}

/** `maps/network/network.json`, as far as the route pages read it. */
export interface RouteList {
    /** Points that a run may start or end at, by name. */
    places: Record<string, Point>;
    routes: {
        /** The date the routes are true for, as `1932-12-05`. */
        date: string;
        lines: ListedRoute[];
    };
}

/** A source that the network data cites: an entry of `maps/network/sources.json`. */
export interface Source {
    title: string;
    maker: string;
    /** The date of the network it shows. A source cited only for a date of opening or closing has none. */
    shows?: string;
    url: string;
}

/** `maps/network/sources.json`. */
export interface Sources {
    sources: Record<string, Source>;
}

/** How often a bus route runs, as `maps/buses/CLAUDE.md` works it out. */
type Service = 'all-day' | 'rush-hour' | 'school' | 'overnight';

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
    feed: {
        /** The credit AC Transit's terms ask for wherever the data is shown. */
        credit: string;
        page: string;
    };
    'bus routes': Record<string, { name: string; service: Service }>;
    lines: {
        /** The old line's permanent id. */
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
}

/** Another route that this one met. */
export interface RouteMet {
    route: string;
    slug: string;
    /** As the page's heading names it. */
    heading: string;
    /** Whether the two ran along the same street for a stretch, or only crossed or touched. */
    how: 'shared' | 'crossed';
}

/** A bus that runs along the route's streets today. */
export interface BusNow {
    route: string;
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
    /** The page's heading: "Route 24, the Dwight Way line". */
    heading: string;
    title: string;
    towns: string[];
    otherNames: OtherName[];
    history: string[];
    /** The date the route is drawn for, as `1932-12-05`. */
    date: string;
    drawn: 'all' | 'part';
    note: string | undefined;
    closed: Closing[];
    /** Where it really ended, spelled out. An end it only carries on from is left out. */
    ends: string[];
    /** The length of what is drawn. */
    metres: number;
    streets: StreetRidden[];
    met: RouteMet[];
    /** The all-day buses that follow a tenth of it or more, longest first. */
    buses: BusNow[];
    /** The part of it that at least one all-day bus runs along, from 0 to 1. Nothing where no bus was matched. */
    covered: number | undefined;
    /** The part of the world a map of it shows, and nothing where no part of it is drawn. */
    frame: Frame | undefined;
    /** The street names of that map: its own streets, and the longer of the others that carried a line. */
    labels: Label[];
    /** The sources its lines and dates rest on. */
    sources: Source[];
}
