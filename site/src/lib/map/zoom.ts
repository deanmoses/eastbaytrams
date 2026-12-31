// The arithmetic of a map a reader can move and zoom, ZoomMap.svelte: where the reader is looking, what part of the
// world that shows, how heavy the lines are at that scale, which of today's streets are drawn, and the lettering,
// which is set anew at every scale: the streets' names and the lines' own. `sheetOf()` is all of a drawing that
// depends on the scale, and a page's still drawing, made at build time by still-map.ts, is set by it too.
import {
    LETTER_WIDE,
    PLACE_LEAD,
    PLACE_SIZE,
    chosen,
    covers,
    crosses,
    isStretch,
    nameOf,
    projection,
} from './drawing.ts';
import type { View } from './drawing.ts';
import type {
    Base,
    Card,
    Frame,
    Kind,
    Label,
    Landmark,
    Network,
    Pin,
    Pixel,
    Place,
    Point,
    Selection,
    Street,
    Stretch,
} from './types.ts';

const M_PER_DEG = 111_320;

/** Where a reader is looking: the place at the middle of the map, and how many metres of ground a px shows. */
export interface Looking {
    at: Point;
    scale: number;
}

/** What a service is called: `calledOf()` of src/lib/rail/records.ts makes it. */
export interface Called {
    number?: string;
    name: string;
}

// The closest a reader may come, in metres to a px: a block of houses fills a phone.
export const CLOSEST = 0.8;
// Today's side streets are drawn closer than this. A landmark has a level of its own, `within` in the data.
const MINOR_WITHIN = 18;
// Lettering appears closer than these: the names of streets that carried rails, the lines' own names, and the names
// of today's freeways, main streets and side streets.
const RAIL_STREETS_WITHIN = 24;
const LINES_WITHIN = 16;
// On a page that lights some lines up, the others are named closer than this.
const OTHER_LINES_WITHIN = 8;
// And its own lines are named from this many times as far out.
const OWN_FARTHER = 2;
const FREEWAY_NAMES_WITHIN = 24;
const MAJOR_NAMES_WITHIN = 12;
const MINOR_NAMES_WITHIN = 4.5;
// The sizes of that lettering, in px.
// A ring is 13 px in radius, and lettering keeps this far from its middle.
const MARK_CLEAR = 17;
// The size of a ring's name, and how far under the ring's middle its line is, in px.
const MARK_NAME_SIZE = 14;
const MARK_NAME_DOWN = 30;
const RAIL_STREET_SIZE = 14;
const OWN_STREET_SIZE = 20;
const LINE_SIZE = 14;
const MAJOR_SIZE = 12.5;
const MINOR_SIZE = 11.5;
// A name is set again about this often along a long street, in px, and two of the same words keep this far apart.
const EVERY = 420;
const SAME_APART = 260;
// Where a name's place is taken it is tried at these shares of the way to the next place, the nearest first.
const SLIDES = [0, 0.08, -0.08, 0.16, -0.16, 0.24, -0.24, 0.32, -0.32, 0.4, -0.4];
// Lettering keeps this far from other lettering, in px.
const GAP = 4;

const squashAt = (latitude: number): number => Math.cos((latitude * Math.PI) / 180);

/** The part of the world a drawing `wide` by `tall` px shows of what a reader is looking at. */
export function frameOf({ at, scale }: Looking, wide: number, tall: number): Frame {
    const [lon, lat] = at;
    const across = (wide * scale) / 2 / (M_PER_DEG * squashAt(lat));
    const up = (tall * scale) / 2 / M_PER_DEG;
    return [lon - across, lat - up, lon + across, lat + up];
}

/** The look that fits a frame into a drawing `wide` by `tall` px. */
export function fitting([west, south, east, north]: Frame, wide: number, tall: number): Looking {
    const at: Point = [(west + east) / 2, (south + north) / 2];
    const across = (east - west) * M_PER_DEG * squashAt(at[1]);
    const up = (north - south) * M_PER_DEG;
    return { at, scale: Math.max(across / wide, up / tall) };
}

