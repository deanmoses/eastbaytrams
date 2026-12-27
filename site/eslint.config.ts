import path from 'node:path';
import comments from '@eslint-community/eslint-plugin-eslint-comments';
import js from '@eslint/js';
import json from '@eslint/json';
import prettier from 'eslint-config-prettier';
import node from 'eslint-plugin-n';
import regexp from 'eslint-plugin-regexp';
import svelte from 'eslint-plugin-svelte';
import unicorn from 'eslint-plugin-unicorn';
import type { Linter } from 'eslint';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import { compilerOptions } from './svelte-options.ts';

// Every plugin's recommended rules are on, so a rule its maintainers add to them arrives with the upgrade. Rules
// beyond that come on only by name (PICKED_RULES, UNICORN_BUG_RULES), because the rest of each plugin's `all` preset
// is mostly house style. Plugins whose every rule is about their own subject (svelte, regexp, json, eslint-comments)
// run all of them. Rules come off only in the "turned off" and "taste" blocks, each with the reason.

const CODE = ['**/*.ts', '**/*.svelte'];
// Components, and modules whose `.svelte.` infix lets them use runes.
const SVELTE = ['**/*.svelte', '**/*.svelte.ts'];

/** Core and typescript-eslint rules beyond their recommended sets. */
const PICKED_RULES: Record<string, 'error'> = Object.fromEntries(
    [
        // Bugs the type checker cannot see
        'array-callback-return',
        'default-case-last',
        'eqeqeq',
        'guard-for-in',
        'no-caller',
        'no-constructor-return',
        'no-eval',
        'no-extend-native',
        'no-implicit-coercion',
        'no-labels',
        'no-lone-blocks',
        'no-multi-assign',
        'no-new',
        'no-new-func',
        'no-new-wrappers',
        'no-param-reassign',
        'no-promise-executor-return',
        'no-proto',
        'no-return-assign',
        'no-script-url',
        'no-self-compare',
        'no-sequences',
        'no-template-curly-in-string',
        'no-unmodified-loop-condition',
        'no-unreachable-loop',
        'radix',
        'require-atomic-updates',
        'symbol-description',
        '@typescript-eslint/no-unsafe-type-assertion',
        '@typescript-eslint/strict-boolean-expressions',
        '@typescript-eslint/strict-void-return',
        '@typescript-eslint/switch-exhaustiveness-check',
        '@typescript-eslint/require-array-sort-compare',
        '@typescript-eslint/promise-function-async',
        '@typescript-eslint/consistent-return',
        '@typescript-eslint/default-param-last',
        '@typescript-eslint/no-loop-func',
        '@typescript-eslint/no-shadow',

        // Modern equivalents and leftovers, all fixed automatically
        'arrow-body-style',
        'logical-assignment-operators',
        'no-else-return',
        'no-lonely-if',
        'no-nested-ternary',
        'no-object-constructor',
        'no-undef-init',
        'no-unneeded-ternary',
        'no-useless-call',
        'no-useless-computed-key',
        'no-useless-concat',
        'no-useless-rename',
        'no-useless-return',
        'object-shorthand',
        'operator-assignment',
        'prefer-arrow-callback',
        'prefer-exponentiation-operator',
        'prefer-object-has-own',
        'prefer-object-spread',
        'prefer-regex-literals',
        'prefer-template',
        'yoda',

        // TypeScript house style: imports that erase cleanly, and declarations that say what they hold
        '@typescript-eslint/consistent-type-exports',
        '@typescript-eslint/consistent-type-imports',
        '@typescript-eslint/init-declarations',
        '@typescript-eslint/method-signature-style',
        '@typescript-eslint/no-import-type-side-effects',
        '@typescript-eslint/no-unnecessary-qualifier',
        '@typescript-eslint/no-useless-empty-export',
        '@typescript-eslint/prefer-readonly',
    ].map((rule) => [rule, 'error']),
);

/**
 * unicorn's rules that catch bugs but sit outside its `unopinionated` preset, which the code uses. Its other presets
 * add house-style rules, many of which fight Svelte and SvelteKit conventions.
 */
const UNICORN_BUG_RULES: Record<string, 'error'> = Object.fromEntries(
    [
        'no-computed-property-existence-check',
        'no-duplicate-if-branches',
        'no-duplicate-set-values',
        'no-incorrect-query-selector',
        'no-incorrect-template-string-interpolation',
        'no-late-current-target-access',
        'no-late-event-control',
        'no-loop-iterable-mutation',
        'no-mismatched-map-key',
        'no-object-methods-with-collections',
        'no-optional-chaining-on-undeclared-variable',
        'no-return-array-push',
        'no-selector-as-dom-name',
        'no-this-outside-of-class',
        'no-uncalled-method',
        'no-undeclared-class-members',
        'no-unsafe-property-key',
        'no-unsafe-string-replacement',
        'prefer-https',
    ].map((rule) => [`unicorn/${rule}`, 'error']),
);

