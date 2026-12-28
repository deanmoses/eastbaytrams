// The arithmetic of the network map: turning the combined geometry file, maps/network/data/network.geojson, into
// what NetworkMap.svelte draws. It has no part in tracing streets, which maps/network/build.py does. Nothing here touches the page, so it
// runs the same at build time and in the browser.

import type {
    Base,
    Basis,
    End,
    Frame,
    Kind,
    Landmark,
    Line,
    Network,
    Pixel,
    Point,
    Selection,
    Street,
    Water,
} from './types.ts';

const M_PER_DEG = 111_320;
// A degree of longitude is this much shorter than one of latitude, for measuring in metres anywhere in the East Bay.
const M_SQUASH = Math.cos((37.8 * Math.PI) / 180);
// The end of a line gets a dot only if no other line comes this close, in metres.
const CLEAR = 45;
// Water with one of these in its name is left out: the reservoirs and lakes in the hills. "Lk Merritt" stays.
const INLAND = ['Reservoir', 'Chabot', 'Don Castro', 'Crk'];
// The kinds of line, in the order they are laid down: trains under trams, the Southern Pacific under the Key Route.
// Where kinds share a street they lie side by side in this order, from the left of the way the file draws the street.
export const KINDS: Kind[] = ['sp', 'key', 'tram'];
// How far apart the lines of a shared street are drawn, centre to centre, in px. A line is 4 px wide.
const APART = 6;
// A line moves between the middle of a street and its place beside the others over this many px each way.
const EASE = 12;
// Along that move, a point is added at least this often, in px, so the line curves.
const STEP = 2;
// Which way a line goes on from a junction is judged this many metres out, past any jog at the corner.
const SIGHT = 60;
// How much of its neighbors' leaning a shared stretch takes on, and how many times that is passed along a street.
const CARRY = 0.9;
const PASSES = 12;

/** The part of the world a map shows, and where each place in it falls on the drawing. */
export interface View {
    width: number;
    height: number;
    xy: (point: Point) => Pixel;
}

/** One kind of line on one stretch of street: a tram line and a train on the same street are two strands. */
export interface Strand {
    line: Line;
    kind: Kind;
    lit: boolean;
    /** How far off the middle of the street it is drawn, in px to the left of the way the file draws the street. */
    offset: number;
}

/** Strands of one kind joined end to end, so that dashes and corners carry on from street to street. */
export type Chain = { strand: Strand; reversed: boolean }[];

/** Everything drawn of one kind at one strength. */
export interface Drawn {
    kind: Kind;
    lit: boolean;
    d: string;
}

/** One route or one line of track, as a shape of its own: what a page links, or shows alone. */
export interface Way {
    /** The id of the route, such as `key-6`, or of the line of track, such as `key-berkeley`. */
    id: string;
    kind: Kind;
    d: string;
}

/** An end of the rails that gets a dot. */
export interface Dot {
    /** Where it is on the drawing. */
    at: Pixel;
    lit: boolean;
}

/** The view of a frame on a drawing `width` px wide. */
export function projection([west, south, east, north]: Frame, width: number): View {
    const squash = Math.cos((((south + north) / 2) * Math.PI) / 180);
    const scale = width / ((east - west) * squash); // px per degree of latitude
    return {
        width,
        height: Math.round((north - south) * scale),
        xy: ([lon, lat]) => [(lon - west) * squash * scale, (north - lat) * scale],
    };
}

const fixed = (value: number): string => String(Math.round(value * 10) / 10);

/**
 * Whether a value read from a file is the geometry file's contents, as far as having its layers and a list of
 * features. The shape of each feature is not looked at here: drawing.test.ts draws every one.
 */
export function isNetwork(value: unknown): value is Network {
    if (typeof value !== 'object' || value === null) return false;
    return (
        'layers' in value && typeof value.layers === 'object' && 'features' in value && Array.isArray(value.features)
    );
}

/** Whether a feature of the geometry file is a stretch of street, and not an end. */
export const isLine = (feature: Line | End): feature is Line => feature.geometry.type === 'LineString';

/** Whether two points are the same place. A point that is missing is no place. */
function same(a: Point | undefined, b: Point | undefined): boolean {
    if (!a || !b) return false;
    return a[0] === b[0] && a[1] === b[1];
}

/** Each stretch of a line: a point and the one after it. */
function* stretches<Spot>(points: Spot[]): Generator<[from: Spot, to: Spot]> {
    let from: Spot | undefined;
    for (const to of points) {
        if (from !== undefined) yield [from, to];
        from = to;
    }
}

/** SVG path data for a line through spots on the drawing. */
function pixelPath(pixels: Pixel[]): string {
    const out = [];
    let last = '';
    for (const [x, y] of pixels) {
        const text = `${fixed(x)} ${fixed(y)}`;
        // Points that land on the same tenth of a pixel add nothing.
        if (text !== last) out.push(text);
        last = text;
    }
    return `M${out.join('L')}`;
}

/** SVG path data for a line. */
function pathData(points: Point[], xy: View['xy']): string {
    return pixelPath(points.map((point) => xy(point)));
}