/** A look moved by px on the drawing, east and south, and held inside `bounds` and between the two scales. */
export function moved(
    { at, scale }: Looking,
    [east, south]: Pixel,
    to: number,
    bounds: Frame,
    farthest: number,
): Looking {
    const [lon, lat] = at;
    const held = Math.min(Math.max(to, CLOSEST), farthest);
    return {
        at: [
            Math.min(Math.max(lon + (east * scale) / (M_PER_DEG * squashAt(lat)), bounds[0]), bounds[2]),
            Math.min(Math.max(lat - (south * scale) / M_PER_DEG, bounds[1]), bounds[3]),
        ],
        scale: held,
    };
}

/**
 * How many times their usual width the lines are drawn at a scale: half of it where a px is 64 m or more, as on a
 * phone that shows the whole network, and twice it at 4 m or less, a neighborhood.
 */
export function weightAt(scale: number): number {
    const weight = 2 - (1.5 * (Math.log2(scale) - 2)) / 4;
    return Math.round(Math.min(Math.max(weight, 0.5), 2) * 100) / 100;
}

function landmarkPoints(landmark: Landmark): Point[] {
    if (landmark.kind === 'area' || landmark.kind === 'green') return landmark.ring;
    return landmark.kind === 'line' ? landmark.points : [landmark.at];
}

/**
 * Today's streets and landmarks that a frame shows at a scale: a landmark from its own level in, and open land at
 * any. A street keeps its
 * name, for the lettering.
 */
export function groundIn(
    streets: Street[],
    landmarks: Landmark[],
    frame: Frame,
    scale: number,
): Base & { streets: Street[] } {
    const close = scale < MINOR_WITHIN;
    return {
        streets: streets.filter((street) => (close || street.class !== 'minor') && crosses(street.points, frame)),
        landmarks: landmarks
            .filter((place) => {
                if (place.kind === 'green') return covers(place.ring, frame);
                const points = landmarkPoints(place);
                // A point is a line of no length.
                const inside = crosses(points.length > 1 ? points : [...points, ...points], frame);
                return inside && scale < place.within;
            })
            // An area outside the level of its name is its outline alone.
            .map((place) =>
                place.kind === 'area' && place.named !== undefined && scale >= place.named
                    ? {
                          kind: 'green' as const,
                          ring: place.ring,
                          source: place.source,
                          ...(place.as ? { as: place.as } : {}),
                      }
                    : place,
            ),
    };
}

/** A street's name as the map letters it: the data's own short forms, `Hwy` for `Highway` and `MLK` for the long name. */
export const lettered = (name: string): string =>
    name.replace(/^Highway /v, 'Hwy ').replace('Martin Luther King', 'MLK');

/** A round piece of ground on the drawing that lettering covers: its middle and how far it reaches. */
type Disc = [x: number, y: number, reach: number];

/** The ground taken on a drawing, as discs, to keep lettering off lettering. */
function ground() {
    const CELL = 48;
    const cells = new Map<string, Disc[]>();
    const cell = (value: number): number => Math.floor(value / CELL);
    return {
        add(discs: Disc[]): void {
            for (const disc of discs) {
                const name = `${String(cell(disc[0]))} ${String(cell(disc[1]))}`;
                const held = cells.get(name);
                if (held) held.push(disc);
                else cells.set(name, [disc]);
            }
        },
        /** Whether none of the discs comes within `gap` px of one already there. */
        clear(discs: Disc[], gap: number): boolean {
            return discs.every(([x, y, reach]) => {
                for (let across = cell(x) - 1; across <= cell(x) + 1; across += 1) {
                    for (let down = cell(y) - 1; down <= cell(y) + 1; down += 1) {
                        const held = cells.get(`${String(across)} ${String(down)}`) ?? [];
                        if (held.some((other) => Math.hypot(other[0] - x, other[1] - y) < other[2] + reach + gap)) {
                            return false;
                        }
                    }
                }
                return true;
            });
        },
    };
}

/** A line on the drawing, with how far along it each of its spots is. */
interface Run {
    pixels: Pixel[];
    sums: number[];
    length: number;
}

function runOf(points: Point[], view: View): Run {
    const pixels = points.map((point) => view.xy(point));
    const sums = [0];
    for (const [index, [x, y]] of pixels.entries()) {
        const before = pixels[index - 1];
        if (before) sums.push((sums.at(-1) ?? 0) + Math.hypot(x - before[0], y - before[1]));
    }
    return { pixels, sums, length: sums.at(-1) ?? 0 };
}

