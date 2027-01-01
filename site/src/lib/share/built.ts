// Every page's share picture, listed once at build time from the pages themselves: a service's, a town's and a
// company's show the photograph picked to lead the page, or else its map with its lines lit; a trace's shows its
// first photograph, or its place marked on the map; a neighborhood's shows the photograph picked to lead it, or its
// center and its lines on the map; an index of lines shows the whole network, and a page with none
// of these the tram. The route src/routes/share/ draws each to a file, and src/routes/+layout.server.ts tells each
// page's head of its own. Server only: it reads files. .claude/rules/page-heads.md says more.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import opentype from 'opentype.js';
import water from '#maps/data/water.json';
import labels from '#maps/labels.json';
import { pages as companies } from '#lib/companies/built.ts';
import { baseFor } from '#lib/map/base.ts';
import { network } from '#lib/map/built.ts';
import { pages as neighborhoods } from '#lib/neighborhoods/built.ts';
import {
    photograph,
    photographsAround,
    photographsAt,
    photographsBy,
    photographsIn,
    photographsOf,
} from '#lib/photos/built.ts';
import type { Photo } from '#lib/photos/types.ts';
import { records, towns as townRecords } from '#lib/rail/built.ts';
import { EVERY_SECTION } from '#lib/sections.ts';
import { pages as services } from '#lib/services/built.ts';
import { pages as towns } from '#lib/towns/built.ts';
import { pages as traces } from '#lib/traces/built.ts';
import colorsCss from '../../built/colors.css?raw';
import { cardOf, drawable } from './card.ts';
import type { CardMap, Kit } from './card.ts';

/** A page's share picture: whose it is, what it says and what it shows. */
export interface Share {
    /** The page's path, as `/traces/northbrae-tunnel`. */
    page: string;
    title: string;
    photo: Photo | undefined;
    map: CardMap | undefined;
    /** What the picture shows, in words, for a reader who cannot see it. */
    alt: string;
}

/** Where a page's picture is served, from the page's path. */
export const pictureOf = (page: string): string => `/share${page}.jpg`;

const whole: CardMap = { frame: labels.frame, lit: undefined, marks: [] };

function share(page: string, title: string, lead: Photo | undefined, map: CardMap | undefined, subject: string): Share {
    let beside = 'above a small teal and cream tram on grassy track';
    if (lead !== undefined) beside = `beside a photograph: ${lead.alt}`;
    else if (map !== undefined)
        beside = `beside a map of the East Bay\u{2019}s historic tram and train lines${subject}`;
    return { page, title, photo: lead, map, alt: `\u{201C}${title}\u{201D} in green poster lettering, ${beside}` };
}

/** The photograph picked by hand to lead a page, where the page shows it. */
const picked = (photos: Photo[], id: string | undefined): Photo | undefined =>
    id === undefined ? undefined : photos.find((photo) => photo.id === id);

/** Every share picture, by its page's path. */
export const shares: Share[] = [
    ...EVERY_SECTION.map((section) =>
        share(
            section.route,
            section.title,
            undefined,
            ['/history', '/services', '/towns', '/neighborhoods'].includes(section.route) ? whole : undefined,
            '',
        ),
    ),
    share('/tram', 'A new kind of tram', undefined, undefined, ''),
    share(
        '/trams-came-first',
        'The trams came first',
        photograph('car-720-below-a-north-cragmont-billboard'),
        undefined,
        '',
    ),
    share(
        '/streetcar-suburbs',
        'Streetcar suburbs',
        photograph('streetcar-on-an-east-bay-street-lined'),
        undefined,
        '',
    ),
    share('/reuse', 'Reuse & privacy', undefined, undefined, ''),
    share('/about', 'About the campaign', undefined, undefined, ''),
    share('/press', 'Press', undefined, undefined, ''),
    share('/contact', 'Get in touch', undefined, undefined, ''),
    ...services.map((page) =>
        share(
            `/services/${page.slug}`,
            page.heading,
            picked(photographsOf(page.id), records.services.find((one) => one.id === page.id)?.page?.photo),
            page.frame === undefined ? undefined : { frame: page.frame, lit: page.lit, marks: [] },
            ', with this line marked',
        ),
    ),
    ...towns.map((page) =>
        share(
            `/towns/${page.slug}`,
            page.heading,
            picked(photographsIn(page.name), townRecords.find((one) => one.name === page.name)?.page?.photo),
            page.frame === undefined ? undefined : { frame: page.frame, lit: page.lit, marks: [] },
            `, with those of ${page.name} marked`,
        ),
    ),
    ...companies.map((page) =>
        share(
            `/companies/${page.slug}`,
            page.title,
            picked(photographsBy(page), records.companies.find((one) => one.id === page.id)?.page?.photo),
            page.frame === undefined ? undefined : { frame: page.frame, lit: page.lit, marks: [] },
            ', with this company\u{2019}s marked',
        ),
    ),
    ...neighborhoods.map((page) =>
        share(
            `/neighborhoods/${page.slug}`,
            page.heading,
            picked(
                photographsAround(
                    page.id,
                    page.traces.map((trace) => trace.id),
                    page.photo,
                ),
                page.photo,
            ),
            { frame: page.frame, lit: page.lit, marks: [page.center.point] },
            `, with those of ${page.name} marked`,
        ),
    ),
    ...traces.map((page) =>
        share(
            `/traces/${page.slug}`,
            page.title,
            photographsAt(page.id, page.photo)[0],
            page.frame === undefined || page.point === undefined
                ? undefined
                : {
                      frame: page.frame,
                      lit: page.services.length > 0 ? { ids: page.services.map((service) => service.id) } : undefined,
                      marks: [page.point],
                  },
            ', with the place marked',
        ),
    ),
];