/** Every rule a plugin exports, for plugins with no `all` preset, minus the ones named in `except`. */
function allRules(
    prefix: string,
    plugin: { rules?: Record<string, unknown> },
    except: string[] = [],
): Record<string, 'error'> {
    return Object.fromEntries(
        Object.keys(plugin.rules ?? {})
            .filter((rule) => !except.includes(rule))
            .map((rule) => [`${prefix}/${rule}`, 'error']),
    );
}

/**
 * The presets with every rule they set to warn raised to error. Some presets warn, and a warning shows yellow in
 * the editor and lets a bare `eslint` run pass, where `npm run lint`'s --max-warnings 0 fails it.
 */
function asErrors(...presets: (Linter.Config | Linter.Config[])[]): Linter.Config[] {
    return presets.flat().map((preset) => ({
        ...preset,
        rules: Object.fromEntries(Object.entries(preset.rules ?? {}).map(([rule, entry]) => [rule, raise(entry)])),
    }));
}

function raise(entry: Linter.RuleEntry | undefined): Linter.RuleEntry | undefined {
    if (entry === 'warn' || entry === 1) {
        return 'error';
    }
    if (!Array.isArray(entry) || (entry[0] !== 'warn' && entry[0] !== 1)) {
        return entry;
    }
    const options: unknown[] = entry.slice(1);
    return ['error', ...options];
}

