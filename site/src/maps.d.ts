// The map data that pages read from maps/network/ through the #maps alias, which vite.config.ts sets. The type
// checker does not follow that alias, so the files' types are named here. A geometry file is read as text, with
// `?raw`, which Vite's own types cover.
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
