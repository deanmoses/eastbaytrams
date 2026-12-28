// The known weak spots of the old network's data, worked out at build time: what the records, the claims and the built
// map file show of themselves, by #lib/rail/quality.ts, and the two lists of faults that are known and let stand, each
// with its reason: the shapes that look wrong in maps/network/, and the corners that do not fit today's streets in
// data/. The lines and the water are for the maps of them.
import accepted from '#maps/suspects-accepted.json';
import water from '#maps/data/water.json';
import labels from '#maps/labels.json';
import corners from '#data/legs-accepted.json';
import { file, lines } from '#lib/map/built.ts';
import { suspects } from '#lib/map/suspects.ts';
import type { Fault, Suspect } from '#lib/map/suspects.ts';
import type { Kind } from '#lib/map/types.ts';
import { claims, records } from '#lib/rail/built.ts';
import { qualityOf } from '#lib/rail/quality.ts';
import type { Group, Section } from '#lib/rail/quality.ts';
import { sources } from '#lib/routes/built-sources.ts';
import { spelledOut } from '#lib/routes/routes.ts';
import type { PageServerLoad } from './$types';

const FAULTS: Record<Fault, string> = {
    turn: 'the line hooks or spikes',
    step: 'the line steps sideways and back',
    short: 'the line is a stub',
    end: 'the line stops with no end marked',
};
const KINDS: Record<Kind, string> = { tram: 'tram', key: 'Key Route train', sp: 'Southern Pacific train' };
/** What is wrong at a corner, by the name data/check_legs.py gives the fault. */
const CORNERS: Record<string, string> = {
    apart: 'the record has a line turn from one into the other, and today the two do not meet',
    'one spot': 'the track\u{2019}s two ends are one spot on today\u{2019}s streets',
    'several spots': 'the cross street meets the track\u{2019}s street at several spots',
    beyond: 'the cross street lies beyond the track\u{2019}s end',
    'legs apart': 'a route leaves the track here and picks up the next one some way off',
};
const LIST = new Intl.ListFormat('en-US');
// A suspect is the fault of a listed entry within this many metres of it, as src/lib/map/suspects.test.ts holds.
const NEAR = 30;

/** Why a suspect is let stand: the reason of its entry in the list. */
function reasonOf(suspect: Suspect): string[] {
    const entry = accepted.find(
        (one) =>
            one.fault === suspect.fault &&
            Math.hypot((one.at[0] - suspect.at[0]) * 87_960, (one.at[1] - suspect.at[1]) * 111_320) <= NEAR,
    );
    return entry === undefined ? [] : [entry.reason];
}

// North to south, so the numbers run down the map.
const found = suspects(lines).toSorted((a, b) => b.at[1] - a.at[1]);

const shape: Section = {
    id: 'shape',
    title: 'Places where a line\u{2019}s shape looks wrong',
    about:
        'A program looks for a hook, a step sideways, a stub and a line that stops with no end marked. Each is ' +
        'ringed and numbered on the maps. Not every one is a fault: a street in the hills winds. Each has been ' +
        'looked at and let stand, for the reason given.',
    numbered: true,
    items: found.map((suspect) => ({
        subject: { text: spelledOut(suspect.street) },
        where: `${FAULTS[suspect.fault]}, on the ${LIST.format(suspect.kinds.map((kind) => KINDS[kind]))} line`,
        says: [`Measured: ${suspect.measure}.`, ...reasonOf(suspect)],
    })),
};

const streetOf = (id: string | undefined): string => {
    const track = records.tracks.find((one) => one.id === id);
    return track === undefined ? (id ?? '') : (track.name ?? spelledOut(track.street));
};

const unfit: Section = {
    id: 'corners',
    title: 'Corners that do not fit today\u{2019}s streets',
    about:
        'A check lays every track out along today\u{2019}s streets. At these corners the record and the streets ' +
        'do not agree, mostly because a street has since been cut or rebuilt. Each has been let stand, for the ' +
        'reason given. One whose reason begins \u{201C}Open\u{201D} is not settled.',
    items: corners.map((corner) => ({
        subject: {
            text:
                corner.streets === undefined
                    ? `${spelledOut(corner.name ?? '')} on ${streetOf(corner.track)}`
                    : `${spelledOut(corner.streets[0])} and ${spelledOut(corner.streets[1])}`,
        },
        where: CORNERS[corner.fault] ?? corner.fault,
        says: [corner.reason],
    })),
};

const titles = Object.fromEntries(Object.values(sources.sources).map((source) => [source.id, source.title]));
const [where, ...rest] = qualityOf(records, file, claims, titles);
const groups: Group[] = where === undefined ? [] : [{ ...where, sections: [...where.sections, shape, unfit] }, ...rest];

export const load: PageServerLoad = () => ({
    groups,
    water,
    network: lines,
    frame: labels.frame,
    /** Where each suspect is, in the order of the list. */
    marks: found.map((suspect) => suspect.at),
});
