// A picture imported for `<enhanced:img>` with the widths to write it at, as in
// `picture.webp?w=1536;1152;768&enhanced`. The package's own types cover only a path that ends `?enhanced`.
declare module '*&enhanced' {
    import type { Picture } from '@sveltejs/enhanced-img';

    const value: Picture;
    export default value;
}
