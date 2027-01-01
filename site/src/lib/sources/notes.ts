// A page's numbered notes: each is one claim of data/evidence/claims/, cited where the page states a fact that rests
// on it. A page makes one book, asks it for the marks of each fact in the order the page shows them, and lists the
// book's notes at its foot. It reads no file itself.
import type { Claim } from '../../built/schemas/claim.d.ts';
import { citationOf } from './sources.ts';
import type { Citation, Sources } from './sources.ts';

/** A note's number where a fact cites it, as `[3]`. */
export interface Mark {
    /** The note's number, from 1. */
    n: number;
    /** Whether it is the first mark of that note on the page: the one the note links back to. */
    first: boolean;
}

/** One thing a source says. */
interface Said {
    /** Its own words where `quoted`, else our plain statement of them. */
    words: string;
    quoted: boolean;
    /**
     * Whether the quote is as a machine read it from a scan, misread letters and all: the note says so, and its link
     * is to the scan.
     */
    machineRead: boolean;
}

/** One note: a source as it was read for one claim, and what it says. */
export interface Note {
    n: number;
    citation: Citation;
    /** Where in the source it is: the page, the sheet or the volume. */
    locator: string | undefined;
    /** What the page it was read on asks of a reader before it shows the source. None where anyone can open it. */
    access: Claim['access'];
    /**
     * What the source says there. A note a number leads to says one thing. One that is only listed gathers all that
     * was read in the same place, so a work quoted four times is cited once.
     */
    says: Said[];
    /** The date of the network the source shows, where it records one moment. */
    asOf: string | undefined;
    /** Whether a number in the text leads to it. One that none leads to has no link back. */
    marked: boolean;
    /**
     * What a note with no number in the text is about, where the page says: a service's opening sentence carries no
     * numbers, so what it says is cited by name, as `Where it ran`, or `Where it ran, and who ran it` for both.
     */
    about: string | undefined;
    /**
     * Whether the page cites it as a source that says otherwise: a rival date, weighed and not followed. The note
     * says so. A claim that one fact rests on and that says otherwise than another has two notes, one of each kind:
     * with one, the number beside the fact it differs from would lead to a note that reads as support.
     */
    otherwise: boolean;
    /**
     * On a note of a work an earlier note cites in full: the name the work is cited by here, its author's. None where
     * the citation is given in full: the first of a work, a work with no author, whose citation is short already,
     * and one whose author has another work on the page.
     */
    short: string | undefined;
}

// How a claim was read where its quote is a machine's reading of a scan. No claim says that anyone has since held its
// words to the scan.
const MACHINE_READ = new Set<Claim['medium']>(['OCR text', "reader's OCR text", 'search snippet']);

/** What tells one note from another: the claim, or where it was read for a claim with no words to show. */
const keyOf = (claim: Claim, id: string): string =>
    claim.quote !== undefined || claim.statement !== undefined
        ? id
        : `${claim.url} ${claim.locator ?? ''} ${claim.headline ?? ''}`;

/** The same, for the note of a claim cited as saying otherwise, which is apart from the note of what it supports. */
const AGAINST = ' against';

/** A page's notes, numbered in the order its facts first cite them. */
export interface NoteBook {
    /** The page's record, for an error. */
    from: string;
    /**
     * The marks of a fact that rests on these claims, by id. A claim cited before keeps its number, and so does one
     * with no words to show that was read in the same place as another: the two would be the same note twice.
     * `against` are the claims that say otherwise than the fact, whose marks follow. Their numbers are their own:
     * never that of the same claim where a fact rests on it.
     */
    cite: (claims: string[], against?: string[]) => Mark[];
    /**
     * Lists the claims of a fact whose words carry no number, under what the fact is about where that is given. One a
     * number already leads to is left as it is. `against` are the claims that say otherwise, listed after.
     */
    list: (claims: string[], about?: string, against?: string[]) => void;
    /** Every note cited so far, in order. */
    notes: Note[];
    /** Every claim cited or listed so far, by id. */
    cited: Set<string>;
}