export default defineConfig(
    includeIgnoreFile(path.resolve(import.meta.dirname, '.gitignore')),
    // Generated: the lockfile, and what assets.ts and render.py write.
    { ignores: ['package-lock.json', 'static/built/'] },
    {
        linterOptions: {
            reportUnusedDisableDirectives: 'error',
            reportUnusedInlineConfigs: 'error',
        },
    },

    {
        name: 'code',
        files: CODE,
        extends: asErrors(
            js.configs.recommended,
            ts.configs.strictTypeChecked,
            ts.configs.stylisticTypeChecked,
            unicorn.configs.unopinionated,
            regexp.configs.all,
        ),
        plugins: { '@eslint-community/eslint-comments': comments },
        rules: {
            // No `all` preset for eslint-comments. no-use would refuse every such comment, and site/CLAUDE.md allows
            // one that names its rule and says why; no-restricted-disable is a list to fill in, not a check.
            ...allRules('@eslint-community/eslint-comments', comments, ['no-use', 'no-restricted-disable']),
            ...PICKED_RULES,
            ...UNICORN_BUG_RULES,
            // Naming a field is how `{ dropped, ...rest }` leaves it out.
            '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
        },
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                // One project service serves every file, and it reloads the project whenever this list differs from
                // the previous file's. So it is set here, for .ts and .svelte files alike, and not in the svelte
                // block below.
                extraFileExtensions: ['.svelte'],
            },
        },
    },

    {
        name: 'svelte',
        files: SVELTE,
        extends: asErrors(svelte.configs['flat/all']),
        languageOptions: {
            parserOptions: {
                // The <script lang="ts"> inside a component goes to the TypeScript parser, with the type information
                // the `code` block sets up.
                parser: ts.parser,
                svelteConfig: { compilerOptions },
            },
        },
        rules: {
            // The preset's default wants no `lang` at all; every script here is TypeScript.
            'svelte/block-lang': ['error', { script: 'ts' }],
        },
    },

    {
        name: 'node',
        files: ['*.ts', 'src/**/*.test.ts', 'src/**/*.server.ts'],
        languageOptions: { globals: globals.node },
    },
    {
        // What Node itself runs: the configs, assets.ts and the tests. A +page.server.ts is left out, because Vite
        // resolves its imports, and the plugin knows nothing of the #maps alias or of ./$types.
        name: 'run by node',
        files: ['*.ts', 'src/**/*.test.ts'],
        extends: asErrors(node.configs['flat/recommended']),
    },
    {
        name: 'pages',
        files: ['src/**/*'],
        ignores: ['src/**/*.test.ts', 'src/**/*.server.ts'],
        languageOptions: { globals: globals.browser },
    },

    {
        name: 'tests',
        files: ['src/**/*.test.ts'],
        rules: {
            // Node's test() returns a promise that only a test inside another has to await.
            '@typescript-eslint/no-floating-promises': 'off',
            // The test reads each map data file as the type src/lib/map/types.ts gives it, and is what proves the
            // file fits: it draws every line.
            '@typescript-eslint/no-unsafe-type-assertion': 'off',
        },
    },
    {
        name: 'json',
        files: ['**/*.json', '**/*.jsonc'],
        plugins: { json },
        language: 'json/json',
        rules: {
            ...allRules('json', json),
            // Key order is the reader's: name and scripts first in package.json, compilerOptions before include.
            'json/sort-keys': 'off',
        },
    },
    {
        // JSON with comments and trailing commas: the tsconfig, wrangler.jsonc and knip's config.
        name: 'jsonc',
        files: ['**/*.jsonc', '**/tsconfig*.json'],
        language: 'json/jsonc',
        languageOptions: { allowTrailingCommas: true },
    },

    {
        name: 'house style',
        files: CODE,
        rules: {
            // Files read top down: the entry point first, the helpers it calls below. Hoisted functions and constants
            // read inside functions are safe; a use before definition in the same scope is still an error.
            '@typescript-eslint/no-use-before-define': [
                'error',
                { functions: false, classes: true, variables: false, enums: true, typedefs: false },
            ],
            // A number prints the same way everywhere, so it needs no String(). The strict preset's other refusals
            // stand: null, undefined, booleans and objects in a template string are usually a bug.
            '@typescript-eslint/restrict-template-expressions': [
                'error',
                {
                    allowAny: false,
                    allowBoolean: false,
                    allowNever: false,
                    allowNullish: false,
                    allowNumber: true,
                    allowRegExp: false,
                },
            ],
            '@typescript-eslint/naming-convention': [
                'error',
                { selector: 'default', format: ['camelCase'] },
                { selector: 'parameter', format: ['camelCase'], leadingUnderscore: 'allow' },
                { selector: 'import', format: ['camelCase', 'PascalCase'] },
                // Module constants in UPPER_CASE; components and destructured classes in PascalCase.
                { selector: 'variable', modifiers: ['const'], format: ['camelCase', 'UPPER_CASE', 'PascalCase'] },
                { selector: 'typeLike', format: ['PascalCase'] },
                // Keys that are someone else's format: schema.org's `@context`, a rule's name in a lint config.
                { selector: ['objectLiteralProperty', 'typeProperty'], modifiers: ['requiresQuotes'], format: null },
            ],
        },
    },
    {
        name: 'turned off',
        files: CODE,
        rules: {
            // With promise-function-async, every function that returns a promise is async, so one with nothing to
            // await is deliberate.
            '@typescript-eslint/require-await': 'off',
            // A copy of @typescript-eslint/require-array-sort-compare, which is on, without type information: it
            // cannot tell a string array, whose default sort is the one wanted, from a number array.
            'unicorn/require-array-sort-compare': 'off',
            // Deprecated in favour of no-navigation-without-resolve.
            'svelte/no-navigation-without-base': 'off',
            'svelte/no-goto-without-base': 'off',
            // The site has no base path, so resolve() would add nothing to an href.
            'svelte/no-navigation-without-resolve': 'off',
            // {@const} is how a value derived inside an {#each} block gets a name; the rule is the preset's taste.
            'svelte/no-at-const-tags': 'off',
            // Prefers the element's tag over its class in a selector. A class says what the element is for; the tag
            // says what it happens to be.
            'svelte/consistent-selector-style': 'off',
            // A style attribute is how a component hands a value from data to its CSS, and Svelte's `style:`
            // writes one. The content security policy allows it.
            'svelte/no-inline-styles': 'off',
        },
    },
    {
        // Rules that hold one way of writing something and catch no mistake.
        name: 'taste',
        files: CODE,
        rules: {
            // An early return often reads better than a ternary.
            'unicorn/prefer-ternary': 'off',
            'unicorn/no-useless-undefined': 'off',
            'unicorn/no-array-reduce': 'off',
            'unicorn/no-negated-condition': 'off',
            'regexp/sort-character-class-elements': 'off',
            'regexp/sort-alternatives': 'off',
            'regexp/sort-flags': 'off',
            'regexp/letter-case': 'off',
            'regexp/prefer-named-capture-group': 'off',
            // It wants `\x26` where unicorn/prefer-unicode-code-point-escapes wants `\u{26}`, so no escape passes both.
            'regexp/hexadecimal-escape': 'off',
            'svelte/sort-attributes': 'off',
        },
    },

    // Last, so formatting is Prettier's alone.
    { files: CODE, extends: [prettier] },
    { files: SVELTE, extends: [svelte.configs['flat/prettier']] },
);
