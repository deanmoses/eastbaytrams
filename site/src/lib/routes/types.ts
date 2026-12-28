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
    /** The photograph that leads the page, by its id in data/photos.json, picked by hand. */
    photo?: string;
    /** The Key System's name for the route, every word spelled out. A line of track is named by its street or place. */
    title: string;
    towns?: string[];
    'other names'?: OtherName[];
    /** The route's story, a paragraph to an entry. */
    history?: string[];
    /** What the story rests on. */
    sources?: Cited[];
}

/** Something a page cites that is not among the map's sources. */
export interface Cited {
    title: string;
    url: string;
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

/** How a date is to be read where the source does not give it outright: no later than, no earlier than, or about. */
type When = 'by' | 'after' | 'about';

/** What ran when a line opened. A street that had horse cars and then electric ones has a date for each. */
type Power = 'horse' | 'cable' | 'steam' | 'electric';

/** When a route, or a part of it, opened or closed, as `maps/network/network.json` records it. */
export interface Dated {
    /** The part of the route the date holds for, in words. `the whole route` where it is all of it. */
    part: string;
    /** A year, a year and month, or a day: `1905`, `1909-03`, `1891-05-12`. */
    date: string;
    when?: When;
    /** On an opening only: what ran. */
    as?: Power;
    /** On an opening that changed the cars on rails already there: what ran before. */
    from?: Power;
    /** An id of `maps/network/sources.json`. */
    source: string;
    /** The issue or page the date was read in, where the source is a run of them. */
    url?: string;
}

/** What a street was called while trams ran on it: an entry of `names` in `maps/network/network.json`. */
export interface OldName {
    /** As the Census would write it, such as `Grove St`. More than one name is parted by a semicolon. */
    name: string;
    town: string;
    /** The stretch that had the name, in words. Nothing ties an old name to a stretch of the geometry. */
    where: string;
    /** When the name went, read with `when`. Left out where the date was not found. */
    until?: string;
    when?: When;
}

/** A route as `maps/network/network.json` lists it. */
export interface ListedRoute {
    /** Its permanent id, such as `key-24`, which every file joins on. */
    id: string;
    /** A route's number in 1932, or letters where it had none. A line of the track layer has none. */
    no?: string;
    name: string;
    kind: Kind;
    /**
     * Who ran it, in words a page can show: `Key System` for a route, and for a line of track the company of the
     * 1911 map, such as `Oakland Traction`, which merged into another in 1912.
     */
    company: string;
    /** Whether the whole route is drawn. A line of the track layer does not say. */
    drawn?: 'all' | 'part';
    /** What is missing or assumed, written for a researcher. The pages do not show it. */
    note?: string;
    /** The same for a visitor, in one to three plain sentences: what is not drawn, and what is not certain. */
    caveat?: string;
    opened?: Dated[];
    closed?: Dated[];
    /** The ends that are not real ends, because the route carries on along a part not drawn. */
    'goes on at'?: string[];
    /** Each run rides every street named but the first and last, which say where it starts and ends. */
    runs: { streets: string[] }[];
}

/** `maps/network/network.json`, as far as the route pages read it. */
export interface RouteList {
    /** Points that a run may start or end at, by name. */
    places: Record<string, Point>;
    /** Old street names, by today's name as the Census spells it. */
    names: { streets: Record<string, OldName[]> };
    routes: {
        /** The date the routes are true for, as `1932-12-05`. */
        date: string;
        lines: ListedRoute[];
    };
    /** The track of about 1916, a line to each stretch of rails. One that no route of 1932 ran on has a page. */
    track: { lines: ListedRoute[] };
}

/** A source that the network data cites: an entry of `maps/network/sources.json`. */
export interface Source {
    title: string;
    maker: string;
    /** The date of the network it shows. A source cited only for a date of opening or closing has none. */
    shows?: string;
    url: string;
    /** Whether it is of the time, a later history, or a website. */
    strength: 'period' | 'secondary' | 'web';
}

/** `maps/network/sources.json`. */
export interface Sources {
    sources: Record<string, Source>;
}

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
     * A numbered service of the 1932 list, a tram line of the track layer that no such route ran on, or a train line of
     * that layer: the Key Route's or the Southern Pacific's.
     */
    kind: 'route' | 'line' | 'train';
    /**
     * Who ran it, for the page's facts: for a route the company of 1932, and for a line the company of 1911, with that
     * year said where the company merged into another the year after.
     */
    company: string;
    /** The same company as the data names it, such as `Key Route`: what the index groups the train lines by. */
    operator: string;
    /** What lights it up on the network map: a route by its id among the routes, a line among the track. */
    lit: { routes: string[] } | { track: string[] };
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
