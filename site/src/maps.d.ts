// The data that pages read from the rest of the repo through the #maps, #buses, #base, #addresses and #data aliases,
// which vite.config.ts sets. The type checker does not follow those aliases, so the files' types are named here. The
// built map file, maps/network/data/network.geojson, is read as text, with `?raw`, which Vite's own types cover: its
// type is made from its schema, in src/built/schemas/network-map.d.ts, and src/lib/map/network.ts holds it to it.
declare module '#maps/data/water.json' {
    import type { Water } from '#lib/map/types.ts';

    const value: Water[];
    export default value;
}

declare module '#maps/labels*.json' {
    import type { Picture } from '#lib/map/types.ts';

    const value: Picture;
    export default value;
}

declare module '#maps/suspects-accepted.json' {
    import type { Fault } from '#lib/map/suspects.ts';
    import type { Point } from '#lib/map/types.ts';

    /** A shape fault of the built map file that is known and let stand. */
    const value: { fault: Fault; at: Point; reason: string }[];
    export default value;
}

declare module '#data/legs-accepted.json' {
    /** A corner where a record does not fit today's streets, known and let stand: two streets, or a name on a track. */
    const value: { fault: string; streets?: [string, string]; track?: string; name?: string; reason: string }[];
    export default value;
}

declare module '#buses/overlaps.json' {
    import type { Overlaps } from '#lib/services/types.ts';

    const value: Overlaps;
    export default value;
}

declare module '#maps/data/towns.json' {
    import type { Town } from '#lib/cities/types.ts';

    const value: Town[];
    export default value;
}

declare module '#data/cities.json' {
    import type { CityContents } from '#lib/cities/types.ts';

    const value: CityContents;
    export default value;
}

declare module '#data/remnants.json' {
    import type { Remnants } from '#lib/cities/types.ts';

    const value: Remnants;
    export default value;
}

declare module '#data/systems.json' {
    import type { SystemContents } from '#lib/systems/types.ts';

    const value: SystemContents;
    export default value;
}

declare module '#base/base.json' {
    import type { Frame } from '#lib/map/types.ts';

    /** The whole frame of the base map, and its closer one: Berkeley, Emeryville and Oakland. */
    const value: { frame: Frame; close: Frame };
    export default value;
}

declare module '#base/data/streets.json' {
    import type { Street } from '#lib/map/types.ts';

    const value: Street[];
    export default value;
}

declare module '#base/data/landmarks.json' {
    import type { Landmark } from '#lib/map/types.ts';

    const value: Landmark[];
    export default value;
}

declare module '#addresses/data/places.json' {
    import type { Place } from '#lib/lookup/address.ts';

    const value: Place[];
    export default value;
}

declare module '#data/photos.json' {
    import type { PhotoFile } from '#lib/photos/types.ts';

    const value: PhotoFile;
    export default value;
}