/** Whether any of the points is inside the frame, with a little room round it. */
function inFrame(points: Point[], [west, south, east, north]: Frame): boolean {
    const room = 0.002;
    return points.some(
        ([lon, lat]) => lon > west - room && lon < east + room && lat > south - room && lat < north + room,
    );
}

/** The part of today's streets and landmarks that a frame shows. A page cuts the files to its frame with this. */
export function baseIn(base: Base, frame: Frame): Base {
    return {
        streets: base.streets.filter((street) => inFrame(street.points, frame)),
        landmarks: base.landmarks.filter((landmark) => inFrame(landmarkPoints(landmark), frame)),
    };
}

function landmarkPoints(landmark: Landmark): Point[] {
    if (landmark.kind === 'area') return landmark.ring;
    return landmark.kind === 'line' ? landmark.points : [landmark.at];
}

/** A landmark's name on the drawing: its lines of lettering, where they are set and how. */
export interface PlaceName {
    name: string;
    lines: string[];
    at: Pixel;
    anchor: 'middle' | 'start' | 'end';
    /** How far the first line's baseline is below `at`, in px. */
    down: number;
}

// The size of a landmark's name, and the gap between its lines, in px.
export const PLACE_SIZE = 17;
export const PLACE_LEAD = 18;
// A letter of Northbrae is about this share of its size wide, before any space between letters.
export const LETTER_WIDE = 0.62;

/** A point landmark's name broken over two lines, as it is set above or below its point. */
function broken(landmark: Landmark): string[] {
    const [first = landmark.name, ...rest] = landmark.name.split(' ');
    return landmark.lines ?? (rest.length > 0 ? [first, rest.join(' ')] : [first]);
}

/**
 * Where a landmark's name may go, the best place first: that is where maps/base/build.py letters it in its checking
 * pictures. A point's name has other places to fall back on, round its dot.
 */
function placeNames(landmark: Landmark, view: View): PlaceName[] {
    const { name } = landmark;
    if (landmark.kind === 'area') {
        const pixels = landmark.ring.map((point) => view.xy(point));
        const xs = pixels.map(([x]) => x);
        const ys = pixels.map(([, y]) => y);
        const middle: Pixel = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
        const lines = landmark.lines ?? [name];
        return [
            {
                name,
                lines,
                at: landmark.label ? view.xy(landmark.label) : middle,
                anchor: 'middle',
                down: PLACE_SIZE / 3 - (PLACE_LEAD * (lines.length - 1)) / 2,
            },
        ];
    }
    if (landmark.kind === 'line') {
        const half = landmark.points[Math.floor(landmark.points.length / 2)] ?? [0, 0];
        return [{ name, lines: [name], at: view.xy(half), anchor: 'middle', down: -9 }];
    }
    const [x, y] = view.xy(landmark.at);
    const stacked = broken(landmark);
    const below: PlaceName = { name, lines: stacked, at: [x, y], anchor: 'middle', down: 22 };
    const above: PlaceName = { ...below, down: -10 - PLACE_LEAD * (stacked.length - 1) };
    const right: PlaceName = { name, lines: [name], at: [x + 9, y], anchor: 'start', down: PLACE_SIZE / 3 };
    const left: PlaceName = { ...right, at: [x - 9, y], anchor: 'end' };
    return landmark.place === 'below' ? [below, right, left, above] : [right, left, below, above];
}

/**
 * A name moved to fit between the sides of the drawing, by a guess at how wide its lettering is: one set about its
 * place slides inward, and one set to the right of its point goes to the left of it.
 */
function fitted(name: PlaceName, width: number): PlaceName {
    const edge = 14;
    const wide = Math.max(...name.lines.map((line) => line.length)) * PLACE_SIZE * LETTER_WIDE;
    const [x, y] = name.at;
    if (name.anchor === 'middle') {
        return { ...name, at: [Math.min(Math.max(x, edge + wide / 2), width - edge - wide / 2), y] };
    }
    return name.anchor === 'start' && x + wide > width - edge ? { ...name, anchor: 'end', at: [x - 18, y] } : name;
}

/** The ground a name covers on the drawing: left, top, right, bottom, by a guess at how wide its lettering is. */
type Box = [left: number, top: number, right: number, bottom: number];

function boxOf(name: PlaceName): Box {
    const wide = Math.max(...name.lines.map((line) => line.length)) * PLACE_SIZE * LETTER_WIDE;
    const [x, y] = name.at;
    const left = x - { start: 0, middle: wide / 2, end: wide }[name.anchor];
    const top = y + name.down - PLACE_SIZE * 0.8;
    return [left, top, left + wide, top + PLACE_SIZE + PLACE_LEAD * (name.lines.length - 1)];
}

/** Spots a few px apart along a line on the drawing, its corners among them. */
export function spotsAlong(pixels: Pixel[], step = 5): Pixel[] {
    const spots: Pixel[] = [];
    for (const [[fromX, fromY], [toX, toY]] of stretches(pixels)) {
        const count = Math.max(1, Math.ceil(Math.hypot(toX - fromX, toY - fromY) / step));
        for (let index = 0; index < count; index += 1) {
            spots.push([fromX + ((toX - fromX) * index) / count, fromY + ((toY - fromY) * index) / count]);
        }
    }
    const last = pixels.at(-1);
    if (last) spots.push(last);
    return spots;
}