/** The spot a distance along a line. */
function spotAt({ pixels, sums }: Run, distance: number): Pixel {
    for (const [index, from] of pixels.entries()) {
        const to = pixels[index + 1];
        const [start = 0, end = 0] = [sums[index], sums[index + 1]];
        if (!to) break;
        if (distance <= end && end > start) {
            const share = Math.max(0, (distance - start) / (end - start));
            return [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
        }
    }
    return pixels.at(-1) ?? [0, 0];
}

/** How a name is set against its street: above it, on it, or below it, as a reader of the name sees it. */
type Side = 'above' | 'on' | 'below';

interface Name {
    text: string;
    size: number;
    bold: boolean;
    ink?: 'line' | 'train';
    side: Side;
    /** How far a name beside its street keeps from the street's middle, in px. */
    off: number;
}

/** The discs under a piece of lettering whose middle is at a spot, set at an angle in degrees. */
function discsOf([x, y]: Pixel, angle: number, wide: number, size: number): Disc[] {
    const turn = (angle * Math.PI) / 180;
    const discs: Disc[] = [];
    const count = Math.max(1, Math.ceil(wide / (size * 0.6)));
    for (let index = 0; index <= count; index += 1) {
        const along = -wide / 2 + (wide * index) / count;
        discs.push([x + along * Math.cos(turn), y + along * Math.sin(turn), size * 0.55]);
    }
    return discs;
}

/**
 * The lettering of one name at a distance along a line, and the ground it covers. Nothing where it does not fit,
 * unless it may run `past` the line's ends: then it is set along what there is of the line under it.
 */
function setAlong(
    run: Run,
    distance: number,
    name: Name,
    past = false,
): { label: Label; discs: Disc[]; middle: Pixel } | undefined {
    const wide = name.text.length * name.size * LETTER_WIDE;
    const fits = distance >= wide / 2 && distance + wide / 2 <= run.length;
    if (!fits && !past) return undefined;
    const from = spotAt(run, Math.max(0, distance - wide / 2));
    const to = spotAt(run, Math.min(run.length, distance + wide / 2));
    const reach = Math.hypot(to[0] - from[0], to[1] - from[1]);
    // A street that bends under the name is no place for straight lettering.
    const under = Math.min(run.length, distance + wide / 2) - Math.max(0, distance - wide / 2);
    if (reach < under * 0.96 || reach < 1) return undefined;
    let angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI;
    if (angle > 90) angle -= 180;
    if (angle <= -90) angle += 180;
    const turn = (angle * Math.PI) / 180;
    // How far the foot of the letters is above the street's middle.
    const rise = { above: name.off, on: -name.size * 0.35, below: -name.off - name.size * 0.72 }[name.side];
    const at: Pixel = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const foot: Pixel = [at[0] + rise * Math.sin(turn), at[1] - rise * Math.cos(turn)];
    const half = rise + name.size * 0.35;
    const middle: Pixel = [at[0] + half * Math.sin(turn), at[1] - half * Math.cos(turn)];
    return {
        label: {
            text: name.text,
            size: name.size,
            px: [Math.round(foot[0] * 10) / 10, Math.round(foot[1] * 10) / 10],
            angle: Math.round(angle * 10) / 10,
            halo: true,
            ...(name.bold ? { style: 'Bold' as const } : {}),
            ...(name.ink === undefined ? {} : { ink: name.ink }),
        },
        discs: discsOf(middle, angle, wide, name.size),
        middle,
    };
}

/** What the lines of one sort on a stretch of street are called together, or nothing where the street's name says it. */
function linesCalled(stretch: Stretch, kinds: Kind[], called: Record<string, Called>): string | undefined {
    const ids = [
        ...new Set(stretch.properties.services.filter(({ kind }) => kinds.includes(kind)).map(({ id }) => id)),
    ];
    const all = ids.flatMap((id) => called[id] ?? []);
    const numbered = all
        .filter((service) => service.number !== undefined)
        .toSorted((a, b) => (a.number ?? '').localeCompare(b.number ?? '', 'en', { numeric: true }));
    const [only] = numbered;
    if (only !== undefined && numbered.length === 1) return `${only.number ?? ''} ${only.name}`;
    if (numbered.length > 1) return numbered.map((service) => service.number).join(' \u{B7} ');
    // A service with no name of its own is called by its street, which the street's name already says.
    const street = stretch.properties.street.split(' ', 1)[0] ?? '';
    const names = [...new Set(all.map((service) => service.name))].filter((name) => !name.includes(street));
    return names.length > 0 && names.length <= 2 ? names.join(' \u{B7} ') : undefined;
}

/** About where the map component sets the name of a landmark that is an area or a line. */
function nameSpot(place: Exclude<Place, { kind: 'point' }>, view: View): Pixel {
    if (place.kind === 'water') return view.xy(place.at);
    if (place.kind === 'line') {
        const [x, y] = view.xy(place.points[Math.floor(place.points.length / 2)] ?? [0, 0]);
        return [x, y - 14];
    }
    if (place.label) return view.xy(place.label);
    const pixels = place.ring.map((point) => view.xy(point));
    const xs = pixels.map((pixel) => pixel[0]);
    const ys = pixels.map((pixel) => pixel[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

/** What a map's lettering is set from. */
interface Lettered {
    network: Network;
    /** Today's streets in the frame, as `groundIn()` gives them. */
    streets: Street[];
    landmarks: Landmark[];
    /** Lettering the map component sets itself, level, such as the towns' names: this keeps off it. */
    given: Label[];
    called: Record<string, Called>;
    /** The places the map rings: the lettering keeps off the rings. */
    marks?: Point[];
    /** The lines the page lights up: their streets and names are set first. */
    lit?: Selection | undefined;
    /** The lit lines are the page's subject: their streets are named larger. */
    strong?: boolean;
}

/**
 * The lettering of a map at a scale, set by spots on a drawing `width` px wide: the names of the streets that carried
 * rails above them, the lines' own names below them in the lines' colors, and the names of today's other streets on
 * them. Each is set at places fixed in the world for a scale, so that it stays where it is as the reader moves. On a
 * page that lights some lines up, the other lines are named only closer in.
 */
export function lettering(
    { network, streets, landmarks, given, called, marks = [], lit, strong = false }: Lettered,
    frame: Frame,
    width: number,
    scale: number,
): Label[] {
    const view = projection(frame, width);
    const weight = weightAt(scale);
    const taken = ground();
    const rails = ground();
    const labels: Label[] = [];
    const said = new Map<string, Pixel[]>();
    // A name comes this often along a street: a distance fixed on the ground for each doubling of the scale.
    const every = (EVERY * 2 ** Math.round(Math.log2(scale))) / scale;

    // The rings and the lettering given come first: the map component sets those, about here.
    for (const mark of marks) taken.add([[...view.xy(mark), MARK_CLEAR]]);
    for (const town of given) {
        const wide = town.text.length * town.size * (LETTER_WIDE + (town.spacing ?? 0));
        const [x, y] = town.at === undefined ? town.px : view.xy(town.at);
        const along = { start: wide / 2, middle: 0, end: -wide / 2 }[town.anchor ?? 'middle'];
        const middle: Pixel = [x + along, y - town.size * 0.35];
        taken.add(discsOf(middle, 0, wide, town.size));
    }
    /** A name set at a distance along a line, if it fits there and is clear. */
    const setAt = (run: Run, name: Name, distance: number, keepOff: boolean, past = false): boolean => {
        const made = setAlong(run, distance, name, past);
        if (!made) return false;
        const [x, y] = made.middle;
        if (x < 0 || x > view.width || y < 0 || y > view.height) return false;
        const same = said.get(name.text) ?? [];
        if (same.some((other) => Math.hypot(other[0] - x, other[1] - y) < SAME_APART)) return false;
        if (!taken.clear(made.discs, GAP) || (keepOff && !rails.clear(made.discs, 1))) return false;
        taken.add(made.discs);
        said.set(name.text, [...same, made.middle]);
        labels.push(made.label);
        return true;
    };
    /**
     * Sets a name at each of its places along a line. Where a place is taken, by a tram line that crosses there or
     * by other lettering, the name slides along the line to the nearest spot that is clear, up to most of the way to
     * the next place.
     */
    const set = (run: Run, name: Name, shift: number, keepOff: boolean): void => {
        const count = Math.max(1, Math.round(run.length / every));
        const apart = run.length / count;
        for (let index = 0; index < count; index += 1) {
            for (const slide of SLIDES) {
                if (setAt(run, name, apart * (index + shift + slide), keepOff)) break;
            }
        }
    };

    // The page's own lines first, then the longest, so that what gives way is the same whichever part of the world is
    // on show.
    const stretches = network.features
        .filter((feature) => isStretch(feature))
        .filter((stretch) => crosses(stretch.geometry.coordinates, frame))
        .map((stretch) => ({
            stretch,
            run: runOf(stretch.geometry.coordinates, view),
            own: lit !== undefined && stretch.properties.kinds.some((kind) => chosen(stretch, kind, lit)),
        }))
        .toSorted((a, b) => Number(b.own) - Number(a.own) || b.run.length - a.run.length);
    const railStreets = new Set(stretches.flatMap(({ stretch }) => [stretch.properties.street, nameOf(stretch)]));
    /** How close the reader must be for a stretch's lines to be named: the page's own from farther, the rest closer. */
    const linesWithin = (own: boolean): number => {
        if (own) return LINES_WITHIN * OWN_FARTHER;
        return lit === undefined ? LINES_WITHIN : OTHER_LINES_WITHIN;
    };
    /** How far a name keeps from the middle of a stretch: its lines lie side by side, and it clears the outermost. */
    const offOf = (stretch: Stretch): number =>
        weight * (strong ? 3 : 2) + 3 + ((stretch.properties.kinds.length - 1) * 6 * weight) / 2;
    // Each of the page's own streets is named once before anything else, large, halfway along the longest stretch
    // of it on show, and past that stretch's ends where the stretch is shorter than the name.
    if (scale < RAIL_STREETS_WITHIN) {
        const done = new Set<string>();
        for (const { run, stretch, own } of stretches) {
            const street = nameOf(stretch);
            if (!own || done.has(street)) continue;
            const name = { text: lettered(street), size: OWN_STREET_SIZE, bold: true, side: 'above' as const };
            const placed = SLIDES.some((slide) =>
                setAt(run, { ...name, off: offOf(stretch) }, run.length * (0.5 + slide), false, true),
            );
            if (placed) done.add(street);
        }
    }
    // The landmarks' names take their ground only now: one gives way to a page's own street, and the map component
    // moves it or leaves it out.
    for (const place of landmarks) {
        if (place.kind === 'green') continue;
        const lines = place.lines ?? [place.name];
        const wide = Math.max(...lines.map((line) => line.length)) * PLACE_SIZE * LETTER_WIDE;
        if (place.kind === 'point') {
            const [x, y] = view.xy(place.at);
            taken.add(discsOf([x + 9 + wide / 2, y], 0, wide, PLACE_SIZE));
            taken.add(discsOf([x, y + 22], 0, wide, PLACE_SIZE));
            continue;
        }
        const [x, y] = nameSpot(place, view);
        for (const index of lines.keys()) {
            taken.add(discsOf([x, y + (index - (lines.length - 1) / 2) * PLACE_LEAD], 0, wide, PLACE_SIZE));
        }
    }
    for (const { run, stretch, own } of stretches) {
        const off = offOf(stretch);
        for (let along = 0; along <= run.length; along += 8) rails.add([[...spotAt(run, along), off - 2]]);
        if (scale < linesWithin(own)) {
            const trams = linesCalled(stretch, ['tram'], called);
            const trains = linesCalled(stretch, ['key', 'sp'], called);
            const line = { size: LINE_SIZE, bold: true, side: 'below' as const, off };
            if (trams !== undefined) set(run, { ...line, text: trams, ink: 'line' }, 0.5, false);
            if (trains !== undefined)
                set(run, { ...line, text: trains, ink: 'train' }, trams === undefined ? 0.5 : 0.22, false);
        }
        if (scale < RAIL_STREETS_WITHIN) {
            const text = lettered(nameOf(stretch));
            const size = own ? OWN_STREET_SIZE : RAIL_STREET_SIZE;
            set(run, { text, size, bold: true, side: 'above', off }, 0.5, false);
        }
    }

    // Today's other streets: the freeways first, then the main streets, then the side streets.
    const rank = { freeway: 0, major: 1, minor: 2 };
    const within = { freeway: FREEWAY_NAMES_WITHIN, major: MAJOR_NAMES_WITHIN, minor: MINOR_NAMES_WITHIN };
    const named = streets
        .filter((street) => street.name !== '' && scale < within[street.class] && !railStreets.has(street.name))
        .map((street) => ({ street, run: runOf(street.points, view) }))
        .toSorted((a, b) => rank[a.street.class] - rank[b.street.class] || b.run.length - a.run.length);
    for (const { street, run } of named) {
        const main = street.class !== 'minor';
        const name = { text: lettered(street.name), size: main ? MAJOR_SIZE : MINOR_SIZE, bold: main, off: 0 };
        set(run, { ...name, side: 'on' }, 0.5, true);
    }
    return labels;
}

/**
 * A place a map marks with a dot. One with a name is the page's subject: its dot is the larger, brick one, with
 * the name under it. One with none is one of many, and with a card its dot is a link that opens the card.
 */
export interface Mark {
    at: Point;
    name?: string;
    card?: Card;
}

/** What a map is drawn from, whatever part of the world it shows. */
interface Asked {
    network: Network;
    /** Every street of today, with its name: all of maps/base/data/streets.json. */
    streets: Street[];
    /** Every landmark of maps/base/data/landmarks.json. */
    landmarks: Landmark[];
    called: Record<string, Called>;
    /** Lettering set level whatever the scale: the towns' names and a page's own. */
    given: Label[];
    marks?: Mark[];
    lit?: Selection | undefined;
    strong?: boolean;
}

/**
 * All of a drawing that depends on its scale: today's streets and landmarks under the lines, every piece of
 * lettering, and how heavy the lines are. The map a reader moves is drawn from this at each scale, and so is a
 * page's still drawing at build time, at the scale it opens on.
 */
export function sheetOf(
    { network, streets, landmarks, called, given, marks = [], lit, strong = false }: Asked,
    frame: Frame,
    width: number,
    scale: number,
): { base: Base; labels: Label[]; weight: number } {
    const base = groundIn(streets, landmarks, frame, scale);
    const view = projection(frame, width);
    // The name of the page's own place is set under its dot, on a paper edge.
    const names = marks.flatMap((mark): Label[] => {
        if (mark.name === undefined) return [];
        const [x, y] = view.xy(mark.at);
        return [{ text: mark.name, size: MARK_NAME_SIZE, style: 'Bold', halo: true, px: [x, y + MARK_NAME_DOWN] }];
    });
    const level = [...given, ...names];
    const set = { network, streets: base.streets, landmarks: base.landmarks, given: level, called, lit, strong };
    return {
        base,
        weight: weightAt(scale),
        labels: [...level, ...lettering({ ...set, marks: marks.map((mark) => mark.at) }, frame, width, scale)],
    };
}

/** A page's marks as the map component takes them. */
export const pinsOf = (marks: Mark[]): Pin[] =>
    marks.map(({ at, name, card }): Pin => {
        if (name !== undefined) return { at, main: true };
        return card ? { at, link: { id: card.id, href: card.href, label: card.heading } } : { at };
    });

/** How many metres of ground a px shows on a drawing of a frame `width` px wide. */
export const scaleOf = (frame: Frame, width: number): number => fitting(frame, width, Infinity).scale;

/**
 * The level lettering that lies whole on the part of the world a reader sees, by a guess at its width on a map
 * `width` px wide. Lettering set by a spot on the drawing is kept as it is.
 */
export function levelWithin(labels: Label[], seen: Frame, width: number): Label[] {
    const view = projection(seen, width);
    return labels.filter((label) => {
        if (label.at === undefined) return true;
        const [x, y] = view.xy(label.at);
        const wide = label.text.length * label.size * (LETTER_WIDE + (label.spacing ?? 0));
        const left = { start: x, middle: x - wide / 2, end: x - wide }[label.anchor ?? 'middle'];
        return left > GAP && left + wide < view.width - GAP && y - label.size > GAP && y < view.height - GAP;
    });
}
