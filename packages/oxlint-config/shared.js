import { fileURLToPath } from 'node:url'

/**
 * Turns off each category of oxlint. Only the rules that a preset lists run,
 * as in the old ESLint config.
 */
export const CATEGORIES_OFF = {
  correctness: 'off',
  suspicious: 'off',
  pedantic: 'off',
  perf: 'off',
  restriction: 'off',
  style: 'off',
  nursery: 'off',
}

/** The files that no preset lints. The paths are relative to the package. */
export const IGNORE_PATTERNS = [
  'oxlint.config.ts',
  'node_modules/**',
  '*.min.*',
  '*.d.ts',
  'CHANGELOG.md',
  'dist/**',
  'LICENSE*',
  'output/**',
  'storybook-static/**',
  'coverage/**',
  'temp/**',
  'build/**',
  '.yalc/**',
  'pnpm-lock.yaml',
  'yarn.lock',
  'package-lock.json',
  '**/*.js',
  '**/*.mjs',
  '**/*.cjs',
  '**/*.jsx',
]

/**
 * oxlint resolves a JS plugin from the package that runs it, and that package
 * does not depend on the plugin. Give oxlint its absolute path.
 */
const resolve = (specifier) => fileURLToPath(import.meta.resolve(specifier))

/**
 * The React rules that oxlint has no native port of come from the original
 * `@eslint-react` plugin, through `eslint_react_plugin.js`. The plugin needs
 * the `eslint` package installed, but ESLint never runs.
 */
export const CLIENT_JS_PLUGINS = [
  { name: '@eslint-react', specifier: resolve('./eslint_react_plugin.js') },
]

/** Merges the config that a package passes into a preset. */
export function merge(preset, overrides) {
  return {
    ...preset,
    ...overrides,
    rules: { ...preset.rules, ...overrides.rules },
    overrides: [...(preset.overrides ?? []), ...(overrides.overrides ?? [])],
    ignorePatterns: [...preset.ignorePatterns, ...(overrides.ignorePatterns ?? [])],
  }
}