/**
 * Spots over the ground a piece of lettering covers, set at a spot and turned by an angle in degrees: enough of
 * them that a name's box that overlaps the lettering holds one.
 */
export function spotsOfLettering(
    [x, y]: Pixel,
    angle: number,
    wide: number,
    size: number,
    anchor: 'start' | 'middle' | 'end',
): Pixel[] {
    const turn = (angle * Math.PI) / 180;
    const from = { start: 0, middle: -wide / 2, end: -wide }[anchor];
    const spots: Pixel[] = [];
    for (let along = from; along <= from + wide; along += size / 2) {
        for (const up of [0, size * 0.4, size * 0.8]) {
            spots.push([
                x + along * Math.cos(turn) + up * Math.sin(turn),
                y + along * Math.sin(turn) - up * Math.cos(turn),
            ]);
        }
    }
    return spots;
}

// A name keeps this far, in px, from a line, from other lettering and from another name.
const NAME_CLEAR = 5;

/**
 * Today's streets and landmarks as shapes: one path for each class of street, the areas, the landmarks that are
 * lines, a dot for each that is a point, and each one's name. `taken` is spots on the drawing that a name must keep
 * off, such as the lit lines and the page's own lettering: a point's name goes to another side of its dot to keep
 * clear of them and of the names before it, and a name with no clear place is left out, with its dot.
 */
export function baseDrawing(
    base: Base,
    view: View,
    taken: Pixel[] = [],
): {
    streets: { class: Street['class']; d: string }[];
    areas: string;
    spans: string;
    dots: Pixel[];
    names: PlaceName[];
} {
    // Freeways lie under the main streets.
    const classes: Street['class'][] = ['minor', 'freeway', 'major'];
    const onDrawing = ([x, y]: Pixel): boolean => x > 0 && x < view.width && y > 20 && y < view.height - 20;
    const boxes: Box[] = [];
    const clear = (name: PlaceName): boolean => {
        const [left, top, right, bottom] = boxOf(name).map(
            (value, index) => value + (index < 2 ? -NAME_CLEAR : NAME_CLEAR),
        );
        if (left === undefined || top === undefined || right === undefined || bottom === undefined) return false;
        if (left < 0 || right > view.width || top < 20 || bottom > view.height - 20) return false;
        if (taken.some(([x, y]) => x > left && x < right && y > top && y < bottom)) return false;
        return boxes.every((box) => box[0] >= right || box[2] <= left || box[1] >= bottom || box[3] <= top);
    };
    const names: PlaceName[] = [];
    const spots: Pixel[] = [];
    for (const landmark of base.landmarks) {
        // A name whose place is off the drawing, as a park's that the frame shows a corner of, is left out.
        const name = placeNames(landmark, view)
            .filter((place) => onDrawing(place.at))
            .map((place) => fitted(place, view.width))
            .find((place) => clear(place));
        if (name === undefined) continue;
        names.push(name);
        boxes.push(boxOf(name));
        if (landmark.kind === 'point') spots.push(view.xy(landmark.at));
    }
    return {
        streets: classes.map((name) => ({
            class: name,
            d: base.streets
                .filter((street) => street.class === name)
                .map((street) => pathData(street.points, view.xy))
                .join(''),
        })),
        areas: base.landmarks
            .flatMap((landmark) => (landmark.kind === 'area' ? [`${pathData(landmark.ring, view.xy)}Z`] : []))
            .join(''),
        spans: base.landmarks
            .flatMap((landmark) => (landmark.kind === 'line' ? [pathData(landmark.points, view.xy)] : []))
            .join(''),
        dots: spots,
        names,
    };
}

/** A corner of the drawing. */
export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

// The corners, the most wanted first where two are as clear as each other: the bay is on the left.
const CORNERS: Corner[] = ['top-left', 'bottom-left', 'top-right', 'bottom-right'];

/**
 * The corner of a frame for a card laid over the map about a route or line of track. `box` is the card's width and
 * height as parts of the frame's. A corner is as clear as the line's nearest point is far from the card's box in
 * it. `keep` chooses more lines for the card to keep off where it can, such as a page's own route: the card's own
 * line comes first, and the card covers the others before it covers that.
 */
