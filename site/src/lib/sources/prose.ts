// A page's copy with its notes: the passages and the dated facts of a record's `page`, each with the numbers of the
// notes it rests on. Every history page's copy goes through here, so that a service's, a town's, a company's and a
// trace's words are cited the same way. It reads no file itself.
import type { Basis, Dated, Paragraph } from '../../built/schemas/company.d.ts';
import { plainOf, runsOf } from '../links/links.ts';
import type { Addresses, Run } from '../links/links.ts';
import { curlyQuotes } from '../quotes.ts';
import { plain } from '../rail/records.ts';
import { dateWords } from '../words.ts';
import type { Mark, NoteBook } from './notes.ts';
import { citationOf } from './sources.ts';
import type { Citation, Sources } from './sources.ts';

/** A run of a page's words, and the numbers of its notes, which the page sets after it. */
export interface CitedPassage {
    /** The words alone, as a reader sees them. */
    text: string;
    /** The same words as the page draws them: each run plain, or a link. */
    runs: Run[];
    /** None for words of our own, as that a date was not found. */
    marks: Mark[];
}

/** Something a page tells with its date, in words for a page. */
export interface DatedFact {
    /** The date as the data has it. */
    date: string;
    /** The date in words, such as `May 7, 1892` or `about 1905`. */
    when: string;
    /** What the date is called among the facts at the head of a page. Most have none. */
    label: string | undefined;
    what: string;
    marks: Mark[];
}

/** The marks of what rests on a basis: none where it has no claim. */
const marksOf = (book: NoteBook, basis: Basis | undefined): Mark[] =>
    book.cite(basis?.claims ?? [], basis?.against ?? []);

/**
 * A paragraph of a record as a page shows it. `links` has the address of every record's page, for the links in
 * its words. The words' quotation marks are made curly here and not left to `curled()`, which takes each text by
 * itself: it would open a quotation at the apostrophe of "'s" where those two letters follow a link.
 */
export const paragraphOf = (book: NoteBook, written: Paragraph, links: Addresses): CitedPassage[] =>
    written.map((passage) => {
        const text = curlyQuotes(plainOf(passage.text));
        return { text, runs: runsOf(passage.text, text, links, book.from), marks: marksOf(book, passage.basis) };
    });

/** A paragraph's words alone, for a page's description. */
export const wordsOf = (paragraph: CitedPassage[]): string => paragraph.map((passage) => passage.text).join(' ');

/** The paragraphs of a record, in order: its notes are numbered as it is read. */
export const proseOf = (book: NoteBook, written: Paragraph[] | undefined, links: Addresses): CitedPassage[][] =>
    (written ?? []).map((paragraph) => paragraphOf(book, paragraph, links));

/** A dated fact of a record as a page shows it. */
export const datedOf = (book: NoteBook, dated: Dated): DatedFact => ({
    date: plain(dated.date),
    when: dateWords(dated.date),
    label: dated.label,
    what: dated.what,
    marks: marksOf(book, dated.basis),
});

/** The addresses a page's notes send a reader to: the page each claim was read on, and its work's own. */
const notedBy = (book: NoteBook, sources: Sources): Set<string> =>
    new Set([
        ...book.notes.map((note) => note.citation.url),
        ...[...book.cited].flatMap((claim) => sources.sources[claim.slice(0, claim.indexOf('/'))]?.url ?? []),
    ]);

/**
 * The works a page names under its notes, each once: the sources of `read`, by id, which are the maps and lists its
 * lines were read from. One a note already cites is left out.
 */
export function worksOf(book: NoteBook, sources: Sources, read: Iterable<string>): Citation[] {
    const noted = notedBy(book, sources);
    const ids = new Set(read);
    const works = Object.entries(sources.sources).flatMap(([id, source]) => (ids.has(id) ? [citationOf(source)] : []));
    return works.filter(
        (work, at) => !noted.has(work.url) && works.findIndex((other) => other.url === work.url) === at,
    );
}