/** An empty book for one page. `from` names the page's record, for an error. It fails on a claim that is not there. */
export function noteBook(claims: Map<string, Claim>, sources: Sources, from: string): NoteBook {
    const numbered = new Map<string, number>();
    /** The source of each note, by its number less one. */
    const works: string[] = [];
    const notes: Note[] = [];
    const cited = new Set<string>();
    const found = (id: string): Claim => {
        const claim = claims.get(id);
        if (claim === undefined) throw new Error(`${from} rests on the claim ${id}, which is not there.`);
        return claim;
    };
    const saidBy = (claim: Claim): Said[] => {
        const words = claim.quote ?? claim.statement;
        const quoted = claim.quote !== undefined;
        return words === undefined ? [] : [{ words, quoted, machineRead: quoted && MACHINE_READ.has(claim.medium) }];
    };
    const cite = (ids: string[], marked = true, about?: string, otherwise = false): Mark[] =>
        [...new Set(ids)].flatMap((id, at, all): Mark[] => {
            const claim = found(id);
            cited.add(id);
            const key = keyOf(claim, id) + (otherwise ? AGAINST : '');
            // Two claims of one fact that come to the same note get one mark.
            if (all.slice(0, at).some((other) => keyOf(found(other), other) + (otherwise ? AGAINST : '') === key))
                return [];
            const before = numbered.get(key);
            if (before !== undefined) return [{ n: before, first: false }];
            const source = sources.sources[claim.source];
            if (source === undefined) throw new Error(`The claim ${id} names a source that is not there.`);
            const n = notes.length + 1;
            numbered.set(key, n);
            const citation = citationOf(source, claim);
            const again = works.includes(claim.source);
            const shared = notes.some(
                (note, held) => note.citation.author === citation.author && works[held] !== claim.source,
            );
            works.push(claim.source);
            notes.push({
                n,
                citation,
                locator: claim.locator,
                access: claim.access,
                says: saidBy(claim),
                asOf: source['as of'],
                marked,
                about,
                otherwise,
                short: again && !shared ? citation.author : undefined,
            });
            return [{ n, first: true }];
        });
    return {
        from,
        notes,
        cited,
        // A fact's marks read in order, whichever of its claims was numbered first.
        cite: (ids, against = []) => [
            ...cite(ids).toSorted((a, b) => a.n - b.n),
            ...cite(
                against.filter((id) => !ids.includes(id)),
                true,
                undefined,
                true,
            ).toSorted((a, b) => a.n - b.n),
        ],
        list: (ids, about, against = []) => {
            for (const id of new Set(ids)) {
                const claim = found(id);
                const key = keyOf(claim, id);
                const before = notes.find((note) => note.n === numbered.get(key));
                // Read in the same place, under the same heading, as one already listed for the same thing: its words
                // join that note.
                const beside = notes.find(
                    (note) =>
                        !note.marked &&
                        note.about === about &&
                        note.citation.url === claim.url &&
                        note.citation.headline === claim.headline &&
                        note.locator === claim.locator,
                );
                if (before === undefined && beside !== undefined) {
                    cited.add(id);
                    numbered.set(key, beside.n);
                    beside.says.push(...saidBy(claim));
                } else if (before === undefined) cite([id], false, about);
                // One already listed for something else is about both.
                else if (
                    about !== undefined &&
                    before.about !== undefined &&
                    !before.about.toLowerCase().includes(about.toLowerCase())
                )
                    before.about = `${before.about}, and ${about.charAt(0).toLowerCase()}${about.slice(1)}`;
            }
            cite(
                against.filter((id) => !ids.includes(id) && !numbered.has(keyOf(found(id), id) + AGAINST)),
                false,
                about,
                true,
            );
        },
    };
}
