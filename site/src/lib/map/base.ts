// Today's streets and landmarks for a page's map, read once at build time from maps/base/data/. A page's
// +page.server.ts hands its map's frame to baseFor() and the result to the map component's `base`.
import landmarks from '#base/data/landmarks.json';
import all from '#base/data/streets.json';
import { baseIn } from './drawing.ts';
import type { Base, Frame, Landmark } from './types.ts';

// A map wider than this, in degrees of longitude, is drawn without the minor streets, which at that scale are a
// grey haze and are most of the file, and without the dot at each town's middle, which the town's name stands for.
const MINOR_WITHIN = 0.25;

// Made once, so that two maps of one page share a street and the page's data holds it once.
const streets: Base['streets'] = all.map(({ class: kind, points }) => ({ class: kind, points }));
const main = streets.filter((street) => street.class !== 'minor');

/** Whether a landmark is a town's middle, which a town's name stands for on a map that shows many towns. */
const central = (place: Landmark): boolean => place.kind === 'point' && place.name.startsWith('Downtown ');

/** What a map of this frame draws under the historic lines. */
export function baseFor(frame: Frame): Base;
export function baseFor(frame: Frame | undefined): Base | undefined;
export function baseFor(frame: Frame | undefined): Base | undefined {
    if (frame === undefined) return undefined;
    const wide = frame[2] - frame[0] > MINOR_WITHIN;
    return baseIn(
        { streets: wide ? main : streets, landmarks: wide ? landmarks.filter((place) => !central(place)) : landmarks },
        frame,
    );
}