/** A color of src/built/colors.css, which assets.ts writes from style/colors.tokens.json, by its variable's name. */
function color(name: string): string {
    const found = new RegExp(`--color-${name}: (?<hex>#[0-9A-F]{6});`, 'v').exec(colorsCss)?.groups?.['hex'];
    if (found === undefined) throw new Error(`The share pictures need the color ${name}, which colors.css lacks.`);
    return found;
}

let made: Kit | undefined;

/** What every card is drawn with, read once. The build runs in site/, so the paths start there. */
function kit(): Kit {
    made ??= {
        font: opentype.parse(readFileSync(path.resolve('../fonts/northbrae/fonts/Northbrae-Bold.otf'))),
        hex: color,
        tram: readFileSync(path.resolve('../models/tram_car/drawings/tram-bowtie.svg'), 'utf8'),
        network,
        water,
        base: (frame) => baseFor(frame),
    };
    return made;
}

/** Where a fetched photograph is kept between builds. A copy's address is named after its contents. */
const KEPT = path.resolve('node_modules/.cache/share-photographs');
/** The width of copy a card is drawn from, in px, where the photograph has one that wide. */
const WIDE_ENOUGH = 900;

/** A photograph's file, from the campaign's own store or from the last build that fetched it. */
async function fileOf(photo: Photo): Promise<Buffer> {
    const copies = photo.srcset.split(', ').map((copy) => {
        const [address = '', wide = ''] = copy.split(' ', 2);
        return { address, wide: Number(wide.replace('w', '')) };
    });
    const { address } = copies.find((copy) => copy.wide >= WIDE_ENOUGH) ?? copies.at(-1) ?? { address: photo.large };
    const kept = path.join(KEPT, encodeURIComponent(address));
    try {
        return readFileSync(kept);
    } catch {
        // Not fetched yet.
    }

    let failure = '';
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            const response = await fetch(address);
            if (response.ok) {
                const file = Buffer.from(await response.arrayBuffer());
                mkdirSync(KEPT, { recursive: true });
                writeFileSync(kept, file);
                return file;
            }
            failure = `status ${String(response.status)}`;
        } catch (error) {
            failure = error instanceof Error ? error.message : String(error);
        }
    }
    throw new Error(`The share picture of ${photo.id} could not fetch ${address}: ${failure}`);
}

/** A page's share picture, drawn, as a JPEG. */
export async function drawn(one: Share): Promise<Buffer> {
    const { font } = kit();
    if (!drawable(font, one.title)) {
        throw new Error(`The share picture of ${one.page} has a letter Northbrae cannot draw: ${one.title}`);
    }
    if (one.photo !== undefined) {
        const { license } = one.photo;
        return cardOf(kit(), one.title, {
            kind: 'photo',
            file: await fileOf(one.photo),
            // A license asks for the credit wherever the photograph is shown.
            credit: license === undefined ? undefined : `Photo: ${license.credit}, ${license.name}`.toUpperCase(),
        });
    }
    return cardOf(kit(), one.title, one.map === undefined ? { kind: 'tram' } : { kind: 'map', map: one.map });
}
