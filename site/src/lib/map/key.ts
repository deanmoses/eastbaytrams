// What the key under a map says: which lines are in view, and what each is called.
import { KINDS, isStretch, chosen, crosses } from './drawing.ts';
import type { Frame, Kind, Network, Selection } from './types.ts';

const NAMES: Record<Kind, string> = {
    tram: 'Trams',
    key: 'Key Route trains',
    sp: 'Southern Pacific trains',
};
// Trams first, as a reader thinks of them.
const ORDER: Kind[] = ['tram', 'key', 'sp'];

/** One entry of the key: a name, and a sample of each kind of line it names, or of the map's dots. */
export interface Entry {
    name: string;
    kinds: Kind[];
    faint: boolean;
    /** The entry is of the places the map dots, and its sample a dot. */
    dot?: true;
}

/** The kinds of line that show inside a frame: those at full strength, and those drawn faint. */
export function kindsInView(network: Network, frame: Frame, lit?: Selection): { bright: Kind[]; faint: Kind[] } {
    const seen = network.features
        .filter((feature) => isStretch(feature))
        .filter((stretch) => crosses(stretch.geometry.coordinates, frame));
    const among = (isLit: boolean): Kind[] =>
        KINDS.filter((kind) =>
            seen.some((stretch) => stretch.properties.kinds.includes(kind) && chosen(stretch, kind, lit) === isLit),
        );
    return { bright: among(true), faint: among(false) };
}

/**
 * The entries of a key. The faint lines of the sort the page is about, trams or trains, come first and are the
 * “other” ones: under a tram's map “Other trams”, then “Trains”. On a page about a place, `outside` names it, and
 * they are the “Trams outside Berkeley”. `dotted` says what the map's dots are, on a map that has them: the last entry.
 */
export function entries(
    { bright, faint }: { bright: Kind[]; faint: Kind[] },
    {
        subject,
        outside,
        dotted,
    }: { subject?: string | undefined; outside?: string | undefined; dotted?: string | undefined } = {},
): Entry[] {
    const shown = ORDER.filter((kind) => bright.includes(kind));
    const own = shown.map((kind) => ({
        name: shown.length === 1 && subject !== undefined ? subject : NAMES[kind],
        kinds: [kind],
        faint: false,
    }));
    /** The entry of the faint trams, or of the faint trains of both railways. */
    const rest = (plain: string, other: string, sort: Kind[], isOwn: boolean): Entry => {
        const name = isOwn ? other : plain;
        return {
            name: outside === undefined ? name : `${plain} outside ${outside}`,
            kinds: faint.filter((kind) => sort.includes(kind)),
            faint: true,
        };
    };
    const hasTrams = shown.includes('tram');
    const hasTrains = shown.some((kind) => kind !== 'tram');
    const trams = rest('Trams', 'Other trams', ['tram'], hasTrams);
    const trains = rest('Trains', 'Other trains', ['sp', 'key'], hasTrains);
    const others = hasTrains && !hasTrams ? [trains, trams] : [trams, trains];
    const dots: Entry[] = dotted === undefined ? [] : [{ name: dotted, kinds: [], faint: false, dot: true }];
    return [...own, ...others.filter(({ kinds }) => kinds.length > 0), ...dots];
}
