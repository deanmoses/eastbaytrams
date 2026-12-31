// The shapes of the files a town page is made from, and of the page's facts once they are joined. data/schemas/
// describes the records and the built map. Nothing checks these types against them but the build and
// towns.test.ts, which read every one. A town's record is not among them: its type is made from
// data/schemas/town.schema.json.
import type { Frame, Kind, Point, Selection } from '../map/types.ts';
import type { Note } from '../sources/notes.ts';
import type { DatedFact, CitedPassage } from '../sources/prose.ts';
import type { Citation } from '../sources/sources.ts';

import type { Town } from '../../built/schemas/town.d.ts';

export type { Town } from '../../built/schemas/town.d.ts';

/** A town's limits of today: an entry of `maps/network/data/towns.json`. */
export interface Limits {
    name: string;
    rings: Point[][];
}

/**
 * A tram service that ran in the town: one with a page of its own, or a service with none that ran here on a
 * street no page covers.
 */
export interface TramHere {
    /** Its page's address. A service with no page has none: it is named and not linked. */
    slug: string | undefined;
    /** As its page's heading names it, or for a service with no page, by the tracks it is known from. */
    heading: string;
    /** A numbered tram's number, and the name to stand under it in a table: with no number, the heading. */
    route: string | undefined;
    line: string;
    /** Whether it had a number in the list of 1932. */
    numbered: boolean;
    /** How much of it lies in the town. */
    metres: number;
}

/** A train line that ran in the town: a service that is not a tram's. */
export interface TrainHere {
    /** As its page's heading names it, or for a line with no page, as its record names it. */
    name: string;
    /** Its page's address. A train line with no page has none: it is named and not linked. */
    slug: string | undefined;
    kind: Exclude<Kind, 'tram'>;
    metres: number;
}

/** A street of the town that carried rails. */
export interface StreetHere {
    /** Today's name, spelled out. */
    name: string;
    metres: number;
    /** What ran along it. */
    kinds: Kind[];
    /** The lines with a page that ran along it here, the numbered trams first: each as a cell names it, and its page. */
    lines: { name: string; slug: string }[];
    /** What it was called in the trams' time, in this town. */
    formerly: { name: string; where: string; until: string | undefined }[];
}

/** Another town with a page. */
export interface TownLink {
    name: string;
    slug: string;
}

/** Everything a town's page shows, joined from the files. */
export interface TownPage {
    name: string;
    /** Whether it is a city or a place that belongs to none: the `type` of its record. */
    type: Town['type'];
    slug: string;
    /** The page's heading: "The trams of Berkeley". */
    heading: string;
    /** The first and the last tram, where a source gives them. */
    first: DatedFact | undefined;
    last: DatedFact | undefined;
    /** Its story, a paragraph to an entry, each as its passages. */
    story: CitedPassage[][];
    /** The tram services that ran here: the numbered ones first. */
    trams: TramHere[];
    trains: TrainHere[];
    /** The streets that carried rails, longest first. */
    streets: StreetHere[];
    /** The length of the streets that carried trams, and of those that carried trains. A street with both is in both. */
    metres: { tram: number; train: number };
    /** The towns its lines ran on into, north to south. */
    neighbors: TownLink[];
    /** What the map lights up. */
    lit: Selection;
    /** The part of the world a map of it shows, and nothing where no line is drawn in the town. */
    frame: Frame | undefined;
    /** Every note the page cites, in the order it first cites them: its first and last tram, then its story. */
    notes: Note[];
    /** The maps and lists its lines were read from. */
    works: Citation[];
}