export function clearCorner(
    network: Network,
    id: string,
    frame: Frame,
    [wide, tall]: [number, number],
    keep?: Selection,
): Corner {
    const view = projection(frame, 1000);
    const fresh = (): Map<Corner, number> => new Map(CORNERS.map((corner) => [corner, Infinity]));
    const own = fresh();
    const all = fresh();
    /** How far a spot is from the box in a corner. Inside the box it is below zero, by how deep the spot is in. */
    const away = ([x, y]: Pixel, corner: Corner): number => {
        const across = corner.endsWith('left') ? x - wide * view.width : (1 - wide) * view.width - x;
        const down = corner.startsWith('top') ? y - tall * view.height : (1 - tall) * view.height - y;
        return across < 0 && down < 0 ? Math.max(across, down) : Math.hypot(Math.max(across, 0), Math.max(down, 0));
    };
    for (const line of network.features) {
        if (!isLine(line)) continue;
        const { routes = [], track_lines: trackLines = [] } = line.properties;
        const isOwn = [...routes, ...trackLines].some((use) => use.id === id);
        const isKept = keep !== undefined && line.properties.kinds.some((kind) => chosen(line, kind, keep));
        if (!isOwn && !isKept) continue;
        // A spot every 10 px along the way, so that a long straight street is not only its two ends.
        const pixels = line.geometry.coordinates.map((point) => view.xy(point));
        for (const spot of spotsAlong(pixels, 10)) {
            if (spot[0] < 0 || spot[0] > view.width || spot[1] < 0 || spot[1] > view.height) continue;
            for (const corner of CORNERS) {
                const far = away(spot, corner);
                if (isOwn) own.set(corner, Math.min(own.get(corner) ?? 0, far));
                all.set(corner, Math.min(all.get(corner) ?? 0, far));
            }
        }
    }
    // A corner has to be clearly better to be taken over one more wanted.
    const best = (clear: Map<Corner, number>, among: Corner[]): Corner =>
        among.reduce((most, corner) => ((clear.get(corner) ?? 0) > (clear.get(most) ?? 0) + 20 ? corner : most));
    // The corners off the card's own line, by a line's casing and a little more. Of those, the one clearest of the
    // others too.
    const free = CORNERS.filter((corner) => (own.get(corner) ?? 0) >= 12);
    return free.length > 0 ? best(all, free) : best(own, CORNERS);
}

/** The kinds of line a selection chooses anywhere in the network, and every kind with no selection. */
export function kindsIn(network: Network, selection?: Selection): Kind[] {
    return KINDS.filter((kind) =>
        network.features.some(
            (line) => isLine(line) && line.properties.kinds.includes(kind) && chosen(line, kind, selection),
        ),
    );
}

// The bases of evidence, best first.
const BASES: Basis[] = ['read', 'inferred', 'guessed'];

/** The best basis any evidence gives a kind of line on a stretch of street. */
export function bestBasis(line: Line, kind: Kind): Basis | undefined {
    const given = new Set(line.properties.evidence.filter((claim) => claim.kind === kind).map((claim) => claim.basis));
    return BASES.find((basis) => given.has(basis));
}

/** Whether a kind of line on a stretch of street is among those chosen. */
function chosen(
    line: Line,
    kind: Kind,
    { kinds, layers, track, routes, ids, towns, date, basis }: Selection = {},
): boolean {
    if (kinds && !kinds.includes(kind)) return false;
    if (towns && (line.properties.town === undefined || !towns.includes(line.properties.town))) return false;
    if (basis) {
        const best = bestBasis(line, kind);
        if (!best || !basis.includes(best)) return false;
    }
    // The track layer's lines of this kind on the stretch.
    const onTrack = (line.properties.track_lines ?? []).filter((trackLine) => trackLine.kind === kind);
    // The routes layer holds the Key System's tram routes, so a route says nothing of a train on the same street.
    const used = kind === 'tram' ? (line.properties.routes ?? []) : [];
    const claimed = { track: onTrack.length > 0, routes: used.length > 0 };
    if (layers?.every((layer) => !claimed[layer]) === true) return false;
    if (track && onTrack.every((trackLine) => !track.includes(trackLine.id))) return false;
    if (routes !== undefined && used.every((use) => routes !== 'all' && !routes.includes(use.id))) return false;
    if (ids && [...onTrack, ...used].every((use) => !ids.includes(use.id))) return false;
    if (date === undefined) return true;
    return (
        line.properties.evidence.some((claim) => claim.kind === kind && claim.shows?.startsWith(date) === true) ||
        used.some((use) => use.date.startsWith(date))
    );
}

/** The first and last points of a line. Every line of the file has at least two. */
function tips(line: Line): [first: Point, last: Point] {
    const points = line.geometry.coordinates;
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) throw new Error(`A line on ${line.properties.street} has no points.`);
    return [first, last];
}

/** The way a line heads from its first point, as a step of length one in metres east and north, SIGHT metres out. */
function heading(points: Point[]): [east: number, north: number] {
    const [from] = points;
    if (!from) return [0, 0];
    let east = 0;
    let north = 0;
    for (const to of points.slice(1)) {
        east = (to[0] - from[0]) * M_SQUASH * M_PER_DEG;
        north = (to[1] - from[1]) * M_PER_DEG;
        if (Math.hypot(east, north) >= SIGHT) break;
    }
    const length = Math.hypot(east, north) || 1;
    return [east / length, north / length];
}

/**
 * How far to the left of a stretch of street, seen the way the file draws it, a kind of line goes on from the
 * stretch's two ends, as an angle: positive to the left, negative to the right, nothing where it goes straight on
 * or ends.
 */
function leaning(line: Line, others: Line[]): number {
    const points = line.geometry.coordinates;
    let lean = 0;
    // At the far end the street is left the way it is drawn, and at the near end against it.
    for (const [tip, out, sign] of [
        [points.at(-1), heading(points.toReversed()), 1],
        [points[0], heading(points), -1],
    ] as const) {
        for (const other of others) {
            if (other === line) continue;
            const [first, last] = tips(other);
            const coordinates = other.geometry.coordinates;
            let on: [east: number, north: number] | undefined;
            if (same(first, tip)) on = heading(coordinates);
            else if (same(last, tip)) on = heading(coordinates.toReversed());
            if (!on) continue;
            // `out` points back along the stretch, so the way out of it is its opposite.
            // The turn is measured as an angle, so that a line doubling back counts as a sharp turn to one side
            // and not as going straight on.
            const away = [-out[0], -out[1]] as const;
            lean += sign * Math.atan2(away[0] * on[1] - away[1] * on[0], away[0] * on[0] + away[1] * on[1]);
        }
    }
    return lean;
}

