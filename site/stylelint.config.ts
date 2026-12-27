import stylelint, { type Config } from 'stylelint';

const HOVER_RULE = 'trams/hover-only-where-it-ends';

/**
 * A touch screen leaves a hover on after the tap, so a style for one goes in a `hover: hover` query, which only a
 * device that can end a hover matches.
 */
const hoverRule = stylelint.createPlugin(
    HOVER_RULE,
    Object.assign(
        (isOn: boolean): ReturnType<stylelint.Rule> =>
            (root, result) => {
                if (!isOn) return;
                root.walkRules(/:hover/v, (rule) => {
                    let above: typeof rule.parent = rule.parent;
                    while (above !== undefined && above.type !== 'root') {
                        if (above.type === 'atrule' && 'params' in above && above.params === '(hover: hover)') return;
                        above = above.parent;
                    }
                    stylelint.utils.report({
                        ruleName: HOVER_RULE,
                        result,
                        node: rule,
                        message: `Put "${rule.selector}" in @media (hover: hover): a touch screen leaves a hover on`,
                    });
                });
            },
        { ruleName: HOVER_RULE, messages: {} },
    ),
);

// stylelint-config-standard, plus the rules below that it leaves off: each catches a mistake.
const config: Config = {
    extends: ['stylelint-config-standard'],
    plugins: [hoverRule],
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
        [HOVER_RULE]: true,

        // Svelte's escape hatch out of component scoping.
        'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['global'] }],

        // Mistakes a browser drops without a word.
        'function-no-unknown': true,
        'unit-no-unknown': true,
        'no-unknown-animations': true,
        'selector-no-deprecated': true,
        'function-url-no-scheme-relative': true,

        // Colors are the campaign's, by the variables of src/built/colors.css. A color written out is not one.
        'color-no-hex': true,
        'color-named': 'never',
        'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color'],

        // Type sizes are the scale's, by the --size- variables of src/style.css. A length written into `font` or
        // `font-size` is a size off the scale. A new size goes in the scale first.
        'declaration-property-value-disallowed-list': {
            '/^font(-size)?$/': [String.raw`/\d(px|pt|pc|cm|mm|in|rem|em|ex|ch|vw|vh|vmin|vmax|cqw|cqi|%)/`],
        },

        // Specificity.
        'declaration-no-important': true,
        'selector-max-id': 0,
    },
};

export default config;
