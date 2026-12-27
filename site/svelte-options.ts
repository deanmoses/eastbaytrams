import type { CompileOptions } from 'svelte/compiler';

/**
 * Runes mode for every component of the site. A dependency keeps the compiler's default, which reads the mode off
 * each component, since a library may ship Svelte 4 source.
 */
function inTheSite({ filename }: { filename: string }): boolean | undefined {
    const inDependency = filename.includes('/node_modules/') || filename.includes('\\node_modules\\');
    return !inDependency || undefined;
}

/** The Svelte compiler's options, apart from the Vite config so that the lint can read them without loading the build. */
export const compilerOptions = {
    // Without this a component that uses no runes compiles in the old mode, where `export let` and `$:` still work.
    runes: inTheSite,
} satisfies Omit<CompileOptions, 'runes'> & { runes: typeof inTheSite };
