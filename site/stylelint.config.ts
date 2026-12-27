import type { Config } from 'stylelint';

// stylelint-config-standard, plus the rules below that it leaves off: each catches a mistake.
const config: Config = {
    extends: ['stylelint-config-standard'],
    overrides: [
        { files: ['**/*.svelte'], customSyntax: 'postcss-html', extends: ['stylelint-config-html/svelte'] },
        { files: ['**/*.html'], customSyntax: 'postcss-html', extends: ['stylelint-config-html/html'] },
        // A picture is drawn in the campaign's typeface or it is wrong, so its pages name no font to fall back on.
        { files: ['art/**'], rules: { 'font-family-no-missing-generic-family-keyword': null } },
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

        // Specificity.
        'declaration-no-important': true,
        'selector-max-id': 0,
    },
};

export default config;
