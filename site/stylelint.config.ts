import type { Config } from 'stylelint';

// stylelint-config-standard, plus the rules below that it leaves off: each catches a mistake.
const config: Config = {
    extends: ['stylelint-config-standard'],
    overrides: [
        { files: ['**/*.svelte'], customSyntax: 'postcss-html', extends: ['stylelint-config-html/svelte'] },
        { files: ['**/*.html'], customSyntax: 'postcss-html', extends: ['stylelint-config-html/html'] },
        // A picture is drawn in the campaign's typeface or it is wrong, so its pages name no font to fall back on.
        // It is drawn at one fixed size, so its type is sized in px, not from the site's scale.
        {
            files: ['art/**'],
            rules: {
                'font-family-no-missing-generic-family-keyword': null,
                'declaration-property-value-disallowed-list': null,
            },
        },
    ],
    rules: {
        // Svelte's escape hatch out of component scoping.
        'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],

        // Mistakes a browser drops without a word.
        'function-no-unknown': true,
        'unit-no-unknown': true,
        'no-unknown-animations': true,
        'function-url-no-scheme-relative': true,

        // Colors are the campaign's, by the variables of static/built/colors.css. A color written out is not one.
        'color-no-hex': true,
        'color-named': 'never',
        'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color'],

        // Type sizes are the scale's, by the --size- variables of static/style.css. A length written into `font` or
        // `font-size` is a size off the scale. A new size goes in the scale first.
        'declaration-property-value-disallowed-list': {
            '/^font(-size)?$/': [String.raw`/\d(px|rem|em|ch|vw|vh|vmin|vmax|cqw|cqi|%)/`],
        },

        // Specificity.
        'declaration-no-important': true,
        'selector-max-id': 0,
    },
};

export default config;
