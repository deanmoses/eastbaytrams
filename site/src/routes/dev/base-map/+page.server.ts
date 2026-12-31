// Today's streets and landmarks, read at build time from maps/base/data/, which builds and commits them, and drawn
// here as path data, so that the page holds two drawings and not the 5,000 lines of the streets file.
import spec from '#base/base.json';
import landmarks from '#base/data/landmarks.json';
import streets from '#base/data/streets.json';
import water from '#maps/data/water.json';
import { projection, waterPath, type View } from '#lib/map/drawing.ts';
import type { Frame, Pixel, Point, Street } from '#lib/map/types.ts';
import type { PageServerLoad } from './$types';

const WIDTH = 1400;
// A main street is named only where its longest line is longer than this, in metres.
const NAMED_FROM = 400;
// The sizes of a street's name and a landmark's, and the space between two lines of a landmark's name, in px.
const STREET_SIZE = 10;
const MARK_SIZE = 13;
const LEAD = 14;
// Half the height of a capital, so that the middle of an area's name is on its point, and not the name's foot.
const HALF_CAPITAL = 4.5;

const METRES_PER_DEGREE = 111_195;

/** A line of lettering on a drawing. */
interface Letters {
    at: Pixel;
    text: string;
    size: number;
    anchor: 'start' | 'middle';
}

/** How long a line is, in metres. */
function length(points: Point[]): number {
    let sum = 0;
    for (const [index, [lon, lat]] of points.entries()) {
        const before = points[index - 1];
        if (!before) continue;
        const squash = Math.cos((lat * Math.PI) / 180);
        sum += Math.hypot((lon - before[0]) * squash, lat - before[1]) * METRES_PER_DEGREE;
    }
    return sum;
}

/** The point at the middle of a line's list of points. */
const middle = (points: Point[]): Point | undefined => points[Math.floor(points.length / 2)];

/** The middle of the box round a ring. */
function centre(ring: Point[]): Point {
    const lons = ring.map(([lon]) => lon);
    const lats = ring.map(([, lat]) => lat);
    return [(Math.min(...lons) + Math.max(...lons)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2];
}

/** Whether any of some points lies in a frame. */
const touches = (points: Point[], [west, south, east, north]: Frame): boolean =>
    points.some(([lon, lat]) => lon >= west && lon <= east && lat >= south && lat <= north);

/** Points as SVG path data, to the nearest px. */
const path = (points: Point[], view: View): string =>
    `M${points
        .map((point) =>
            view
                .xy(point)
                .map((value) => Math.round(value))
                .join(' '),
        )
        .join('L')}`;

/** A place's name on a drawing, one entry for each line of it, the first line `down` px below the place. */
function named(at: Point, lines: string[], down: number, anchor: Letters['anchor'], view: View): Letters[] {
    const [x, y] = view.xy(at);
    return lines.map((text, index) => ({ at: [x, y + down + LEAD * index], text, size: MARK_SIZE, anchor }));
}

/** Each main street's name once, at the middle of its longest line: what the classing of the streets is checked by. */
function streetNames(shown: Street[], view: View): Letters[] {
    const longest = new Map<string, { points: Point[]; metres: number }>();
    for (const street of shown) {
        if (street.class === 'minor') continue;
        const metres = length(street.points);
        if (metres > (longest.get(street.name)?.metres ?? NAMED_FROM)) {
            longest.set(street.name, { points: street.points, metres });
        }
    }
    return [...longest]
        .toSorted(([a], [b]) => a.localeCompare(b))
        .flatMap(([text, { points }]) => {
            const at = middle(points);
            return at ? [{ at: view.xy(at), text, size: STREET_SIZE, anchor: 'middle' as const }] : [];
        });
}

/** One drawing: the streets by class and the landmarks over the water, with the main streets named if asked. */
function drawing(title: string, frame: Frame, names: boolean) {
    const view = projection(frame, WIDTH);
    const shown = streets.filter((street) => touches(street.points, frame));
    const of = (kind: Street['class']): string =>
        shown
            .filter((street) => street.class === kind)
            .map((street) => path(street.points, view))
            .join('');

    let areas = '';
    let built = '';
    const spans: string[] = [];
    const dots: Pixel[] = [];
    const letters: Letters[] = names ? streetNames(shown, view) : [];
    for (const place of landmarks) {
        switch (place.kind) {
            case 'area': {
                if (!touches(place.ring, frame)) break;
                if (place.as === 'built') built += `${path(place.ring, view)}Z`;
                else areas += `${path(place.ring, view)}Z`;
                const lines = place.lines ?? [place.name];
                const down = HALF_CAPITAL - (LEAD / 2) * (lines.length - 1);
                letters.push(...named(place.label ?? centre(place.ring), lines, down, 'middle', view));
                break;
            }
            case 'green': {
                if (touches(place.ring, frame)) {
                    areas += [place.ring, ...(place.holes ?? [])].map((ring) => `${path(ring, view)}Z`).join('');
                }
                break;
            }
            case 'line': {
                const at = middle(place.points);
                if (!at || !touches(place.points, frame)) break;
                spans.push(path(place.points, view));
                letters.push(...named(at, [place.name], -8, 'middle', view));
                break;
            }
            case 'water': {
                if (!touches([place.at], frame)) break;
                letters.push(...named(place.at, place.lines ?? [place.name], HALF_CAPITAL, 'middle', view));
                break;
            }
            case 'point': {
                if (!touches([place.at], frame)) break;
                dots.push(view.xy(place.at));
                if (place.place === 'below') {
                    // Under the point, on two lines, broken at the first space unless the data says where.
                    const [first, ...rest] = place.name.split(' ');
                    const lines = place.lines ?? [first ?? place.name, rest.join(' ')].filter((line) => line !== '');
                    letters.push(...named(place.at, lines, 18, 'middle', view));
                } else {
                    const [x, y] = view.xy(place.at);
                    letters.push({ at: [x + 7, y - 7], text: place.name, size: MARK_SIZE, anchor: 'start' });
                }
                break;
            }
        }
    }

    return {
        title,
        width: view.width,
        height: view.height,
        water: waterPath(water, view),
        areas,
        built,
        minor: of('minor'),
        freeway: of('freeway'),
        major: of('major'),
        spans,
        dots,
        letters,
        lines: shown.length,
    };
}

export const load: PageServerLoad = () => ({
    drawings: [
        drawing('The whole frame', spec.frame, false),
        drawing('Berkeley, Emeryville and Oakland', spec.close, true),
    ],
    counts: (['freeway', 'major', 'minor'] as const).map((kind) => ({
        kind,
        lines: streets.filter((street) => street.class === kind).length,
    })),
    landmarks: landmarks.filter((place) => place.kind !== 'green').length,
    green: landmarks.filter((place) => place.kind === 'green').length,
});