/**
 * For each shared stretch, its kinds in the order they lie across the street, leftmost first as the file draws it.
 *
 * A kind goes on the side it leaves the stretch by, so that no line crosses another to leave. Where shared stretches
 * follow one another along a street, a line leaves the first of them straight on, which says nothing: so each
 * stretch also takes on, a little weakened, the leaning of its neighbors, and a line keeps its side all the way
 * to where it does turn off.
 */
function orders(shared: Map<Line, Kind[]>, drawn: (kind: Kind) => Line[]): Map<Line, Kind[]> {
    const name = (line: Line, kind: Kind): string => `${kind} ${tips(line).flat().join(',')} ${line.properties.street}`;
    const own = new Map<string, number>();
    // The shared stretches a line of one kind goes straight on to, and whether each is drawn the same way round.
    const next = new Map<string, { to: string; turned: number }[]>();
    for (const [line, kinds] of shared) {
        const [first, last] = tips(line);
        for (const kind of kinds) {
            own.set(name(line, kind), leaning(line, drawn(kind)));
            const others: { to: string; turned: number }[] = [];
            for (const [other, otherKinds] of shared) {
                if (other === line || !otherKinds.includes(kind)) continue;
                const [otherFirst, otherLast] = tips(other);
                // Head to tail is the same way round. Head to head, or tail to tail, is not.
                if (same(last, otherFirst) || same(first, otherLast)) others.push({ to: name(other, kind), turned: 1 });
                else if (same(last, otherLast) || same(first, otherFirst))
                    others.push({ to: name(other, kind), turned: -1 });
            }
            next.set(name(line, kind), others);
        }
    }
    let lean = new Map(own);
    for (let pass = 0; pass < PASSES; pass++) {
        const before = lean;
        lean = new Map(
            own
                .entries()
                .map(([which, start]) => [
                    which,
                    start +
                        CARRY *
                            (next.get(which) ?? []).reduce(
                                (sum, { to, turned }) => sum + turned * (before.get(to) ?? 0),
                                0,
                            ),
                ]),
        );
    }
    return new Map(
        shared.entries().map(([line, kinds]) => [
            line,
            // Kinds that lean alike keep the order of KINDS.
            kinds.toSorted((a, b) => (lean.get(name(line, b)) ?? 0) - (lean.get(name(line, a)) ?? 0)),
        ]),
    );
}

/**
 * The strands to draw: each kind of line on each stretch of street that `show` chooses. A strand is lit if `lit`
 * chooses it too. Where several kinds are drawn on one stretch, each gets a place beside the others.
 */
export function strands(network: Network, show?: Selection, lit?: Selection): Strand[] {
    const out: Strand[] = [];
    const lines = network.features.filter((feature) => isLine(feature));
    const shown = new Map(
        lines.map((line) => [
            line,
            KINDS.filter((kind) => line.properties.kinds.includes(kind) && chosen(line, kind, show)),
        ]),
    );
    const across = orders(new Map(shown.entries().filter(([, kinds]) => kinds.length > 1)), (kind) =>
        lines.filter((line) => shown.get(line)?.includes(kind) === true),
    );
    for (const line of lines) {
        const kinds = across.get(line) ?? shown.get(line) ?? [];
        for (const [place, kind] of kinds.entries()) {
            const offset = ((kinds.length - 1) / 2 - place) * APART;
            out.push({ line, kind, lit: chosen(line, kind, lit), offset });
        }
    }
    return out;
}

const key = (kind: Kind, [lon, lat]: Point): string => `${kind} ${lon},${lat}`;

/**
 * The strands joined into chains. Two strands join where they are of one kind and one strength and meet end to end
 * with no third such strand at the spot: a junction of three or more ends every chain that reaches it.
 */
export function chains(all: Strand[]): Chain[] {
    const meeting = new Map<string, Strand[]>();
    const spot = (strand: Strand, point: Point): string => `${strand.lit ? 'lit' : 'unlit'} ${key(strand.kind, point)}`;
    for (const strand of all) {
        for (const tip of tips(strand.line)) {
            const here = meeting.get(spot(strand, tip)) ?? [];
            here.push(strand);
            meeting.set(spot(strand, tip), here);
        }
    }
    const used = new Set<Strand>();
    /** The strand that carries a chain on from a point, and whether it runs backwards from there. */
    const next = (from: Strand, point: Point): Chain[number] | undefined => {
        const here = meeting.get(spot(from, point)) ?? [];
        const other = here.find((strand) => strand !== from);
        if (here.length !== 2 || !other || used.has(other)) return undefined;
        return { strand: other, reversed: same(tips(other.line)[1], point) };
    };
    const out: Chain[] = [];
    for (const start of all) {
        if (used.has(start)) continue;
        used.add(start);
        const chain: Chain = [{ strand: start, reversed: false }];
        for (;;) {
            const tail = chain.at(-1);
            if (!tail) break;
            const [first, last] = tips(tail.strand.line);
            const more = next(tail.strand, tail.reversed ? first : last);
            if (!more) break;
            used.add(more.strand);
            chain.push(more);
        }
        for (;;) {
            const head = chain[0];
            if (!head) break;
            const [first, last] = tips(head.strand.line);
            const more = next(head.strand, head.reversed ? last : first);
            if (!more) break;
            used.add(more.strand);
            // Going backwards from the head, a strand that ends at the spot runs the way the chain does.
            chain.unshift({ strand: more.strand, reversed: !more.reversed });
        }
        out.push(chain);
    }
    return out;
}

