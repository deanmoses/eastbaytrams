// The repo's formatting is in .prettierrc.json at its root, so that Prettier formats a file the same from any folder.
// This adds what only the site needs: the Svelte plugin, which is installed here.
import type { Config } from 'prettier';
import shared from '../.prettierrc.json' with { type: 'json' };

// A JSON file's text has the type `string`, and these two options take only certain words. The check gives them their
// type, so a new value in the root file is named here too.
const { trailingComma, proseWrap, ...rest } = shared;
if (trailingComma !== 'all' || proseWrap !== 'preserve') {
    throw new Error('site/prettier.config.ts does not know a value of trailingComma or proseWrap in .prettierrc.json.');
}

const config: Config = {
    ...rest,
    trailingComma,
    proseWrap,
    plugins: ['prettier-plugin-svelte'],
    overrides: [{ files: '*.svelte', options: { parser: 'svelte' } }],
};

export default config;
