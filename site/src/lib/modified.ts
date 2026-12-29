// The day each history page's record last changed, from git: what the sitemap gives as a page's `lastmod` and the
// page's structured data as its `dateModified`. It is the author's date of the last commit that changed the
// record the page's words are in, in data/rail/, and never the day of the build: a search engine trusts these
// dates only while they are true. A page with no record of its own, as an index, has none. Server only.
import { execFileSync } from 'node:child_process';
import { pages as companies } from '#lib/companies/built.ts';
import { towns as townRecords } from '#lib/rail/built.ts';
import { pages as services } from '#lib/services/built.ts';
import { pages as towns } from '#lib/towns/built.ts';
import { pages as traces } from '#lib/traces/built.ts';

const FOLDERS = ['services', 'towns', 'companies', 'traces'].map((kind) => `data/rail/${kind}`);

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

const changed = days();
const of = (kind: string, id: string): string | undefined => changed.get(`data/rail/${kind}/${id}.json`);

type Dated = [page: string, day: string | undefined];

/** The day each page's record last changed, by the page's path. A record not yet committed has no day. */
export const modified: Record<string, string | undefined> = Object.fromEntries<string | undefined>([
    ...services.map((page): Dated => [`/services/${page.slug}`, of('services', page.id)]),
    ...towns.map((page): Dated => [
        `/towns/${page.slug}`,
        of('towns', townRecords.find((one) => one.name === page.name)?.id ?? ''),
    ]),
    ...companies.map((page): Dated => [`/companies/${page.slug}`, of('companies', page.id)]),
    ...traces.map((page): Dated => [`/traces/${page.slug}`, of('traces', page.id)]),
]);
