// The two days of each history page, from git. The day its record last changed is what the sitemap gives as the
// page's `lastmod` and its structured data as its `dateModified`: the author's date of the last commit that changed
// the record the page's words are in, in data/rail/. The day the page was first published is its `datePublished`:
// the date of the first commit in which that record held a page's words, which is not the record's first where the
// words came later. Neither is ever the day of the build: a search engine trusts these dates only while they are
// true. A page with no record of its own, as an index, has neither. Server only.
import { execFileSync } from 'node:child_process';
import { pages as companies } from '#lib/companies/built.ts';
import { pages as neighborhoods } from '#lib/neighborhoods/built.ts';
import { towns as townRecords } from '#lib/rail/built.ts';
import { pages as services } from '#lib/services/built.ts';
import { pages as towns } from '#lib/towns/built.ts';
import { pages as traces } from '#lib/traces/built.ts';

const FOLDERS = ['services', 'towns', 'companies', 'traces', 'neighborhoods'].map((kind) => `data/rail/${kind}`);

const git = (...words: string[]): string => execFileSync('git', words, { cwd: '..', encoding: 'utf8' });

/** The day of the last commit that changed each record, by its path from the repo's root. */
function days(): Map<string, string> {
    // A checkout with only the latest commits would date every record to the oldest of them.
    if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
        throw new Error(
            'The pages take their dates of last change from git, which needs the whole history: check out with fetch-depth: 0.',
        );
    }
    const found = new Map<string, string>();
    let day = '';
    // Newest first: a day on a line of its own after a mark, then the files that commit changed.
    for (const line of git('log', '--format=@%as', '--name-only', '--', ...FOLDERS).split('\n')) {
        if (line.startsWith('@')) day = line.slice(1);
        else if (line !== '' && !found.has(line)) found.set(line, day);
    }
    return found;
}

/**
 * The day of the first commit that gave each record its page, by the record's path from the repo's root. It reads
 * the commits that added or took out the line that opens a record's `page`, as the formatter writes it.
 */
function firstDays(): Map<string, string> {
    const found = new Map<string, string>();
    let day = '';
    // Newest first, so the last day kept for a record is its oldest.
    for (const line of git('log', '-G^ {4}"page":', '--format=@%as', '--name-only', '--', ...FOLDERS).split('\n')) {
        if (line.startsWith('@')) day = line.slice(1);
        else if (line !== '') found.set(line, day);
    }
    return found;
}

type Dated = [page: string, day: string | undefined];

/** A day of every page with a record, by the page's path, from the days of the records. */
function byPage(recorded: Map<string, string>): Record<string, string | undefined> {
    const of = (kind: string, id: string): string | undefined => recorded.get(`data/rail/${kind}/${id}.json`);
    return Object.fromEntries<string | undefined>([
        ...services.map((page): Dated => [`/services/${page.slug}`, of('services', page.id)]),
        ...towns.map((page): Dated => [
            `/towns/${page.slug}`,
            of('towns', townRecords.find((one) => one.name === page.name)?.id ?? ''),
        ]),
        ...companies.map((page): Dated => [`/companies/${page.slug}`, of('companies', page.id)]),
        ...traces.map((page): Dated => [`/traces/${page.slug}`, of('traces', page.id)]),
        ...neighborhoods.map((page): Dated => [`/neighborhoods/${page.slug}`, of('neighborhoods', page.id)]),
    ]);
}

/** The day each page's record last changed, by the page's path. A record not yet committed has no day. */
export const modified = byPage(days());

/** The day each page was first published, by the page's path. A record not yet committed has no day. */
export const published = byPage(firstDays());
