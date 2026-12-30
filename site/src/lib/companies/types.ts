// The shape of a company page's facts once they are joined. What the page says that no build can work out is the
// `page` of the company's record, whose type is made from data/schemas/company.schema.json.
import type { Frame, Kind, Selection } from '../map/types.ts';
import type { Note } from '../sources/notes.ts';
import type { DatedFact, CitedPassage } from '../sources/prose.ts';
import type { Citation } from '../sources/sources.ts';

/** A service of a company: a tram with a number, a tram with none, or a train. */
export interface CompanyService {
    /** Its permanent id, such as `key-24` or `sp-ellsworth`. */
    id: string;
    /** Its page's address. A service with no page has none: it is named and not linked. */
    slug: string | undefined;
    /** As its page's heading names it, or for a service with no page, by the tracks it is known from. */
    heading: string;
    /** A numbered tram's number, and the name to stand under it in a table: with no number, the heading. */
    route: string | undefined;
    line: string;
    /** A tram with a number in the list of 1932, a tram with none, or a train. */
    group: 'numbered' | 'tram' | 'train';
    kind: Kind;
    /** The length of it that is drawn. */
    metres: number;
    /** The years of its first opening and its last closing, where the data has them. */
    opened: string | undefined;
    closed: string | undefined;
    /** For a tram with no page: the pages of another company's numbered trams that ran on its rails, where it is told. */
    told: { slug: string; heading: string }[];
    /** The company it passed to, where this one handed it on: it is on that company's page too. */
    later: CompanyLink | undefined;
}

/** A town a company ran in. */
export interface CompanyTown {
    name: string;
    /** Its page's address. */
    slug: string;
    /** How many of the lines the page lists ran inside the town's limits of today. */
    lines: number;
    /** The length of the company's streets inside the town's limits of today. */
    metres: number;
}

/** Another company with a page. */
interface CompanyLink {
    slug: string;
    title: string;
    /** Its name inside a sentence: "the Key System", "Oakland Traction". */
    inWords: string;
}

/** Everything a company's page shows, joined from the files. */
export interface CompanyPage {
    /** The company's id in data/rail/companies/. */
    id: string;
    slug: string;
    /** The company's name in a list or a link, with no article: `Key System`. */
    name: string;
    /** Its name inside a sentence: "the Key System", "Oakland Traction". */
    inWords: string;
    /** The page's heading: "The Key System". */
    title: string;
    summary: string;
    /** How it began running, as words that end a sentence: "with a train from downtown Berkeley to the San Francisco ferry". */
    beganWith: string | undefined;
    /** Every service the company ran, by id. One it handed on is another company's too. */
    ids: string[];
    /** Its dates, earliest first. */
    events: DatedFact[];
    /** Its story, a paragraph to an entry, each as its passages. */
    history: CitedPassage[][];
    /** What is not known or not settled, an entry to a paragraph. */
    uncertain: CitedPassage[][];
    /** Its services: the numbered trams, then the other trams, then the trains. */
    services: CompanyService[];
    /** The towns it ran in, north to south. */
    towns: CompanyTown[];
    /** The year the first of its services opened and the year the last of them closed, as the records have them. */
    ran: { opened: string | undefined; closed: string | undefined };
    /** The length of the streets that carried its trams, and of those that carried its trains. */
    metres: { tram: number; train: number };
    /** The years the company began and ended, where its record has them. */
    began: string | undefined;
    ended: string | undefined;
    /** The company its track and services passed to, and those whose track and services passed to it. */
    into: CompanyLink | undefined;
    tookIn: CompanyLink[];
    /** What the map lights up: every service that is the company's, by id. */
    lit: Selection;
    /** The part of the world a map of it shows, and nothing where none of its services is drawn. */
    frame: Frame | undefined;
    /** Every note the page cites, in the order it first cites them: its dates, its story, then what is not certain. */
    notes: Note[];
    /** The maps and lists its services were read from. */
    works: Citation[];
}
