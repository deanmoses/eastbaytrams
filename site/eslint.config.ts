import path from 'node:path';
import comments from '@eslint-community/eslint-plugin-eslint-comments';
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import regexp from 'eslint-plugin-regexp';
import svelte from 'eslint-plugin-svelte';
import unicorn from 'eslint-plugin-unicorn';
import type { Linter } from 'eslint';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import { compilerOptions } from './svelte-options.ts';

// Every plugin's recommended rules are on, so a rule its maintainers add to them arrives with the upgrade. Rules
// beyond that come on only by name, in PICKED_RULES. Rules come off only in the "turned off" block, each with the
// reason.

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
        'no-eval',
        'no-extend-native',
        'no-implicit-coercion',
        'no-multi-assign',
        'no-new-func',
        'no-new-wrappers',
        'no-param-reassign',
        'no-promise-executor-return',
        'no-return-assign',
        'no-self-compare',
        'no-sequences',
        'no-template-curly-in-string',
        'no-unmodified-loop-condition',
        'no-unreachable-loop',
        'radix',
        '@typescript-eslint/switch-exhaustiveness-check',
        '@typescript-eslint/require-array-sort-compare',
        '@typescript-eslint/promise-function-async',
        '@typescript-eslint/no-shadow',

        // Modern equivalents and leftovers, all fixed automatically
        'arrow-body-style',
        'logical-assignment-operators',
        'no-else-return',
        'no-lonely-if',
        'no-unneeded-ternary',
        'no-useless-computed-key',
        'no-useless-concat',
        'no-useless-rename',
        'no-useless-return',
        'object-shorthand',
        'prefer-arrow-callback',
        'prefer-object-spread',
        'prefer-template',

        // Imports that erase cleanly
        '@typescript-eslint/consistent-type-exports',
        '@typescript-eslint/consistent-type-imports',
        '@typescript-eslint/no-import-type-side-effects',
    ].map((rule) => [rule, 'error']),
);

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
            regexp.configs.recommended,
        ),
        plugins: { '@eslint-community/eslint-comments': comments },
        rules: {
            ...PICKED_RULES,
            // A comment that turns a rule off says why, and turns off no more than it names.
            '@eslint-community/eslint-comments/require-description': 'error',
            '@eslint-community/eslint-comments/no-unlimited-disable': 'error',
            '@eslint-community/eslint-comments/no-duplicate-disable': 'error',
            // A number in a template reads as the number.
            '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
        },
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
                extraFileExtensions: ['.svelte'],
            },
        },
    },

    {
        name: 'svelte',
        files: SVELTE,
        extends: asErrors(svelte.configs['flat/recommended']),
        languageOptions: {
            parserOptions: {
                // The <script lang="ts"> inside a component goes to the TypeScript parser, with the type information
                // the `code` block sets up.
                parser: ts.parser,
                svelteConfig: { compilerOptions },
            },
        },
        rules: {
            // Every script is TypeScript.
            'svelte/block-lang': ['error', { script: 'ts' }],
        },
    },

    {
        name: 'node',
        files: ['*.ts', 'src/**/*.test.ts', 'src/**/*.server.ts'],
        languageOptions: { globals: globals.node },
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
        },
    },
    {
        name: 'turned off',
        files: CODE,
        rules: {
            // Taste: an early return often reads better than a ternary.
            'unicorn/prefer-ternary': 'off',
            // The site has no base path, so resolve() would add nothing to an href.
            'svelte/no-navigation-without-resolve': 'off',
        },
    },

    // Last, so formatting is Prettier's alone.
    { files: CODE, extends: [prettier] },
    { files: SVELTE, extends: [svelte.configs['flat/prettier']] },
);
