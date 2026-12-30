// Fails when a doc anywhere in the repo names a file or an npm script that is not there, or when code names a doc that
// is not. The docs are read by Claude, which takes a path in one at its word, so a file moved or renamed has to take
// its mentions along. It checks the whole repo and lives in site/ because that is the repo's one Node project, whose
// lint and type check cover it. scripts/lint.sh runs it.
//
// What counts as a name, in markdown:
// - a path in backticks (`site/src/app.html`, or `src/app.html` in site/CLAUDE.md), from the repository's root or from
//   the doc's own folder, and the target of a relative link. One with a `<placeholder>`, a `*` or a `{` in it is
//   skipped, and so is one git ignores. One that starts with a `/` is an address on the site, not a file.
// - a file name alone (`build.py`), which is of a file beside the doc or in a folder the doc names, such as
//   `static/built/`. A built file git ignores counts as there when the doc names its folder.
// - the `paths` of a rule in .claude/rules/, each of which has to match a file, or the rule would never load.
// - `npm run <script>`, which has to be a script of site/package.json.
// In any other file: the path of a doc from the root, such as docs/domain-model.md.
//
// Usage: node site/check-docs.ts

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

/** A path with no folder in it is taken for a file beside the doc only when it ends in one of these. */
const CODE_FILE = /^[\w.\-]+\.(?:css|geojson|html|json|jsonc|md|py|sh|svelte|tf|ts|yml)$/v;

function git(...args: string[]): string[] {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' })
        .split('\n')
        .filter((line) => line !== '');
}

/** What git has already been asked about, since each question starts a process and docs repeat their names. */
const ignored = new Map<string, boolean>();

function isIgnored(file: string): boolean {
    let answer = ignored.get(file);
    if (answer === undefined) {
        try {
            execFileSync('git', ['check-ignore', '--quiet', file], { cwd: ROOT, stdio: 'ignore' });
            answer = true;
        } catch {
            answer = false;
        }
        ignored.set(file, answer);
    }
    return answer;
}

/** The names of the scripts in site/package.json. */
function siteScripts(): Set<string> {
    const manifest: unknown = JSON.parse(readFileSync(path.join(ROOT, 'site', 'package.json'), 'utf8'));
    if (typeof manifest !== 'object' || manifest === null || !('scripts' in manifest)) return new Set();
    const { scripts } = manifest;
    return new Set(typeof scripts === 'object' && scripts !== null ? Object.keys(scripts) : []);
}

const files = git('ls-files', '--cached', '--others', '--exclude-standard').filter((file) =>
    existsSync(path.join(ROOT, file)),
);
const topLevel = new Set(readdirSync(ROOT));
const scripts = siteScripts();

/** Whether `name`, found in the doc at `doc`, is a file or folder from the root, beside the doc or in a folder it names. */
function isThere(name: string, text: string, doc: string): boolean {
    const here = path.dirname(doc);
    // Most names are of files that are there, so look before asking git, which is slow.
    const places = [name, path.join(here, name)];
    if (places.some((file) => existsSync(path.join(ROOT, file)))) return true;
    if (places.some((file) => isIgnored(file))) return true;
    if (name.includes('/')) return false;
    // A file name alone: in a folder the doc names, from the root or from the doc's own folder.
    const folders = [...text.matchAll(/`(?<folder>[\w.\/\-]+\/)`/gv)]
        .map(({ groups }) => groups?.['folder'] ?? '')
        .flatMap((folder) => [folder, path.join(here, folder)]);
    return (
        folders.some((folder) => isIgnored(path.join(folder, name))) ||
        files.some((file) => path.basename(file) === name && folders.includes(`${path.dirname(file)}/`))
    );
}

/** Whether a path with a folder in it starts somewhere real: at the root, or in the doc's own folder. */
function startsSomewhere(name: string, doc: string): boolean {
    const [first = ''] = name.split('/', 1);
    return topLevel.has(first) || existsSync(path.join(ROOT, path.dirname(doc), first));
}

/** The patterns under `paths` in a rule's frontmatter that match no file. A folder git ignores may hold any. */
function idlePatterns(text: string): string[] {
    const [before, frontmatter = ''] = text.split('---\n', 2);
    if (before !== '') {
        return [];
    }
    return (
        [...frontmatter.matchAll(/^ +- ['"](?<pattern>[^'"\n]+)['"]$/gmv)]
            .map(({ groups }) => groups?.['pattern'] ?? '')
            .filter((pattern) => !isIgnored(`${pattern.split('/', 1)[0] ?? ''}/`))
            // Git reads the pattern as a rule's `paths` are read: `**` crosses folders, `*` does not.
            .filter(
                (pattern) =>
                    git('ls-files', '--cached', '--others', '--exclude-standard', '--', `:(glob)${pattern}`).length ===
                    0,
            )
            .map((pattern) => `no file matches: ${pattern}`)
    );
}

function missingPaths(text: string, doc: string): string[] {
    const quoted = [...text.matchAll(/`(?<name>[^`\s]+)`/gv)]
        .map(({ groups }) => groups?.['name'] ?? '')
        .filter((name) => !name.startsWith('/') && !/[*<>\{\}]/v.test(name))
        .filter((name) => (name.includes('/') ? startsSomewhere(name, doc) : CODE_FILE.test(name)));
    const linked = [...text.matchAll(/\]\((?<name>[^\s\)#:]+)(?:#[^\s\)]*)?\)/gv)].map(
        ({ groups }) => groups?.['name'] ?? '',
    );
    return [...quoted, ...linked].filter((name) => !isThere(name, text, doc)).map((name) => `no such file: ${name}`);
}

function missingScripts(text: string): string[] {
    return [...text.matchAll(/npm run (?<script>[\w:\-]+)/gv)]
        .map(({ groups }) => groups?.['script'] ?? '')
        .filter((script) => !scripts.has(script))
        .map((script) => `no such npm script in site/package.json: ${script}`);
}

function missingDocs(text: string): string[] {
    return [
        ...text.matchAll(
            /(?<![\w.\/\-])(?<name>(?:[\w.\-]+\/)*(?:CLAUDE|README)\.md|(?:docs|\.claude\/rules)\/(?:[\w\-]+\/)*[\w\-]+\.md)/gv,
        ),
    ]
        .map(({ groups }) => groups?.['name'] ?? '')
        .filter((name) => !existsSync(path.join(ROOT, name)))
        .map((name) => `no such doc: ${name}`);
}

const problems = files
    .filter((file) => /\.(?:css|html|jsonc?|md|py|sh|svelte|tf|ts|yml)$/v.test(file) && !file.includes('package-lock'))
    .flatMap((file) => {
        const text = readFileSync(path.join(ROOT, file), 'utf8');
        const found = file.endsWith('.md')
            ? [...missingPaths(text, file), ...missingScripts(text), ...idlePatterns(text)]
            : missingDocs(text);
        return [...new Set(found)].map((problem) => `${file}: ${problem}`);
    });

if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
}