/** A chain as spots on the drawing, with how far off the street each stretch between two spots is drawn. */
function laid(chain: Chain, view: View) {
    const points: Point[] = [];
    const pixels: Pixel[] = [];
    const offsets: number[] = [];
    for (const { strand, reversed } of chain) {
        const coordinates = reversed ? strand.line.geometry.coordinates.toReversed() : strand.line.geometry.coordinates;
        for (const [index, point] of coordinates.entries()) {
            // A strand starts where the one before it ended.
            if (index === 0 && points.length > 0) continue;
            if (points.length > 0) offsets.push(reversed ? -strand.offset : strand.offset);
            points.push(point);
            pixels.push(view.xy(point));
        }
    }
    return { points, pixels, offsets };
}

/**
 * A line moved off the middle of its street. `offsets` gives how far each stretch is moved, to the left of the way
 * the line runs. Where the distance changes, the line eases from one to the other over EASE px each way. At its two
 * ends the line keeps the distance it has there.
 *
 * Returns the moved line, and where each of the first line's own spots ended up.
 */
function moved(pixels: Pixel[], offsets: number[]) {
    const before = offsets[0] ?? 0;
    const after = offsets.at(-1) ?? 0;
    // How far along the line each spot is.
    const along: number[] = [0];
    let total = 0;
    for (const [[ax, ay], [bx, by]] of stretches(pixels)) {
        total += Math.hypot(bx - ax, by - ay);
        along.push(total);
    }
    // The places where the distance off the street changes.
    const changes: number[] = [];
    let earlier = before;
    for (const [index, offset] of offsets.entries()) {
        if (offset !== earlier) changes.push(along[index] ?? 0);
        earlier = offset;
    }
    if (after !== earlier) changes.push(total);

    /** The distance off the street at a place along the line, were it to change at a stroke. */
    const sudden = (place: number): number => {
        if (place < 0) return before;
        if (place >= total) return after;
        const index = along.findLastIndex((start) => start <= place);
        return offsets[index] ?? after;
    };
    /** The same, eased: the average of the sudden distance over EASE px each way. */
    const eased = (place: number): number => {
        if (changes.every((change) => Math.abs(change - place) >= EASE)) return sudden(place);
        const cuts = [place - EASE, ...changes.filter((change) => Math.abs(change - place) < EASE), place + EASE];
        let sum = 0;
        for (const [from, to] of stretches(cuts)) sum += sudden((from + to) / 2) * (to - from);
        return sum / (2 * EASE);
    };

    // The line with points added where it eases, each with the way the line runs there.
    const fine: { at: Pixel; place: number; own: boolean; run: Pixel }[] = [];
    for (const [index, [from, to]] of [...stretches(pixels)].entries()) {
        const start = along[index] ?? 0;
        const length = (along[index + 1] ?? start) - start;
        const run: Pixel = length ? [(to[0] - from[0]) / length, (to[1] - from[1]) / length] : [0, 0];
        if (index === 0) fine.push({ at: from, place: 0, own: true, run });
        const added = new Set<number>();
        for (const change of changes) {
            const first = Math.max(start, change - EASE);
            const last = Math.min(start + length, change + EASE);
            for (let place = first; place <= last; place += STEP) {
                if (place > start && place < start + length) added.add(place);
            }
        }
        for (const place of [...added].toSorted((a, b) => a - b)) {
            const share = (place - start) / length;
            const at: Pixel = [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share];
            fine.push({ at, place, own: false, run });
        }
        fine.push({ at: to, place: start + length, own: true, run });
    }

    const line: Pixel[] = [];
    const own: Pixel[] = [];
    let arriving: Pixel | undefined;
    for (const [index, { at, place, own: isOwn, run }] of fine.entries()) {
        // At a corner, the way the line runs is taken as halfway between the stretch arriving and the one leaving.
        const leaving = fine[index + 1]?.run ?? run;
        const from = arriving ?? leaving;
        const length = Math.hypot(from[0] + leaving[0], from[1] + leaving[1]) || 1;
        const way: Pixel = [(from[0] + leaving[0]) / length, (from[1] + leaving[1]) / length];
        const offset = eased(place);
        // Left of the way the line runs, on a drawing whose y grows downwards.
        const spot: Pixel = [at[0] + way[1] * offset, at[1] - way[0] * offset];
        line.push(spot);
        if (isOwn) own.push(spot);
        arriving = fine[index + 1]?.run;
    }
    return { line, own };
}

