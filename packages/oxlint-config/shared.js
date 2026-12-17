import { fileURLToPath } from 'node:url'
import { packageConfig } from './packages.js'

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
  'tsdown.config.ts',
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

/** The custom rules of Backlit. Each preset loads them. */
export const BACKLIT_JS_PLUGIN = { name: 'backlit', specifier: resolve('./backlit_plugin.js') }

/**
 * The React rules that oxlint has no native port of come from the original
 * `@eslint-react` plugin, through `eslint_react_plugin.js`. The plugin needs
 * the `eslint` package installed, but ESLint never runs.
 */
export const CLIENT_JS_PLUGINS = [
  BACKLIT_JS_PLUGIN,
  { name: '@eslint-react', specifier: resolve('./eslint_react_plugin.js') },
]

/** The `@shadcn/lint` plugin, which checks the classes that `ui` passes to `design-system`. */
const SHADCN_JS_PLUGIN = { name: 'shadcn', specifier: resolve('@shadcn/lint') }

/** Merges a config into a preset. */
function merge(preset, overrides) {
  return {
    ...preset,
    ...overrides,
    jsPlugins: [...(preset.jsPlugins ?? []), ...(overrides.jsPlugins ?? [])],
    settings: { ...preset.settings, ...overrides.settings },
    rules: { ...preset.rules, ...overrides.rules },
    overrides: [...(preset.overrides ?? []), ...(overrides.overrides ?? [])],
    ignorePatterns: [...preset.ignorePatterns, ...(overrides.ignorePatterns ?? [])],
  }
}

/** Adds the rules of a Backlit package to a preset, then the overrides of the package. */
export function build(preset, name, overrides) {
  const { shadcn, rules, overrides: packageOverrides } = packageConfig(name)
  const withPackage = merge(preset, {
    jsPlugins: shadcn ? [SHADCN_JS_PLUGIN] : [],
    settings: shadcn ? { shadcn: { ui: '@usebacklit/design-system' } } : {},
    rules,
    overrides: packageOverrides,
  })
  return merge(withPackage, overrides)
}