/**
 * A line with its two ends moved by `start` and `end`, to meet lines that are drawn off the middle of their street.
 * The move fades out over twice EASE px along the line, so the line bends to its new end and does not kink.
 */
function pulled(pixels: Pixel[], start: Pixel, end: Pixel): Pixel[] {
    const reach = 2 * EASE;
    let total = 0;
    for (const [[ax, ay], [bx, by]] of stretches(pixels)) total += Math.hypot(bx - ax, by - ay);
    /** How much of an end's move a spot takes, by how far along the line it is from that end. */
    const share = (distance: number): number => {
        const u = Math.min(1, distance / reach);
        return (1 - u) ** 2 * (1 + 2 * u);
    };
    const at = ([x, y]: Pixel, place: number): Pixel => {
        const near = share(place);
        const far = share(total - place);
        return [x + start[0] * near + end[0] * far, y + start[1] * near + end[1] * far];
    };
    const [first] = pixels;
    if (!first) return [];
    const out: Pixel[] = [at(first, 0)];
    let place = 0;
    for (const [from, to] of stretches(pixels)) {
        const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
        // Points are added where the line bends: within reach of either end.
        for (let step = STEP; step < length; step += STEP) {
            const here = place + step;
            if (here > reach && total - here > reach) continue;
            const part = step / length;
            out.push(at([from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part], here));
        }
        place += length;
        out.push(at(to, place));
    }
    return out;
}

/**
 * What to draw of the network: path data for each kind at each strength, and the dots at the ends of the rails.
 *
 * Where a stretch of street carries more than one kind, each is drawn beside the others. Each eases back to the
 * middle of the street where it carries on alone, and a line that meets a shared stretch bends to meet its own
 * kind's line there, not the middle of the street.
 */
export function drawing(
    network: Network,
    view: View,
    show?: Selection,
    lit?: Selection,
): { lines: Drawn[]; ways: Way[]; dots: Dot[]; lit: Pixel[][] } {
    const all = strands(network, show, lit);
    const bright: Pixel[][] = [];
    const parts = new Map<string, { kind: Kind; pieces: Pixel[][] }>();

    // Chains with a stretch off the middle of its street come first, so that the others can end on them.
    const made = chains(all)
        .map((chain) => ({ chain, ...laid(chain, view) }))
        .toSorted((a, b) => Number(b.offsets.some(Boolean)) - Number(a.offsets.some(Boolean)));
    const beside = new Map<string, Pixel>();
    const lines = new Map<string, Drawn>();
    for (const { chain, points, pixels, offsets } of made) {
        const kind = chain[0]?.strand.kind;
        const first = points[0];
        const last = points.at(-1);
        if (kind === undefined || !first || !last) continue;
        /** How far a line of this kind that is already drawn lies from a spot, at a point where they meet. */
        const off = (point: Point, spot: Pixel | undefined): Pixel => {
            const there = beside.get(key(kind, point));
            return there && spot ? [there[0] - spot[0], there[1] - spot[1]] : [0, 0];
        };
        const { line: aside, own } = offsets.some(Boolean) ? moved(pixels, offsets) : { line: pixels, own: pixels };
        // The ends bend to meet lines of the kind already drawn there.
        const start = off(first, aside[0]);
        const end = off(last, aside.at(-1));
        const line = start.some(Boolean) || end.some(Boolean) ? pulled(aside, start, end) : aside;
        if (aside !== pixels) {
            for (const [index, point] of points.entries()) {
                const spot = own[index];
                if (spot && !beside.has(key(kind, point))) beside.set(key(kind, point), spot);
            }
        }
        // Each route and line of track on the chain takes the part of it that it ran on, where the chain is drawn.
        let reached = 0;
        for (const { strand } of chain) {
            const from = reached;
            reached += strand.line.geometry.coordinates.length - 1;
            const { routes = [], track_lines: trackLines = [] } = strand.line.properties;
            const ids = [
                ...(kind === 'tram' ? routes.map((use) => use.id) : []),
                ...trackLines.filter((trackLine) => trackLine.kind === kind).map((trackLine) => trackLine.id),
            ];
            for (const id of new Set(ids)) {
                const part = parts.get(id) ?? { kind, pieces: [] };
                part.pieces.push(own.slice(from, reached + 1));
                parts.set(id, part);
            }
        }
        const isLit = chain.every(({ strand }) => strand.lit);
        if (isLit) bright.push(line);
        const name = `${kind} ${isLit ? 'lit' : 'unlit'}`;
        const drawn = lines.get(name) ?? { kind, lit: isLit, d: '' };
        drawn.d += pixelPath(line);
        lines.set(name, drawn);
    }

    return {
        lit: bright,
        lines: KINDS.flatMap((kind) => [...lines.values()].filter((drawn) => drawn.kind === kind)),
        ways: [...parts].map(([id, { kind, pieces }]) => ({
            id,
            kind,
            d: joined(pieces)
                .map((piece) => pixelPath(piece))
                .join(''),
        })),
        dots: dots(network, all, show === undefined).map(({ at, kind, lit: isLit }) => ({
            // A dot sits on the line it ends, wherever that is drawn.
            at: beside.get(key(kind, at)) ?? view.xy(at),
            lit: isLit,
        })),
    };
}

/** How far a point is from a line, in metres. */
function offLine(point: Point, points: Point[]): number {
    const px = point[0] * M_SQUASH;
    const py = point[1];
    let best = Infinity;
    for (const [from, to] of stretches(points)) {
        const ax = from[0] * M_SQUASH;
        const ay = from[1];
        const dx = to[0] * M_SQUASH - ax;
        const dy = to[1] - ay;
        const along = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1e-18)));
        best = Math.min(best, Math.hypot(px - ax - along * dx, py - ay - along * dy));
    }
    return best * M_PER_DEG;
}

/**
 * Pieces of a line joined end to end wherever one starts or stops where another does, longest first. A route comes
 * out as one unbroken line with its branches, so it can be drawn in from one end.
 */
function joined(pieces: Pixel[][]): Pixel[][] {
    const meets = (a: Pixel | undefined, b: Pixel | undefined): boolean =>
        a !== undefined && b !== undefined && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5;
    const out: Pixel[][] = [];
    const left = [...pieces];
    for (let first = left.shift(); first; first = left.shift()) {
        let run: Pixel[] = first;
        for (;;) {
            const start = run[0];
            const end = run.at(-1);
            const index = left.findIndex(
                (piece) =>
                    meets(piece[0], start) ||
                    meets(piece.at(-1), start) ||
                    meets(piece[0], end) ||
                    meets(piece.at(-1), end),
            );
            const piece = left[index];
            if (piece === undefined) break;
            left.splice(index, 1);
            // Put before the run or after it, and turned round where it meets the run by the wrong end.
            if (meets(piece.at(-1), start)) run = [...piece, ...run.slice(1)];
            else if (meets(piece[0], start)) run = [...piece.toReversed(), ...run.slice(1)];
            else if (meets(piece[0], end)) run = [...run, ...piece.slice(1)];
            else run = [...run, ...piece.toReversed().slice(1)];
        }
        out.push(run);
    }
    const length = (run: Pixel[]): number => run.length;
    return out.toSorted((a, b) => length(b) - length(a));
}

/**
 * The ends of the rails that get a dot.
 *
 * With the whole network drawn, they are the points the file marks `last`: nothing goes on from them. With only
 * some of it drawn, `last` no longer answers, because a line may end where one that is not drawn went on. Then a
 * dot goes at each point of the file where just one drawn stretch of street ends and no other comes within CLEAR
 * metres. A point the file marks `goes_on` never gets one.
 */
function dots(network: Network, all: Strand[], whole: boolean): { at: Point; kind: Kind; lit: boolean }[] {
    const drawn = new Map<Line, Strand[]>();
    for (const strand of all) drawn.set(strand.line, [...(drawn.get(strand.line) ?? []), strand]);
    const out: { at: Point; kind: Kind; lit: boolean }[] = [];
    for (const end of network.features) {
        if (isLine(end)) continue;
        // Where the line went on beyond the drawing, the rails did not end.
        if (end.properties.goes_on === true) continue;
        const at = end.geometry.coordinates;
        const ending = [...drawn.keys()].filter((line) => tips(line).some((tip) => same(tip, at)));
        if (whole) {
            if (end.properties.last !== true) continue;
        } else {
            const [only] = ending;
            if (!only || ending.length !== 1) continue;
            const passing = drawn
                .keys()
                .some((line) => line !== only && offLine(at, line.geometry.coordinates) <= CLEAR);
            if (passing) continue;
        }
        const here = ending.flatMap((line) => drawn.get(line) ?? []);
        const [one] = here;
        if (!one) continue;
        out.push({ at, kind: one.kind, lit: here.some((strand) => strand.lit) });
    }
    return out;
}

/** The water inside the frame, as one piece of SVG path data. */
export function waterPath(water: Water[], view: View): string {
    let d = '';
    for (const body of water) {
        if (INLAND.some((word) => body.name.includes(word))) continue;
        const box = body.rings.flat().map((point) => view.xy(point));
        const xs = box.map(([x]) => x);
        if (Math.max(...xs) < 0 || Math.min(...xs) > view.width) continue;
        const ys = box.map(([, y]) => y);
        if (Math.max(...ys) < 0 || Math.min(...ys) > view.height) continue;
        for (const ring of body.rings) d += `${pathData(ring, view.xy)}Z`;
    }
    return d;
}

/**
 * The slope of a street where it passes nearest a point, in degrees clockwise, kept between -90 and 90 so that
 * text set along it reads upright. The street is found among the lines of the network, by today's name.
 */
export function slopeBeside(street: string, point: Point, network: Network, view: View): number {
    let nearest = Infinity;
    let angle = 0;
    for (const feature of network.features) {
        if (!isLine(feature) || feature.properties.street !== street) continue;
        for (const [from, to] of stretches(feature.geometry.coordinates)) {
            const d = offLine(point, [from, to]);
            if (d < nearest) {
                const [ax, ay] = view.xy(from);
                const [bx, by] = view.xy(to);
                nearest = d;
                angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
            }
        }
    }
    if (angle > 90) angle -= 180;
    if (angle <= -90) angle += 180;
    return angle;
}
